import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import { api } from "@/lib/api"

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
  refresh: () => Promise<void>
  submit: (input: ApplicationInput) => Promise<Membership>
}

const MembershipContext = createContext<MembershipState | null>(null)

/** One membership per signed-in student, shared by every screen. */
export function MembershipProvider({ children }: { children: ReactNode }) {
  const [membership, setMembership] = useState<Membership | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ membership: Membership | null }>("/api/v1/membership")
      setMembership(data.membership)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your membership.")
    } finally {
      setLoading(false)
    }
  }, [])

  const submit = useCallback(async (input: ApplicationInput) => {
    const data = await api<{ membership: Membership }>("/api/v1/membership", {
      method: "POST",
      body: JSON.stringify(input),
    })
    setMembership(data.membership)
    return data.membership
  }, [])

  // No initial fetch here: the home screen refreshes on every focus,
  // including the first one.
  const value = useMemo(
    () => ({ membership, loading, error, refresh, submit }),
    [membership, loading, error, refresh, submit]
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
