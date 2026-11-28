import { authClient } from "@/lib/auth-client"
import { API_URL } from "@/lib/config"

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
  }
}

/** Calls the admin platform's /api/v1 with the stored session cookie. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const cookie = await authClient.getCookie()
  const headers = new Headers(init?.headers)
  headers.set("Content-Type", "application/json")
  if (cookie) headers.set("Cookie", cookie)

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, credentials: "omit", headers })
  } catch {
    throw new ApiError(0, "Can't reach the CICS server. Check your connection.")
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string }
  if (!res.ok) {
    throw new ApiError(res.status, body.error ?? "Something went wrong. Try again.")
  }
  return body as T
}
