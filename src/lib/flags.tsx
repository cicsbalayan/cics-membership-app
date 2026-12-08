import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { AppState } from "react-native"

import { fetchWithTimeout, onFlagBlocked } from "@/lib/api"
import { readCache, writeCache } from "@/lib/cache"
import { API_URL } from "@/lib/config"
import { useOnReconnect } from "@/lib/network"

/**
 * Switches the council flips on the admin console's Feature flags page.
 * The server enforces them too; the app reads them so it can show the
 * council's message instead of a failed request.
 */
export type FlagKey = "app" | "signUps" | "applications" | "services" | "study" | "tryon"

export type FlagState = { enabled: boolean; message: string | null }

export type Flags = Record<FlagKey, FlagState>

const KEYS: FlagKey[] = ["app", "signUps", "applications", "services", "study", "tryon"]

/** New paid-for features start off, like on the server, until the council turns them on. */
const OFF_UNLESS_SENT = new Set<FlagKey>(["tryon"])

const fallbackMessages: Record<FlagKey, string> = {
  app: "The CICS Membership app is down for maintenance. Please check back soon.",
  signUps: "New accounts are closed for now. Please check back later.",
  applications: "Membership applications are closed for now.",
  services: "Services are paused for now. Please check back later.",
  study: "The study helper is paused by the council for now. Please check back later.",
  tryon: "Virtual try-on is paused by the council for now. Please check back later.",
}

/**
 * Unknown or missing switches count as on, so a bad response can't lock
 * students out; the exception is OFF_UNLESS_SENT, which the server enforces anyway.
 */
function normalize(raw: unknown): Flags {
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, Partial<FlagState>>
  return Object.fromEntries(
    KEYS.map((key) => {
      const sent = source[key]?.enabled
      const enabled = OFF_UNLESS_SENT.has(key) ? sent === true : sent !== false
      const message = enabled ? null : source[key]?.message || fallbackMessages[key]
      return [key, { enabled, message }]
    })
  ) as Flags
}

function same(a: Flags, b: Flags) {
  return KEYS.every((k) => a[k].enabled === b[k].enabled && a[k].message === b[k].message)
}

type FlagsState = {
  flags: Flags
  /** False only on a first launch until the server answers (or a few seconds pass). */
  ready: boolean
  refresh: () => Promise<void>
}

const FlagsContext = createContext<FlagsState | null>(null)

const CACHE_KEY = "flags"
const DEVICE = "device"
/** While the app is open, check this often. The endpoint is cached on the server. */
const POLL_MS = 2 * 60_000
/** On a first launch with nothing saved, don't hold the splash screen longer than this. */
const FIRST_LOAD_MS = 4_000

/** The server's switches, or null when it can't be reached (keep the last known ones). */
async function fetchFlags(): Promise<Flags | null> {
  try {
    const res = await fetchWithTimeout(`${API_URL}/api/v1/config`)
    if (!res.ok) return null
    return normalize(((await res.json()) as { flags?: unknown }).flags)
  } catch {
    return null
  }
}

export function FlagsProvider({ children }: { children: ReactNode }) {
  const [saved] = useState(() => readCache<Flags>(CACHE_KEY, DEVICE))
  const [flags, setFlags] = useState<Flags>(() => normalize(saved?.value))
  const [ready, setReady] = useState(saved !== null)

  const apply = useCallback((next: Flags) => {
    setFlags((prev) => (same(prev, next) ? prev : next))
  }, [])

  // Remembered for the next launch, so maintenance shows even offline.
  useEffect(() => {
    if (ready) writeCache(CACHE_KEY, DEVICE, flags)
  }, [flags, ready])

  const refresh = useCallback(async () => {
    const next = await fetchFlags()
    if (next) apply(next)
    setReady(true)
  }, [apply])

  useEffect(() => {
    fetchFlags().then((next) => {
      if (next) apply(next)
      setReady(true)
    })
    const timer = setTimeout(() => setReady(true), FIRST_LOAD_MS)
    return () => clearTimeout(timer)
  }, [apply])

  // Check while open, and again whenever the app comes back to the front.
  useEffect(() => {
    let timer = setInterval(refresh, POLL_MS)
    const sub = AppState.addEventListener("change", (state) => {
      clearInterval(timer)
      if (state === "active") {
        refresh()
        timer = setInterval(refresh, POLL_MS)
      }
    })
    return () => {
      clearInterval(timer)
      sub.remove()
    }
  }, [refresh])

  // A request was refused because a switch is off: follow it right away.
  useEffect(
    () =>
      onFlagBlocked(({ flag, message }) => {
        if (!KEYS.includes(flag as FlagKey)) return
        setFlags((prev) => normalize({ ...prev, [flag]: { enabled: false, message } }))
      }),
    []
  )

  useOnReconnect(refresh)

  const value = useMemo(() => ({ flags, ready, refresh }), [flags, ready, refresh])
  return <FlagsContext.Provider value={value}>{children}</FlagsContext.Provider>
}

export function useFlags() {
  const ctx = useContext(FlagsContext)
  if (!ctx) throw new Error("useFlags must be used inside FlagsProvider")
  return ctx
}
