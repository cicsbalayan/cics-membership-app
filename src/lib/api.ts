import { authClient } from "@/lib/auth-client"
import { API_URL } from "@/lib/config"

export class ApiError extends Error {
  constructor(
    /** 0 means the request never reached the server (offline or timed out). */
    public status: number,
    message: string
  ) {
    super(message)
  }

  get offline() {
    return this.status === 0
  }
}

const TIMEOUT_MS = 12_000

type FlagBlock = { flag: string; message: string }
const flagListeners = new Set<(block: FlagBlock) => void>()

/**
 * Called whenever the server answers 503 because the council switched part
 * of the app off, so the app can switch with it before its next check.
 */
export function onFlagBlocked(listener: (block: FlagBlock) => void) {
  flagListeners.add(listener)
  return () => {
    flagListeners.delete(listener)
  }
}

/** Tells the flag listeners when an answer says a council switch is off. */
export function reportFlagBlock(status: number, body: { error?: string; flag?: string }) {
  if (status !== 503 || !body.flag) return
  const block = { flag: body.flag, message: body.error ?? "" }
  flagListeners.forEach((listener) => listener(block))
}

/** Calls the admin platform's /api/v1 with the stored session cookie. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const cookie = await authClient.getCookie()
  const headers = new Headers(init?.headers)
  headers.set("Content-Type", "application/json")
  if (cookie) headers.set("Cookie", cookie)

  let res: Response
  try {
    res = await fetchWithTimeout(`${API_URL}${path}`, {
      ...init,
      credentials: "omit",
      headers,
    })
  } catch {
    throw new ApiError(0, "Can't reach the CICS server. Check your connection.")
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string; flag?: string }
  reportFlagBlock(res.status, body)
  if (!res.ok) {
    throw new ApiError(res.status, body.error ?? "Something went wrong. Try again.")
  }
  return body as T
}

/** fetch that gives up after TIMEOUT_MS, so a dead connection falls back fast. */
export async function fetchWithTimeout(url: string, init?: RequestInit) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}
