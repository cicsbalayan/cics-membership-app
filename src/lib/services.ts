import { useCallback, useState } from "react"

import { ApiError, api } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"
import type { PrintJob } from "@/lib/print"

/**
 * Services the council runs in the app: perks (info), links and request
 * desks. Members-only services are listed for everyone, but the server
 * leaves out their details and link (`locked`) unless the student is an
 * active member.
 */
/** Perks are claimed with the digital ID and live on the ID tab; the rest are on Services. */
export type ServiceKind = "perk" | "info" | "link" | "request" | "print"

/**
 * A price list in centavos, e.g. printing at ₱3 a page with ₱1 off. The
 * discount is for whoever may use the service, so on a members-only one a
 * locked student sees the member price they'd get by joining.
 */
export type ServicePricing = {
  unit: string
  rates: { label: string; price: number; discount: number }[]
}

/** One entry in a service's list of links, e.g. a capstone and its Drive folder. */
export type ServiceLink = { title: string; note: string; url: string }

export type Service = {
  id: string
  title: string
  summary: string
  icon: string
  kind: ServiceKind
  audience: "everyone" | "members"
  /** "paused": listed, but the council switched it off for now. */
  status: "live" | "paused"
  locked: boolean
  details: string | null
  url: string | null
  /** Missing from lists saved by older versions of the app. */
  pricing?: ServicePricing | null
  /** Only sent to students allowed to use a live service; `linkCount` is always sent. */
  links?: ServiceLink[] | null
  linkCount?: number
}

export type ServiceRequest = {
  id: string
  message: string
  status: "open" | "done" | "declined"
  reply: string | null
  createdAt: string
  resolvedAt: string | null
}

type ServiceList = { member: boolean; services: Service[] }
export type ServiceDetail = {
  member: boolean
  service: Service
  requests: ServiceRequest[]
  /** A print desk's jobs from this student; missing from older servers. */
  printJobs?: PrintJob[]
}

export type PrintOrder = { fileId: string; option: string; copies: number; pageRange: string; note: string }

const LIST_CACHE = "services"

function useUserId() {
  return authClient.useSession().data?.user.id ?? ""
}

/** The Services tab. Online-first; the saved list only shows when offline. */
export function useServices() {
  const userId = useUserId()
  const [data, setData] = useState<ServiceList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const list = await api<ServiceList>("/api/v1/services")
      setData(list)
      setError(null)
      setSavedAt(null)
      writeCache(LIST_CACHE, userId, list)
    } catch (e) {
      const saved =
        e instanceof ApiError && e.offline ? readCache<ServiceList>(LIST_CACHE, userId) : null
      if (saved) {
        setData(saved.value)
        setSavedAt(saved.savedAt)
        setError(null)
      } else {
        setError(e instanceof Error ? e.message : "Couldn't load services.")
      }
    } finally {
      setLoading(false)
    }
  }, [userId])

  return { data, loading, error, savedAt, refresh }
}

/** One service and the student's own requests to it. */
export function useService(id: string) {
  const [data, setData] = useState<ServiceDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setData(await api<ServiceDetail>(`/api/v1/services/${encodeURIComponent(id)}`))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load this service.")
    } finally {
      setLoading(false)
    }
  }, [id])

  /** Sends a request; throws with the server's message if it's refused. */
  const sendRequest = useCallback(
    async (message: string) => {
      const { request } = await api<{ request: ServiceRequest }>(
        `/api/v1/services/${encodeURIComponent(id)}/requests`,
        { method: "POST", body: JSON.stringify({ message }) }
      )
      setData((prev) => (prev ? { ...prev, requests: [request, ...prev.requests] } : prev))
      return request
    },
    [id]
  )

  /** Sends an uploaded file to this print desk; the server prices it. */
  const sendPrint = useCallback(
    async (order: PrintOrder) => {
      const { job } = await api<{ job: PrintJob }>(`/api/v1/services/${encodeURIComponent(id)}/print`, {
        method: "POST",
        body: JSON.stringify(order),
      })
      setData((prev) => (prev ? { ...prev, printJobs: [job, ...(prev.printJobs ?? [])] } : prev))
      return job
    },
    [id]
  )

  return { data, loading, error, refresh, sendRequest, sendPrint }
}

/** Centavos as pesos: "₱3" or "₱2.50". */
export function peso(centavos: number) {
  const value = centavos / 100
  return `₱${Number.isInteger(value) ? value : value.toFixed(2)}`
}

/** Short pitch for cards, e.g. "₱1 off / page", or null when nothing is discounted. */
export function discountLabel(pricing: ServicePricing | null | undefined) {
  const discounts = pricing?.rates.map((r) => r.discount) ?? []
  const best = Math.max(0, ...discounts)
  if (!pricing || best === 0) return null
  const same = discounts.every((d) => d === best)
  return `${same ? "" : "Up to "}${peso(best)} off / ${pricing.unit}`
}

export const requestStatusLabels: Record<ServiceRequest["status"], string> = {
  open: "Waiting",
  done: "Done",
  declined: "Declined",
}
