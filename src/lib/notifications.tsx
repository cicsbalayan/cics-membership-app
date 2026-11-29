import * as Notifications from "expo-notifications"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { AppState } from "react-native"

import { ApiError, api } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { registerBackgroundSync } from "@/lib/background-sync"
import { readCache, writeCache } from "@/lib/cache"
import {
  INBOX_CACHE,
  announceNew,
  ensurePermission,
  fetchInbox,
  fetchStamp,
  rememberAccount,
  setBadge,
  type Inbox,
  type InboxItem,
} from "@/lib/inbox"
import { useOnReconnect } from "@/lib/network"

type NotificationsState = {
  items: InboxItem[]
  unread: number
  loading: boolean
  error: string | null
  /** Set while showing the inbox saved on the phone because the server is unreachable. */
  savedAt: string | null
  /** null until known. */
  permitted: boolean | null
  /** Marked read by markAllRead since the last clearJustRead, so the inbox can still show them as new. */
  justRead: ReadonlySet<string>
  refresh: () => Promise<void>
  markAllRead: () => Promise<void>
  clearJustRead: () => void
  requestPermission: () => Promise<void>
}

const NotificationsContext = createContext<NotificationsState | null>(null)

/** While the app is open, look for new notifications this often. */
const POLL_MS = 60_000

/** The signed-in student's council inbox. Online-first, like the membership. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { data: session } = authClient.useSession()
  const userId = session?.user.id ?? ""
  const [items, setItems] = useState<InboxItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [permitted, setPermitted] = useState<boolean | null>(null)
  const [justRead, setJustRead] = useState<ReadonlySet<string>>(new Set())
  const stamp = useRef<string | null | undefined>(undefined)

  const refresh = useCallback(async () => {
    if (!userId) return
    try {
      const inbox = await fetchInbox()
      setItems(inbox.notifications)
      setError(null)
      setSavedAt(null)
      writeCache(INBOX_CACHE, userId, inbox)
      await announceNew(userId, inbox.notifications)
      await setBadge(inbox.unread)
    } catch (e) {
      const saved =
        e instanceof ApiError && e.offline ? readCache<Inbox>(INBOX_CACHE, userId) : null
      if (saved) {
        setItems(saved.value.notifications)
        setSavedAt(saved.savedAt)
        setError(null)
      } else {
        setError(e instanceof Error ? e.message : "Couldn't load notifications.")
      }
    } finally {
      setLoading(false)
    }
  }, [userId])

  /** Cheap check; only fetches the inbox when something new was sent. */
  const poll = useCallback(async () => {
    try {
      const latest = await fetchStamp()
      if (stamp.current !== undefined && latest !== stamp.current) await refresh()
      stamp.current = latest
    } catch {
      // Offline: try again on the next tick or when the connection returns.
    }
  }, [refresh])

  const markAllRead = useCallback(async () => {
    const ids = items.filter((i) => !i.read).map((i) => i.id)
    if (ids.length === 0) return
    setJustRead((prev) => new Set([...prev, ...ids]))
    setItems((prev) => prev.map((i) => ({ ...i, read: true })))
    await setBadge(0)
    try {
      // Only what the student has on screen, not anything newer on the server.
      await api("/api/v1/notifications/read", {
        method: "POST",
        body: JSON.stringify({ ids }),
      })
    } catch {
      // Stays unread on the server; the next refresh shows it again.
    }
  }, [items])

  const clearJustRead = useCallback(() => setJustRead(new Set()), [])

  const requestPermission = useCallback(async () => {
    setPermitted(await ensurePermission())
  }, [])

  // First run after sign-in: set up the phone. The inbox itself loads when
  // the home or inbox screen comes into focus, like the membership.
  useEffect(() => {
    if (!userId) return
    rememberAccount(userId).catch(() => undefined)
    ensurePermission()
      .then(setPermitted)
      .catch(() => setPermitted(false))
    registerBackgroundSync()
    // Baseline for the foreground poll below.
    fetchStamp()
      .then((latest) => {
        stamp.current = latest
      })
      .catch(() => undefined)
  }, [userId])

  // Poll while the app is in the foreground; check again on return.
  useEffect(() => {
    let timer = setInterval(poll, POLL_MS)
    const sub = AppState.addEventListener("change", (state) => {
      clearInterval(timer)
      if (state === "active") {
        poll()
        Notifications.getPermissionsAsync()
          .then((p) => setPermitted(p.granted))
          .catch(() => undefined)
        timer = setInterval(poll, POLL_MS)
      }
    })
    return () => {
      clearInterval(timer)
      sub.remove()
    }
  }, [poll])

  useOnReconnect(refresh)

  const unread = items.filter((i) => !i.read).length
  const value = useMemo(
    () => ({
      items,
      unread,
      loading,
      error,
      savedAt,
      permitted,
      justRead,
      refresh,
      markAllRead,
      clearJustRead,
      requestPermission,
    }),
    [
      items,
      unread,
      loading,
      error,
      savedAt,
      permitted,
      justRead,
      refresh,
      markAllRead,
      clearJustRead,
      requestPermission,
    ]
  )
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext)
  if (!ctx) throw new Error("useNotifications must be used inside NotificationsProvider")
  return ctx
}

export const kindLabels: Record<InboxItem["kind"], string> = {
  announcement: "Announcement",
  update: "Update",
  membership: "Membership",
}
