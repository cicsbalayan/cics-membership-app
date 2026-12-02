import {
  compactResult,
  compactSearch,
  isReadOnly,
  parseArgs,
  TOOLS,
  toolLabel,
} from "@/lib/study/agent-tools"
import { dueLabel, isDone, stateLabel, type Assignment } from "@/lib/study/classroom"
import { execute, searchTools, tagsFor, type ComposioAuth, type Connections } from "@/lib/study/composio"
import { AiError, complete, type ChatMessage } from "@/lib/study/llm"
import type { AiConfig } from "@/lib/study/providers"

/** A line shown under the chat while the helper works. */
export type Activity = { label: string; tone: "info" | "done" | "error" }

export type AgentHooks = {
  onActivity: (a: Activity) => void
  /** Asks the student before a tool that changes something. */
  approve: (req: { slug: string; label: string; args: Record<string, unknown> }) => Promise<boolean>
  /** Opens the app's sign-in and waits for the connection. */
  connect: (toolkit: string, reason: string) => Promise<boolean>
}

export type AgentInput = {
  ai: AiConfig
  composio: ComposioAuth | null
  connections: Connections
  /** Past turns, oldest first, as plain user and assistant text. */
  history: { role: "user" | "assistant"; content: string }[]
  assignments: Assignment[]
  focus: Assignment | null
  askBeforeChanges: boolean
  hooks: AgentHooks
  signal?: AbortSignal
}

const MAX_STEPS = 12

const PERSONA = `You are the CICS Study Helper, inside the CICS Student Council's membership app at Batangas State University (Balayan). You help a student understand and finish their schoolwork.
- When the student asks you to answer an assignment, write a complete, well-organised answer they can submit, in their own class's terms. Then add a short "How this was worked out" section so they understand it and can explain it if asked.
- For problem sets, show the working. For essays, give a clear thesis and structure. Match any instructions, word counts and formats in the assignment.
- Say plainly when something is uncertain or when you couldn't open a file, instead of guessing.
- Be concise and warm. Use Markdown headings and lists when they help. Never use emojis.`

const TOOL_GUIDE = `You can act in the student's apps through Composio:
- To read or do anything in an app (Google Classroom, Drive, Docs, Gmail, Calendar and many more), call find_app_tools with short use cases, follow its plan and pitfalls, then call run_app_tool with exact slugs and schema-matching arguments. Never invent slugs or argument values.
- If find_app_tools says an app isn't connected, call connect_app and continue once it's connected.
- Google Classroom only lets the app that created an assignment turn it in or attach files, so you can't submit for the student. To hand in work, the student taps "Save as Google Doc" under your answer, then attaches that doc in Classroom and turns it in there.
- Prefer reading only what you need (small page sizes).`

function line(a: Assignment) {
  return `- ${a.title} (${a.course}) | ${dueLabel(a)} | ${stateLabel(a)} | courseId ${a.courseId}, courseWorkId ${a.workId}`
}

function systemPrompt(input: AgentInput) {
  const now = new Date()
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const parts = [PERSONA, `Current time: ${now.toLocaleString("en-PH")} (${zone}).`]
  const open = input.assignments.filter((a) => !isDone(a)).slice(0, 40)
  if (open.length) parts.push(`The student's open Classroom work:\n${open.map(line).join("\n")}`)
  const f = input.focus
  if (f) {
    const mats = f.materials.map((m) => `- ${m.title} (${m.kind}${m.driveId ? `, Drive file id ${m.driveId}` : ""}) ${m.url}`)
    parts.push(
      [
        "The student is working on this assignment now:",
        line(f),
        f.points ? `Points: ${f.points}` : "",
        `Instructions:\n${f.description.slice(0, 6000) || "(none written; check the attachments)"}`,
        mats.length ? `Attachments:\n${mats.join("\n")}` : "",
      ]
        .filter(Boolean)
        .join("\n")
    )
  }
  if (input.composio) {
    const apps = Object.keys(input.connections)
    parts.push(TOOL_GUIDE, `Connected apps: ${apps.length ? apps.join(", ") : "none yet"}.`)
  } else {
    parts.push("No apps are connected, so work only from what the student tells you. If they want you to read Classroom or Drive, tell them to sign in to Composio in Study settings.")
  }
  return parts.join("\n\n")
}

async function runTool(
  input: AgentInput,
  name: string,
  args: Record<string, unknown>
): Promise<string> {
  const { composio, hooks } = input
  if (!composio) return "Apps aren't set up. Tell the student to sign in to Composio in Study settings."

  if (name === "find_app_tools") {
    const queries = (Array.isArray(args.queries) ? args.queries : [args.queries])
      .filter((q): q is string => typeof q === "string" && !!q.trim())
      .slice(0, 3)
    if (!queries.length) return "Give one to three use cases in `queries`."
    hooks.onActivity({ label: `Looking for tools: ${queries.join("; ")}`, tone: "info" })
    return compactSearch(await searchTools(composio, input.connections, queries))
  }

  if (name === "connect_app") {
    const toolkit = String(args.toolkit ?? "").toLowerCase().trim()
    if (!toolkit) return "Name the toolkit to connect."
    if (input.connections[toolkit]) return `${toolkit} is already connected.`
    hooks.onActivity({ label: `Asking you to connect ${toolkit}`, tone: "info" })
    const ok = await hooks.connect(toolkit, String(args.reason ?? ""))
    return ok ? `${toolkit} is connected now. Continue.` : `The student didn't connect ${toolkit}. Don't try again; work without it.`
  }

  if (name === "run_app_tool") {
    const slug = String(args.tool_slug ?? "").toUpperCase().trim()
    const toolArgs = (args.arguments && typeof args.arguments === "object" ? args.arguments : {}) as Record<string, unknown>
    if (!slug) return "Give the exact tool_slug."
    const label = toolLabel(slug)
    if (input.askBeforeChanges && !isReadOnly(slug, await tagsFor(composio, slug))) {
      hooks.onActivity({ label: `Waiting for your OK: ${label}`, tone: "info" })
      if (!(await hooks.approve({ slug, label, args: toolArgs }))) {
        hooks.onActivity({ label: `You said no to ${label}`, tone: "error" })
        return "The student declined this action. Don't retry it; ask what they'd like instead."
      }
    }
    hooks.onActivity({ label, tone: "info" })
    try {
      const data = await execute(composio, slug, toolArgs)
      hooks.onActivity({ label, tone: "done" })
      return compactResult(data)
    } catch (e) {
      hooks.onActivity({ label: `${label} failed`, tone: "error" })
      return `Error: ${e instanceof Error ? e.message : String(e)}`
    }
  }

  return `Unknown tool ${name}.`
}

/**
 * Runs one turn: the model answers, calling tools as it goes, until it
 * writes a reply. Returns the reply text and the model that wrote it.
 */
export async function runAgent(input: AgentInput, question: string) {
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt(input) },
    ...input.history.slice(-16),
    { role: "user", content: question },
  ]
  const tools = input.composio ? TOOLS : []
  let ai = input.ai
  let model = ai.model

  for (let step = 0; step < MAX_STEPS; step++) {
    const reply = await complete(ai, messages, tools, input.signal)
    model = reply.model
    // A fallback answered: stay on it for the rest of this turn instead of retrying the busy model each step.
    if (model !== ai.model) ai = { ...ai, model, fallbacks: [ai.model, ...ai.fallbacks.filter((m) => m !== model)] }
    const calls = reply.message.tool_calls ?? []
    messages.push(reply.message)
    if (!calls.length) {
      const text = reply.message.content?.trim()
      if (text) return { text, model }
      throw new AiError("The model sent an empty answer. Try again, or pick another model.", 502)
    }
    for (const c of calls) {
      if (input.signal?.aborted) throw new AiError("Stopped.", -1)
      let result: string
      try {
        result = await runTool(input, c.function.name, parseArgs(c.function.arguments))
      } catch (e) {
        result = `Error: ${e instanceof Error ? e.message : String(e)}`
      }
      messages.push({ role: "tool", tool_call_id: c.id, content: result })
    }
  }

  // Out of steps: ask for a final answer with no more tools.
  messages.push({ role: "user", content: "Stop using tools now and answer with what you have." })
  const last = await complete(ai, messages, tools, input.signal, "none")
  return { text: last.message.content?.trim() || "I ran out of steps before finishing. Try a narrower request.", model: last.model }
}
