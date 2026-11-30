import { useCallback, useState } from "react"

import { ApiError, api } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"

/**
 * A membership-fee collection from Project C.L.E.A.R, the council's public
 * ledger, that lists the student's SR code as a payer.
 */
export type Payment = {
  id: string
  /** YYYY-MM-DD */
  paidOn: string
  description: string
  /** The whole entry; for a class payment that's every student in it. */
  amountCentavos: number
  /** OR or reference number. */
  reference: string | null
  receiptUrl: string | null
  /** "First semester, A.Y. 2026–2027" */
  period: string
  /** Students this entry covers: 1 for a single payment, more for a class payment. */
  groupSize: number
  eventName: string | null
}

export type PaymentHistory = {
  srCode: string
  payments: Payment[]
  /** The public ledger, for "Open Project C.L.E.A.R". */
  ledgerUrl: string | null
}

const CACHE = "payments"

/** The student's payment history. Online first; the saved copy shows offline. */
export function usePayments() {
  const userId = authClient.useSession().data?.user.id ?? ""
  const [history, setHistory] = useState<PaymentHistory | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const next = await api<PaymentHistory>("/api/v1/membership/payments")
      setHistory(next)
      setError(null)
      setSavedAt(null)
      writeCache(CACHE, userId, next)
    } catch (e) {
      const saved = e instanceof ApiError && e.offline ? readCache<PaymentHistory>(CACHE, userId) : null
      if (saved) {
        setHistory(saved.value)
        setSavedAt(saved.savedAt)
        setError(null)
      } else {
        setHistory(null)
        setError(e instanceof Error ? e.message : "Couldn't load your payments.")
      }
    } finally {
      setLoading(false)
    }
  }, [userId])

  return { history, loading, error, savedAt, refresh }
}

/** "₱1,250.00": ledger amounts always show centavos. */
export function pesos(centavos: number) {
  const [whole, frac] = (centavos / 100).toFixed(2).split(".")
  return `₱${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${frac}`
}

/** The student's part of a class payment; the whole amount for a single one. */
export function shareOf(p: Payment) {
  const size = Math.max(1, p.groupSize)
  return { centavos: Math.round(p.amountCentavos / size), exact: p.amountCentavos % size === 0 }
}

/** Ledger dates are plain days; noon keeps them on the same day in any timezone. */
export function formatDay(day: string) {
  return new Date(`${day}T12:00:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/** Newest period first, keeping the server's newest-first order inside each. */
export function groupByPeriod(payments: Payment[]) {
  const groups = new Map<string, Payment[]>()
  for (const p of payments) groups.set(p.period, [...(groups.get(p.period) ?? []), p])
  return [...groups.entries()].map(([title, items]) => ({ title, items }))
}
