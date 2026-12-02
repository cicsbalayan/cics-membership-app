/**
 * Composio from the phone, ported from Tadone's Composio.kt. The student
 * signs in to their own Composio account (the same browser flow as
 * `composio login`), and Composio holds their Google and other app logins.
 * Tool search goes through Composio's tool router, which picks the right
 * tools for a request by meaning, so nothing has to be set up by hand.
 */
const API = "https://backend.composio.dev/api/v3"
const API_31 = "https://backend.composio.dev/api/v3.1"
const LOGIN_WEB = "https://dashboard.composio.dev/"

/** Composio "user" that owns the student's app connections, as in Tadone. */
export const COMPOSIO_USER = "default"

export class ComposioError extends Error {
  constructor(
    message: string,
    readonly status = 500
  ) {
    super(message)
  }
}

export type ComposioAuth = { apiKey: string; projectId: string; email: string; projectName: string }

/** Toolkit slug -> its active connection. */
export type Connections = Record<string, { id: string; authConfigId: string }>

type Json = Record<string, unknown>

/* At most three requests in flight, however many screens ask at once. */
let inFlight = 0
const waiting: (() => void)[] = []
async function gate<T>(fn: () => Promise<T>) {
  if (inFlight >= 3) await new Promise<void>((r) => waiting.push(r))
  inFlight++
  try {
    return await fn()
  } finally {
    inFlight--
    waiting.shift()?.()
  }
}

function headersFor(auth: Pick<ComposioAuth, "apiKey" | "projectId">): Record<string, string> {
  // A user key (uak_) is scoped to a project by header; a project key (ak_) works alone.
  if (auth.apiKey.startsWith("uak_")) {
    return { "x-user-api-key": auth.apiKey, ...(auth.projectId ? { "x-project-id": auth.projectId } : {}) }
  }
  return { "x-api-key": auth.apiKey }
}

async function request(url: string, init: RequestInit & { what: string; timeout?: number }): Promise<Json> {
  return gate(async () => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), init.timeout ?? 60_000)
    let res: Response
    try {
      res = await fetch(url, { ...init, signal: controller.signal })
    } catch {
      throw new ComposioError(`Couldn't reach Composio (${init.what}). Check your connection.`, 0)
    } finally {
      clearTimeout(timer)
    }
    const text = await res.text()
    let body: unknown = text
    try {
      body = JSON.parse(text)
    } catch {}
    if (!res.ok) {
      const err = (body as Json | null)?.error
      const message =
        (typeof err === "object" && err && typeof (err as Json).message === "string" && (err as Json).message) ||
        (typeof err === "string" && err) ||
        text.slice(0, 200)
      throw new ComposioError(
        res.status === 401 || res.status === 403
          ? "Composio rejected your sign-in. Sign in again in Study settings."
          : `${init.what} failed (${res.status}): ${message}`,
        res.status
      )
    }
    return (typeof body === "object" && body ? body : {}) as Json
  })
}

function call(auth: ComposioAuth, method: string, path: string, body?: unknown, base = API) {
  return request(`${base}${path}`, {
    method,
    what: "Composio",
    headers: { ...headersFor(auth), ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
}

/** Runs a tool and returns its `data`. */
export async function execute(auth: ComposioAuth, slug: string, args: Json): Promise<Json> {
  const res = await call(auth, "POST", `/tools/execute/${encodeURIComponent(slug)}`, {
    user_id: COMPOSIO_USER,
    arguments: args,
    version: "latest",
  }).catch((e: unknown) => {
    if (e instanceof Error && /no connected account|no active connection/i.test(e.message)) {
      throw new ComposioError(`Connect ${appName(slug.split("_")[0])} in Study settings first.`, 412)
    }
    throw e
  })
  if (res.successful === false) {
    const err = res.error
    throw new ComposioError(typeof err === "string" ? err : `${slug} failed`, 422)
  }
  return (res.data ?? {}) as Json
}

function appName(prefix: string) {
  const names: Record<string, string> = {
    GOOGLE: "Google Classroom",
    GOOGLEDRIVE: "Google Drive",
    GOOGLEDOCS: "Google Docs",
    GMAIL: "Gmail",
    GOOGLECALENDAR: "Google Calendar",
  }
  return names[prefix] ?? "that app"
}

/* ------------------------------------------------------------------ */
/* Connecting apps                                                     */
/* ------------------------------------------------------------------ */

/** An enabled auth config for the toolkit, creating a Composio-managed one if needed. */
async function ensureAuthConfig(auth: ComposioAuth, toolkit: string) {
  const list = await call(auth, "GET", `/auth_configs?toolkit_slug=${encodeURIComponent(toolkit)}`)
  const items = (list.items as Json[] | undefined) ?? []
  const enabled = items.find((i) => String(i.status ?? "").toUpperCase() !== "DISABLED")
  if (typeof enabled?.id === "string") return enabled.id
  const made = await call(auth, "POST", "/auth_configs", {
    toolkit: { slug: toolkit },
    auth_config: { type: "use_composio_managed_auth" },
  })
  const id = (made.auth_config as Json | undefined)?.id ?? made.id
  if (typeof id !== "string") throw new ComposioError(`Composio can't connect ${toolkit} yet.`)
  return id
}

/** The page where the student signs in to the app. */
export async function connectLink(auth: ComposioAuth, toolkit: string) {
  const authConfigId = await ensureAuthConfig(auth, toolkit)
  const res = await call(auth, "POST", "/connected_accounts/link", {
    auth_config_id: authConfigId,
    user_id: COMPOSIO_USER,
  })
  const url = res.redirect_url ?? res.redirectUrl
  if (typeof url !== "string") throw new ComposioError("Composio did not return a sign-in link.")
  return url
}

export async function connections(auth: ComposioAuth): Promise<Connections> {
  const res = await call(
    auth,
    "GET",
    `/connected_accounts?user_ids=${COMPOSIO_USER}&statuses=ACTIVE&limit=100`
  )
  const out: Connections = {}
  for (const item of (res.items as Json[] | undefined) ?? []) {
    const slug = (item.toolkit as Json | undefined)?.slug
    const authConfigId = (item.auth_config as Json | undefined)?.id
    if (typeof slug === "string" && typeof item.id === "string" && !out[slug]) {
      out[slug] = { id: item.id, authConfigId: typeof authConfigId === "string" ? authConfigId : "" }
    }
  }
  return out
}

export async function disconnect(auth: ComposioAuth, connectedAccountId: string) {
  await call(auth, "DELETE", `/connected_accounts/${encodeURIComponent(connectedAccountId)}`)
}

/* ------------------------------------------------------------------ */
/* Sign in with Composio                                               */
/* ------------------------------------------------------------------ */

export type LoginSession = { id: string; url: string; expiresAt: number }

export async function startLogin(): Promise<LoginSession> {
  const s = await request(`${API_31}/cli/create-session`, {
    method: "POST",
    what: "Composio sign-in",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scope: "user" }),
  })
  if (typeof s.id !== "string") throw new ComposioError("Composio did not start a sign-in.")
  const expires = typeof s.expiresAt === "string" ? Date.parse(s.expiresAt) : NaN
  return {
    id: s.id,
    url: `${LOGIN_WEB}?cliKey=${encodeURIComponent(s.id)}`,
    expiresAt: Number.isFinite(expires) ? expires : Date.now() + 10 * 60_000,
  }
}

/** The account once the browser sign-in is done, or null while it's still waiting. */
export async function checkLogin(sessionId: string): Promise<ComposioAuth | null> {
  const r = await request(`${API_31}/cli/get-session?id=${encodeURIComponent(sessionId)}`, {
    what: "Composio sign-in",
  })
  if (r.status !== "linked") return null
  if (typeof r.api_key !== "string") throw new ComposioError("Sign-in finished but Composio sent no key.")
  const email = (r.account as Json | undefined)?.email
  return accountFor(r.api_key, typeof email === "string" ? email : "")
}

/** Checks a pasted key, or the one sign-in returned, and finds its project. */
export async function accountFor(apiKey: string, email = ""): Promise<ComposioAuth> {
  const key = apiKey.trim()
  if (!key.startsWith("uak_")) {
    // A project key: prove it works with a cheap call.
    await call({ apiKey: key, projectId: "", email: "", projectName: "" }, "GET", "/auth_configs?limit=1")
    return { apiKey: key, projectId: "", email, projectName: "Project key" }
  }
  const info = await request(`${API_31}/auth/session/info`, {
    what: "Composio account lookup",
    headers: { "x-user-api-key": key },
  })
  const project = info.project as Json | undefined
  if (!project) throw new ComposioError("Your Composio account has no project yet. Create one at dashboard.composio.dev.")
  const member = info.org_member as Json | undefined
  return {
    apiKey: key,
    projectId: String(project.nano_id ?? project.id ?? ""),
    projectName: String(project.name ?? ""),
    email: email || String(member?.email ?? ""),
  }
}

/* ------------------------------------------------------------------ */
/* Tool router: automatic tool search                                  */
/* ------------------------------------------------------------------ */

let routerSession: { key: string; id: string } | null = null

/** A tool router session that sees the student's current connections. Reused until they change. */
async function session(auth: ComposioAuth, conns: Connections, fresh = false) {
  const authConfigs = Object.fromEntries(
    Object.entries(conns)
      .filter(([, c]) => c.authConfigId)
      .map(([slug, c]) => [slug, c.authConfigId])
  )
  const key = `${auth.apiKey.slice(-6)}|${JSON.stringify(authConfigs)}`
  if (!fresh && routerSession?.key === key) return routerSession.id
  const res = await call(
    auth,
    "POST",
    "/tool_router/session",
    { user_id: COMPOSIO_USER, auth_configs: authConfigs, workbench: { enable: false } },
    API_31
  )
  if (typeof res.session_id !== "string") throw new ComposioError("Composio didn't start a tool session.")
  routerSession = { key, id: res.session_id }
  return res.session_id
}

/** Finds tools for plain-language use cases, with a plan and their input schemas. */
export async function searchTools(auth: ComposioAuth, conns: Connections, queries: string[]): Promise<Json> {
  const body = { slug: "COMPOSIO_SEARCH_TOOLS", arguments: { queries: queries.map((use_case) => ({ use_case })) } }
  const run = async (fresh: boolean) => {
    const id = await session(auth, conns, fresh)
    return call(auth, "POST", `/tool_router/session/${id}/execute_meta`, body, API_31)
  }
  const res = await run(false).catch((e: unknown) => {
    // Sessions expire; start a new one once.
    if (e instanceof ComposioError && (e.status === 404 || e.status === 410)) return run(true)
    throw e
  })
  if (res.error) throw new ComposioError(String(res.error), 422)
  return (res.data ?? {}) as Json
}

const toolTags = new Map<string, string[]>()

/** A tool's hint tags, such as readOnlyHint. Cached for the app's lifetime. */
export async function tagsFor(auth: ComposioAuth, slug: string) {
  const known = toolTags.get(slug)
  if (known) return known
  const res = await call(auth, "GET", `/tools/${encodeURIComponent(slug)}`).catch(() => null)
  if (!res) return []
  const tags = Array.isArray(res.tags) ? (res.tags as unknown[]).filter((t): t is string => typeof t === "string") : []
  toolTags.set(slug, tags)
  return tags
}
