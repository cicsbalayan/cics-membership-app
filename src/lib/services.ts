import { useCallback, useState } from "react"

import { ApiError, api } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"

/**
 * Services the council runs in the app: perks (info), links and request
 * desks. Members-only services are listed for everyone, but the server
 * leaves out their details and link (`locked`) unless the student is an
 * active member.
 */
export type ServiceKind = "info" | "link" | "request"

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
export type ServiceDetail = { member: boolean; service: Service; requests: ServiceRequest[] }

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

  return { data, loading, error, refresh, sendRequest }
}

export const requestStatusLabels: Record<ServiceRequest["status"], string> = {
  open: "Waiting",
  done: "Done",
  declined: "Declined",
}
