import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import { ApiError, api } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"
import { useOnReconnect } from "@/lib/network"

export type MembershipStatus = "pending" | "approved" | "rejected"

export type Membership = {
  id: string
  fullName: string
  srCode: string
  program: string
  yearLevel: number
  section: string
  contactNumber: string | null
  academicYear: string
  status: MembershipStatus
  memberNo: string | null
  reviewNote: string | null
  submittedAt: string
  reviewedAt: string | null
  verifyUrl: string | null
}

export type ApplicationInput = {
  fullName: string
  srCode: string
  yearLevel: number
  section: string
  contactNumber?: string
}

type MembershipState = {
  membership: Membership | null
  loading: boolean
  error: string | null
  /** Set while showing the copy saved on the phone because the server is unreachable. */
  savedAt: string | null
  refresh: () => Promise<void>
  submit: (input: ApplicationInput) => Promise<Membership>
}

const MembershipContext = createContext<MembershipState | null>(null)

const CACHE_KEY = "membership"

/**
 * One membership per signed-in student, shared by every screen. Online-first:
 * every refresh asks the server, and the copy saved on the phone is only
 * shown when the server can't be reached (so the digital ID works offline).
 */
export function MembershipProvider({ children }: { children: ReactNode }) {
  const { data: session } = authClient.useSession()
  const userId = session?.user.id ?? ""
  const [membership, setMembership] = useState<Membership | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ membership: Membership | null }>("/api/v1/membership")
      setMembership(data.membership)
      setError(null)
      setSavedAt(null)
      writeCache(CACHE_KEY, userId, data.membership)
    } catch (e) {
      const saved =
        e instanceof ApiError && e.offline
          ? readCache<Membership | null>(CACHE_KEY, userId)
          : null
      if (saved) {
        setMembership(saved.value)
        setSavedAt(saved.savedAt)
        setError(null)
      } else {
        setError(e instanceof Error ? e.message : "Couldn't load your membership.")
      }
    } finally {
      setLoading(false)
    }
  }, [userId])

  const submit = useCallback(
    async (input: ApplicationInput) => {
      const data = await api<{ membership: Membership }>("/api/v1/membership", {
        method: "POST",
        body: JSON.stringify(input),
      })
      setMembership(data.membership)
      setSavedAt(null)
      writeCache(CACHE_KEY, userId, data.membership)
      return data.membership
    },
    [userId]
  )

  useOnReconnect(refresh)

  // No initial fetch here: the home screen refreshes on every focus,
  // including the first one.
  const value = useMemo(
    () => ({ membership, loading, error, savedAt, refresh, submit }),
    [membership, loading, error, savedAt, refresh, submit]
  )
  return <MembershipContext.Provider value={value}>{children}</MembershipContext.Provider>
}

export function useMembership() {
  const ctx = useContext(MembershipContext)
  if (!ctx) throw new Error("useMembership must be used inside MembershipProvider")
  return ctx
}

export function yearLevelLabel(n: number) {
  return ["1st", "2nd", "3rd", "4th"][n - 1] + " year"
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/** "just now", "5m ago", "3h ago", "yesterday", then a date. */
export function timeAgo(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  if (hours < 48) return "yesterday"
  return formatDate(iso)
}
