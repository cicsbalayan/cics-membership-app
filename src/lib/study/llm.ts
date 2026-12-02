import { provider, type AiConfig } from "@/lib/study/providers"

/** OpenAI-style chat messages, the shape every supported provider speaks. */
export type ToolCall = {
  id: string
  type: "function"
  function: { name: string; arguments: string }
  /** Gemini keeps its thought signature here; it must be sent back unchanged. */
  extra_content?: unknown
}

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string }

export type ToolDef = {
  type: "function"
  function: { name: string; description: string; parameters: Record<string, unknown> }
}

export class AiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

/** Busy, rate-limited, retired or timed out: worth another try on another model. */
const RETRYABLE = [0, 404, 408, 429, 500, 502, 503, 504, 529]
const TIMEOUT_MS = 90_000

type Reply = { message: Extract<ChatMessage, { role: "assistant" }>; model: string }

function friendly(status: number, detail: string, cfg: AiConfig, model: string) {
  const name = provider(cfg.provider).name
  if (status === 401 || status === 403) return `${name} rejected your key. Set it up again in Study settings.`
  if (status === 402) return `${name} says your account is out of credit.`
  if (status === 429) return `${name} is rate-limiting you right now. Wait a minute, or pick another model in Study settings.`
  if (status === 404) return `${model} isn't available on ${name} any more. Pick another model in Study settings.`
  if (status === 0) return `${name} took too long to answer. Try again.`
  if (/tool|function/i.test(detail) && status === 400) {
    return `${model} can't use tools. Pick another model in Study settings.`
  }
  return `${name} error ${status}: ${detail.slice(0, 200)}`
}

/** Keeps only the fields every provider accepts, plus Gemini's signature. */
function clean(messages: ChatMessage[]) {
  return messages.map((m) => {
    if (m.role !== "assistant") return m
    const out: Record<string, unknown> = { role: "assistant", content: m.content ?? "" }
    if (m.tool_calls?.length) out.tool_calls = m.tool_calls
    return out
  })
}

async function once(
  cfg: AiConfig,
  model: string,
  messages: ChatMessage[],
  tools: ToolDef[],
  outer: AbortSignal | undefined,
  toolChoice: "auto" | "none"
): Promise<Reply> {
  const base = cfg.modelUrls?.[model] ?? cfg.baseUrl
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  outer?.addEventListener("abort", onAbort)
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let res: Response
  try {
    res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
        ...(cfg.provider === "openrouter" ? { "X-Title": "CICS Membership" } : {}),
      },
      body: JSON.stringify({
        model,
        messages: clean(messages),
        ...(tools.length ? { tools, tool_choice: toolChoice } : {}),
      }),
      signal: controller.signal,
    })
  } catch {
    if (outer?.aborted) throw new AiError("Stopped.", -1)
    throw new AiError(friendly(0, "", cfg, model), 0)
  } finally {
    clearTimeout(timer)
    outer?.removeEventListener("abort", onAbort)
  }

  const raw = await res.text()
  if (!res.ok) {
    let detail = raw
    try {
      const body = JSON.parse(raw) as { error?: { message?: string } | string; message?: string }
      detail = (typeof body.error === "string" ? body.error : body.error?.message) ?? body.message ?? raw
    } catch {}
    // Groq answers 400 when a model writes a broken tool call; another try usually works.
    const status = res.status === 400 && /tool_use_failed|failed_generation/i.test(raw) ? 503 : res.status
    throw new AiError(friendly(status, detail, cfg, model), status)
  }

  let body: {
    choices?: {
      finish_reason?: string
      message?: { content?: string | { text?: string }[] | null; tool_calls?: ToolCall[] }
    }[]
  }
  try {
    body = JSON.parse(raw)
  } catch {
    throw new AiError("The model's answer wasn't readable. Try again.", 502)
  }
  const choice = body.choices?.[0]
  const msg = choice?.message
  if (!msg) throw new AiError("The model didn't answer. Try again.", 502)
  const content = Array.isArray(msg.content)
    ? msg.content.map((p) => p.text ?? "").join("")
    : (msg.content ?? "")
  const calls = (msg.tool_calls ?? [])
    .filter((c) => c?.function?.name)
    .map((c, i) => ({
      ...c,
      id: c.id || `call_${Date.now()}_${i}`,
      type: "function" as const,
      function: { name: c.function.name, arguments: c.function.arguments || "{}" },
    }))
  if (!content.trim() && !calls.length && choice?.finish_reason === "content_filter") {
    return { model, message: { role: "assistant", content: "I can't help with that one. Try rephrasing it." } }
  }
  return {
    model,
    message: { role: "assistant", content: content.trim() || null, ...(calls.length ? { tool_calls: calls } : {}) },
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * One chat completion. A busy or rate-limited model gets one more try, then
 * the saved fallbacks get one each, so a free tier's hiccups don't end the chat.
 */
export async function complete(
  cfg: AiConfig,
  messages: ChatMessage[],
  tools: ToolDef[] = [],
  signal?: AbortSignal,
  toolChoice: "auto" | "none" = "auto"
): Promise<Reply> {
  const models = [cfg.model, cfg.model, ...cfg.fallbacks]
  let last: AiError | null = null
  for (let i = 0; i < models.length; i++) {
    if (signal?.aborted) throw new AiError("Stopped.", -1)
    try {
      return await once(cfg, models[i], messages, tools, signal, toolChoice)
    } catch (e) {
      if (!(e instanceof AiError) || !RETRYABLE.includes(e.status)) throw e
      last = e
      // Don't retry a retired model; move straight to the fallbacks.
      if (i === 0 && e.status === 404) i++
      if (i + 1 < models.length) await sleep(i === 0 ? 1500 : 500)
    }
  }
  throw last ?? new AiError("The model didn't answer. Try again.", 502)
}
