import * as Notifications from "expo-notifications"
import { AndroidImportance } from "expo-notifications"
import * as SecureStore from "@/lib/secure-store"
import { Platform } from "react-native"

import { api, fetchWithTimeout } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"
import { API_URL } from "@/lib/config"
import { APP_VERSION, fetchLatestRelease, formatSize, isNewer } from "@/lib/updates"

/**
 * Council notifications, shared by the app and its background task.
 *
 * There is no push server: the app reads its inbox from the admin platform
 * while it's open, and a background task checks every ~30 minutes. New
 * items are shown as local phone notifications, once each.
 */
export type NotificationKind = "announcement" | "update" | "membership"

export type InboxItem = {
  id: string
  title: string
  body: string
  kind: NotificationKind
  /** Sent to this student only. */
  personal: boolean
  createdAt: string
  read: boolean
}

export type Inbox = { notifications: InboxItem[]; unread: number }

export const INBOX_CACHE = "inbox"

const CHANNEL_COUNCIL = "council"
const CHANNEL_APP_UPDATES = "app-updates"

/** Remembers which account the background task should sync. */
const ACCOUNT_KEY = "cicsmember_sync_account"

export async function rememberAccount(userId: string) {
  await SecureStore.setItemAsync(ACCOUNT_KEY, userId)
}

export async function forgetAccount() {
  await SecureStore.deleteItemAsync(ACCOUNT_KEY)
  await Notifications.setBadgeCountAsync(0).catch(() => false)
  await Notifications.dismissAllNotificationsAsync().catch(() => undefined)
}

/** Android channels. They must exist before Android 13+ will show the permission prompt. */
export async function setUpChannels() {
  if (Platform.OS !== "android") return
  await Notifications.setNotificationChannelAsync(CHANNEL_COUNCIL, {
    name: "Council announcements",
    description: "Announcements, updates and messages from the CICS Student Council",
    importance: AndroidImportance.HIGH,
    lightColor: "#5ce1ff",
  })
  await Notifications.setNotificationChannelAsync(CHANNEL_APP_UPDATES, {
    name: "App updates",
    description: "When a new version of the app is ready to install",
    importance: AndroidImportance.DEFAULT,
  })
}

/** Asks once. Returns whether phone notifications are allowed. */
export async function ensurePermission() {
  await setUpChannels()
  const current = await Notifications.getPermissionsAsync()
  if (current.granted || current.status !== "undetermined" || !current.canAskAgain) {
    return current.granted
  }
  return (await Notifications.requestPermissionsAsync()).granted
}

export function fetchInbox() {
  return api<Inbox>("/api/v1/notifications")
}

/** ISO time of the newest notification anywhere. Cheap: served from the server's cache. */
export async function fetchStamp() {
  const res = await fetchWithTimeout(`${API_URL}/api/v1/notifications/stamp`)
  if (!res.ok) throw new Error(`Stamp check failed (${res.status}).`)
  return ((await res.json()) as { latest: string | null }).latest
}

async function notify(title: string, body: string, url: string, channelId: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { url } },
      trigger: Platform.OS === "android" ? { channelId } : null,
    })
  } catch {
    // Notifications turned off: the inbox still has it.
  }
}

type SyncState = {
  /** Stamp seen on the last background check. */
  stamp: string | null
  /** Newest notification time already announced (or skipped on first sync). */
  announcedUntil: string | null
  announcedIds: string[]
}

const SYNC_CACHE = "inbox-sync"

/**
 * Shows a phone notification for each new unread item, once. The first sync
 * for an account only records where it is, so a fresh install doesn't buzz
 * with every past announcement.
 */
export async function announceNew(userId: string, items: InboxItem[], stamp?: string | null) {
  const state = readCache<SyncState>(SYNC_CACHE, userId)?.value
  const newest = items[0]?.createdAt ?? null

  if (!state) {
    writeCache<SyncState>(SYNC_CACHE, userId, {
      stamp: stamp ?? null,
      announcedUntil: newest ?? new Date().toISOString(),
      announcedIds: items.slice(0, 100).map((i) => i.id),
    })
    return
  }

  const since = state.announcedUntil
  const fresh = items.filter(
    (i) => !i.read && !state.announcedIds.includes(i.id) && (!since || i.createdAt > since)
  )
  // Oldest first so they stack in order; a burst is capped at five.
  for (const item of fresh.slice(0, 5).reverse()) {
    await notify(item.title, item.body, "/notifications", CHANNEL_COUNCIL)
  }

  writeCache<SyncState>(SYNC_CACHE, userId, {
    stamp: stamp === undefined ? state.stamp : stamp,
    announcedUntil: newest && (!since || newest > since) ? newest : since,
    announcedIds: [...fresh.map((i) => i.id), ...state.announcedIds].slice(0, 100),
  })
}

export async function setBadge(unread: number) {
  await Notifications.setBadgeCountAsync(unread).catch(() => false)
}

/** Background: fetch the inbox only when the server's stamp has moved. */
async function syncInboxInBackground() {
  const userId = await SecureStore.getItemAsync(ACCOUNT_KEY)
  if (!userId || !(await authClient.getCookie())) return

  const stamp = await fetchStamp()
  const state = readCache<SyncState>(SYNC_CACHE, userId)?.value
  if (state && state.stamp === stamp) return

  const inbox = await fetchInbox()
  writeCache(INBOX_CACHE, userId, inbox)
  await announceNew(userId, inbox.notifications, stamp)
  await setBadge(inbox.unread)
}

type UpdateCheckState = { checkedAt: string; notifiedBuild: number }

const UPDATE_CACHE = "update-check"
const DEVICE = "device"
const UPDATE_CHECK_MS = 6 * 60 * 60 * 1000

/** Background: at most every 6 hours, and one notification per new build. */
async function checkForUpdateInBackground() {
  const state = readCache<UpdateCheckState>(UPDATE_CACHE, DEVICE)?.value
  if (state && Date.now() - Date.parse(state.checkedAt) < UPDATE_CHECK_MS) return

  const latest = await fetchLatestRelease()
  const notifiedBuild = state?.notifiedBuild ?? 0
  writeCache<UpdateCheckState>(UPDATE_CACHE, DEVICE, {
    checkedAt: new Date().toISOString(),
    notifiedBuild: isNewer(latest) ? latest.build : notifiedBuild,
  })
  if (isNewer(latest) && latest.build !== notifiedBuild) {
    const size = formatSize(latest.size)
    await notify(
      "App update available",
      `CICS Membership ${latest.version || APP_VERSION} (build ${latest.build}) is ready${size ? `, ${size}` : ""}. Tap to install.`,
      "/update",
      CHANNEL_APP_UPDATES
    )
  }
}

export async function syncInBackground() {
  const results = await Promise.allSettled([
    syncInboxInBackground(),
    checkForUpdateInBackground(),
  ])
  if (results.every((r) => r.status === "rejected")) throw new Error("Background sync failed.")
}
