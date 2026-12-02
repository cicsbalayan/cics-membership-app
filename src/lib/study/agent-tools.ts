import type { ToolDef } from "@/lib/study/llm"

/**
 * The three tools the model sees. They stay small on purpose: free tiers
 * (Groq, OpenRouter :free) cap tokens per minute, and Composio's own
 * meta-tool schemas run to ~10k tokens. The model finds real app tools with
 * find_app_tools, then calls them through run_app_tool.
 */
export const TOOLS: ToolDef[] = [
  {
    type: "function",
    function: {
      name: "find_app_tools",
      description:
        "Search the student's connected apps (Google Classroom, Drive, Docs, Gmail, Calendar and 1000+ more) for tools that do something. Returns a plan, known pitfalls, exact tool slugs with their input schemas, and which apps are connected. Call this before run_app_tool.",
      parameters: {
        type: "object",
        properties: {
          queries: {
            type: "array",
            items: { type: "string" },
            description: 'One to three short use cases, e.g. ["list my google classroom coursework", "read a google doc"].',
          },
        },
        required: ["queries"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "run_app_tool",
      description:
        "Run one app tool found with find_app_tools. Use the exact slug and follow its input schema. Tools that change something may need the student's OK first.",
      parameters: {
        type: "object",
        properties: {
          tool_slug: { type: "string", description: "Exact slug, e.g. GOOGLE_CLASSROOM_COURSES_LIST." },
          arguments: { type: "object", description: "Arguments matching the tool's input schema." },
        },
        required: ["tool_slug", "arguments"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "connect_app",
      description:
        "Ask the student to connect an app that isn't connected yet (find_app_tools says which). Waits until they finish or decline.",
      parameters: {
        type: "object",
        properties: {
          toolkit: { type: "string", description: "Toolkit slug, e.g. googledrive, gmail, google_classroom." },
          reason: { type: "string", description: "One short sentence on why it's needed." },
        },
        required: ["toolkit", "reason"],
      },
    },
  },
]

type Json = Record<string, unknown>

/** Keeps a JSON schema's shape and drops examples, titles and long prose. */
function slimSchema(s: unknown, depth = 0): unknown {
  if (!s || typeof s !== "object") return s
  if (Array.isArray(s)) return s.map((x) => slimSchema(x, depth + 1))
  const out: Json = {}
  for (const [k, v] of Object.entries(s as Json)) {
    if (k === "examples" || k === "title" || k === "default" || k === "file_uploadable") continue
    if (k === "description" && typeof v === "string") out[k] = v.length > 160 ? `${v.slice(0, 157)}...` : v
    else if (depth > 5) continue
    else out[k] = slimSchema(v, depth + 1)
  }
  return out
}

/**
 * Composio's search answer cut down to what a model needs: the plan,
 * pitfalls, connection status and slim schemas for the main tools.
 */
export function compactSearch(data: Json): string {
  const results = (Array.isArray(data.results) ? data.results : []) as Json[]
  const schemas = (data.tool_schemas ?? {}) as Record<string, Json>
  const wanted = new Set<string>()
  const plans = results.map((r) => {
    const primary = (r.primary_tool_slugs as string[] | undefined) ?? []
    const related = (r.related_tool_slugs as string[] | undefined) ?? []
    primary.forEach((s) => wanted.add(s))
    related.slice(0, 2).forEach((s) => wanted.add(s))
    return {
      use_case: r.use_case,
      plan: ((r.recommended_plan_steps as string[] | undefined) ?? []).slice(0, 8),
      pitfalls: ((r.known_pitfalls as string[] | undefined) ?? []).slice(0, 5),
      tools: primary,
      related: related.slice(0, 6),
    }
  })
  const connections = ((data.toolkit_connection_statuses as Json[] | undefined) ?? []).map((c) => ({
    toolkit: c.toolkit,
    connected: c.has_active_connection === true,
  }))
  const tools: Json[] = []
  let size = 0
  for (const slug of wanted) {
    const s = schemas[slug]
    if (!s) continue
    const entry = {
      slug,
      description: typeof s.description === "string" ? s.description.slice(0, 300) : "",
      input_schema: slimSchema(s.input_schema),
    }
    const len = JSON.stringify(entry).length
    if (size + len > 9000 && tools.length) break
    size += len
    tools.push(entry)
  }
  return JSON.stringify({ results: plans, connections, tool_schemas: tools })
}

/** Cuts long strings and lists so a tool result fits a free tier's budget. */
function trim(v: unknown, depth = 0): unknown {
  if (typeof v === "string") return v.length > 2000 ? `${v.slice(0, 2000)}… [cut]` : v
  if (Array.isArray(v)) {
    const items = v.slice(0, 30).map((x) => trim(x, depth + 1))
    return v.length > 30 ? [...items, `… ${v.length - 30} more`] : items
  }
  if (v && typeof v === "object") {
    if (depth > 8) return "[nested]"
    return Object.fromEntries(Object.entries(v as Json).map(([k, x]) => [k, trim(x, depth + 1)]))
  }
  return v
}

export function compactResult(data: unknown, limit = 12_000) {
  const text = JSON.stringify(trim(data)) ?? "null"
  return text.length > limit ? `${text.slice(0, limit)}… [result cut; ask for less, e.g. a smaller pageSize]` : text
}

const READ = /_(LIST|GET|SEARCH|FETCH|FIND|READ|RETRIEVE|QUERY|DOWNLOAD|EXPORT|DESCRIBE|COUNT|CHECK|VIEW)(_|$)/
const WRITE =
  /(CREATE|UPDATE|DELETE|SEND|PATCH|MODIFY|REMOVE|ADD|INSERT|MOVE|TRASH|SHARE|UPLOAD|RECLAIM|TURN_IN|POST|REPLY|INVITE|REPLACE|RENAME|ARCHIVE|EMPTY|REVOKE|SET|COPY)/

/** True when a tool only reads. Composio's readOnlyHint decides; the slug is the fallback. */
export function isReadOnly(slug: string, tags: string[]) {
  if (tags.includes("readOnlyHint")) return true
  if (tags.some((t) => t === "destructiveHint" || t === "writeOnlyHint" || t === "createHint" || t === "updateHint")) {
    return false
  }
  const s = slug.toUpperCase()
  return READ.test(s) && !WRITE.test(s.replace(/^[A-Z]+_/, ""))
}

/** "GOOGLE_CLASSROOM_COURSES_LIST" -> "Google Classroom courses list" */
export function toolLabel(slug: string) {
  const words = slug.toLowerCase().split("_")
  const apps: Record<string, string> = {
    googledocs: "Google Docs",
    googledrive: "Google Drive",
    googlecalendar: "Google Calendar",
    googlesheets: "Google Sheets",
    gmail: "Gmail",
  }
  if (words[0] === "google" && words[1] === "classroom") return `Classroom: ${words.slice(2).join(" ")}`
  const app = apps[words[0]] ?? words[0].charAt(0).toUpperCase() + words[0].slice(1)
  return `${app}: ${words.slice(1).join(" ")}`
}

/** Parses tool-call arguments, which some models send as broken or double-encoded JSON. */
export function parseArgs(raw: string): Json {
  try {
    let v: unknown = JSON.parse(raw || "{}")
    if (typeof v === "string") v = JSON.parse(v)
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {}
  } catch {
    return {}
  }
}
