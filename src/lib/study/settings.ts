import * as SecureStore from "@/lib/secure-store"
import type { ComposioAuth } from "@/lib/study/composio"
import type { AiConfig } from "@/lib/study/providers"

/**
 * The study helper's keys live in the phone's keychain / keystore, tied to
 * the signed-in account, and never leave the phone except to the provider
 * they belong to. Signing out of the app forgets them.
 */
export type StudyPrefs = { askBeforeChanges: boolean }

const DEFAULT_PREFS: StudyPrefs = { askBeforeChanges: true }

const slot = (name: string, userId: string) => `study_${name}_${userId.replace(/[^A-Za-z0-9._-]/g, "")}`

async function read<T>(name: string, userId: string): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync(slot(name, userId))
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

async function write(name: string, userId: string, value: unknown) {
  const key = slot(name, userId)
  if (value === null) await SecureStore.deleteItemAsync(key)
  else await SecureStore.setItemAsync(key, JSON.stringify(value))
}

export async function loadStudySettings(userId: string) {
  const [ai, composio, prefs] = await Promise.all([
    read<AiConfig>("ai", userId),
    read<ComposioAuth>("composio", userId),
    read<StudyPrefs>("prefs", userId),
  ])
  return { ai, composio, prefs: { ...DEFAULT_PREFS, ...prefs } }
}

export const saveAi = (userId: string, ai: AiConfig | null) => write("ai", userId, ai)
export const saveComposio = (userId: string, auth: ComposioAuth | null) => write("composio", userId, auth)
export const savePrefs = (userId: string, prefs: StudyPrefs) => write("prefs", userId, prefs)

/** Called on sign-out. */
export async function forgetStudySettings(userId: string) {
  await Promise.all(["ai", "composio", "prefs"].map((n) => write(n, userId, null).catch(() => undefined)))
}
