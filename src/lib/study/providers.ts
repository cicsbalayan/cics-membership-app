/**
 * AI providers the study helper can use. Every one is reached through the
 * OpenAI-compatible chat API, so one client covers them all: Gemini, Groq,
 * OpenCode Zen, OpenRouter, xAI Grok, OpenAI, Mistral, Cerebras, DeepSeek,
 * and any other compatible endpoint (Custom), such as a self-hosted router.
 */
export type ProviderId =
  | "gemini"
  | "groq"
  | "opencode"
  | "openrouter"
  | "xai"
  | "openai"
  | "mistral"
  | "cerebras"
  | "deepseek"
  | "custom"

export type Provider = {
  id: ProviderId
  name: string
  baseUrl: string
  /** Where the student makes a key. */
  keyPage: string
  blurb: string
  /** Recognises this provider's keys, when its keys have a prefix of their own. */
  pattern?: RegExp
  /** Model ids (or parts of them) to choose first, best first. */
  prefer: string[]
  /** Shown first on the setup screen. */
  featured?: boolean
}

export const PROVIDERS: Provider[] = [
  {
    id: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    keyPage: "https://aistudio.google.com/apikey",
    blurb: "Free key from Google AI Studio",
    pattern: /^AIza[0-9A-Za-z_-]{30,}$/,
    prefer: [],
    featured: true,
  },
  {
    id: "groq",
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    keyPage: "https://console.groq.com/keys",
    blurb: "Very fast, with a free tier",
    pattern: /^gsk_/,
    prefer: ["openai/gpt-oss-120b", "moonshotai/kimi-k2", "llama-3.3-70b-versatile", "qwen/qwen3-32b", "openai/gpt-oss-20b"],
    featured: true,
  },
  {
    id: "opencode",
    name: "OpenCode Zen",
    baseUrl: "https://opencode.ai/zen/v1",
    keyPage: "https://opencode.ai/auth",
    blurb: "Free models from the OpenCode team",
    prefer: ["big-pickle", "deepseek", "mimo", "glm", "kimi", "minimax"],
    featured: true,
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    keyPage: "https://openrouter.ai/keys",
    blurb: "Hundreds of models, many free",
    pattern: /^sk-or-/,
    // openrouter/free routes each request to a free model that can do the job.
    prefer: ["openrouter/free", "nvidia/nemotron-3-ultra", "google/gemma-4-31b", "nvidia/nemotron-3.5-super", "deepseek", "qwen3"],
    featured: true,
  },
  {
    id: "xai",
    name: "xAI Grok",
    baseUrl: "https://api.x.ai/v1",
    keyPage: "https://console.x.ai",
    blurb: "Grok models",
    pattern: /^xai-/,
    prefer: ["grok-4-fast", "grok-4", "grok-3-mini", "grok-3"],
  },
  {
    id: "openai",
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    keyPage: "https://platform.openai.com/api-keys",
    blurb: "GPT models (paid)",
    pattern: /^sk-(proj|svcacct|admin)-/,
    prefer: ["gpt-5-mini", "gpt-5", "gpt-4.1-mini", "gpt-4o-mini"],
  },
  {
    id: "mistral",
    name: "Mistral",
    baseUrl: "https://api.mistral.ai/v1",
    keyPage: "https://console.mistral.ai/api-keys",
    blurb: "Free experiment plan",
    prefer: ["mistral-medium-latest", "mistral-small-latest", "mistral-large-latest"],
  },
  {
    id: "cerebras",
    name: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    keyPage: "https://cloud.cerebras.ai",
    blurb: "Fast, with a free tier",
    pattern: /^csk-/,
    prefer: ["gpt-oss-120b", "qwen-3-235b", "llama-3.3-70b", "qwen-3-32b"],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    keyPage: "https://platform.deepseek.com/api_keys",
    blurb: "Low-cost reasoning models",
    prefer: ["deepseek-chat"],
  },
  {
    id: "custom",
    name: "Custom",
    baseUrl: "",
    keyPage: "",
    blurb: "Any OpenAI-compatible URL",
    prefer: [],
  },
]

export function provider(id: ProviderId) {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[PROVIDERS.length - 1]
}

/** A model a key can use, with what the provider says about it. */
export type ModelInfo = {
  id: string
  /** Costs nothing to call, when the provider says so. */
  free?: boolean
  /** False when the provider says it can't call tools. */
  tools?: boolean
  /** Some gateways serve a model from its own base URL. */
  baseUrl?: string
}

/** What the study helper saves for a working key. */
export type AiConfig = {
  provider: ProviderId
  apiKey: string
  baseUrl: string
  model: string
  /** Tried in order when the model is busy, rate-limited or retired. */
  fallbacks: string[]
  /** Per-model base URLs for gateways that need them. */
  modelUrls?: Record<string, string>
}

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

/** Removes the trailing slash and a pasted "/chat/completions". */
export function cleanBaseUrl(url: string) {
  return url
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/chat\/completions$/, "")
}

const NOT_CHAT =
  /(embed|tts|whisper|audio|transcri|speech|image|imagine|dall-e|moderation|guard|realtime|rerank|video|veo|imagen|lyria|aqa|live|computer-use|native-audio|robotics|learnlm|-ocr)/i

type RawModel = {
  id?: string
  name?: string
  supported_parameters?: string[]
  pricing?: { prompt?: string; completion?: string }
  capabilities?: { tools?: { supported?: boolean } }
  cost?: { text?: { input?: { price?: number } } }
  api?: Record<string, { base_url?: string } | undefined>
  recommended_api?: string
}

function toInfo(m: RawModel): ModelInfo | null {
  const id = (m.id ?? m.name ?? "").replace(/^models\//, "")
  if (!id || NOT_CHAT.test(id)) return null
  // OpenCode Zen lists models for several APIs; only chat-completions ones work here.
  if (m.api && !m.api["chat-completions"]) return null
  const info: ModelInfo = { id }
  if (m.supported_parameters) info.tools = m.supported_parameters.includes("tools")
  if (m.capabilities?.tools?.supported !== undefined) info.tools = m.capabilities.tools.supported
  if (m.pricing?.prompt !== undefined) info.free = Number(m.pricing.prompt) === 0 && Number(m.pricing.completion ?? 0) === 0
  if (m.cost?.text?.input?.price !== undefined) info.free = m.cost.text.input.price === 0
  const url = m.api?.["chat-completions"]?.base_url
  if (url) info.baseUrl = cleanBaseUrl(url)
  return info.tools === false ? null : info
}

async function getJson(url: string, apiKey: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20_000)
  try {
    const res = await fetch(url, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      signal: controller.signal,
    })
    const text = await res.text()
    if (!res.ok) {
      throw new ProviderError(
        res.status === 401 || res.status === 403 || res.status === 400
          ? "That key was rejected."
          : `The provider answered ${res.status}.`,
        res.status
      )
    }
    return JSON.parse(text) as { data?: RawModel[]; models?: RawModel[] }
  } catch (e) {
    if (e instanceof ProviderError) throw e
    throw new ProviderError("Couldn't reach the provider. Check the URL and your connection.", 0)
  } finally {
    clearTimeout(timer)
  }
}

/** One tiny request, for gateways whose model list doesn't check the key. */
async function ping(baseUrl: string, apiKey: string, model: string) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30_000)
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, messages: [{ role: "user", content: "Say ok" }], max_tokens: 5 }),
      signal: controller.signal,
    })
    if (res.status === 401 || res.status === 403) throw new ProviderError("That key was rejected.", res.status)
  } finally {
    clearTimeout(timer)
  }
}

/** The chat models a key can use. Throws ProviderError when the key is rejected. */
export async function listModels(id: ProviderId, apiKey: string, baseUrl?: string): Promise<ModelInfo[]> {
  const base = cleanBaseUrl(baseUrl || provider(id).baseUrl)
  if (!base) throw new ProviderError("Enter the provider's base URL.", 0)
  const body = await getJson(`${base}/models`, apiKey)
  const raw = body.data ?? body.models ?? []
  const models = raw.map(toInfo).filter((m): m is ModelInfo => !!m)
  if (id === "opencode") {
    const free = models.find((m) => m.free) ?? models[0]
    if (free) await ping(free.baseUrl ?? base, apiKey, free.id)
  }
  return models
}

const version = (id: string) => Number(/gemini-(\d+(?:\.\d+)?)/.exec(id)?.[1] ?? 0)

/** Gemini: the newest plain Flash, then the next Flash, then the newest Flash-Lite (it answers under load). */
function geminiOrder(ids: string[]) {
  const skip = ["tts", "image", "preview", "exp", "live", "audio", "embedding", "thinking", "omni", "nano"]
  const flash = ids
    .filter((m) => m.startsWith("gemini-") && m.includes("flash") && !skip.some((s) => m.includes(s)))
    .sort((a, b) => version(b) - version(a))
  const full = flash.filter((m) => !m.includes("lite"))
  const lite = flash.filter((m) => m.includes("lite"))
  const pro = ids.filter((m) => m.startsWith("gemini-") && m.includes("pro") && !skip.some((s) => m.includes(s)))
  return [...full.slice(0, 2), ...lite.slice(0, 1), ...pro.slice(0, 1)]
}

/**
 * Chooses a model automatically: the provider's preferred ones first, free
 * ones before paid, and two fallbacks for when it's busy or rate-limited.
 */
export function pickModels(id: ProviderId, models: ModelInfo[], current?: string) {
  const ids = models.map((m) => m.id)
  let order: string[]
  if (id === "gemini") {
    order = geminiOrder(ids)
  } else {
    const prefer = provider(id).prefer
    const preferred = prefer.flatMap((p) => ids.filter((m) => m === p || m.includes(p)))
    const free = new Set(models.filter((m) => m.free).map((m) => m.id))
    // Tiny models (a few billion parameters) fumble tool calls.
    const tiny = (m: string) => Number(/(\d+(?:\.\d+)?)b(?![a-z])/i.exec(m)?.[1] ?? 99) < 8
    order = free.size
      ? [
          ...preferred.filter((m) => free.has(m)),
          ...[...free].filter((m) => !tiny(m)),
          ...preferred,
          ...free,
        ]
      : preferred
  }
  order = [...new Set([...order, ...ids])]
  const first = current && ids.includes(current) ? current : order[0]
  if (!first) return null
  return { model: first, fallbacks: order.filter((m) => m !== first).slice(0, 2) }
}

/** Providers whose keys look like this one, most likely first. */
export function guessProviders(key: string): ProviderId[] {
  const k = key.trim()
  const exact = PROVIDERS.filter((p) => p.pattern?.test(k)).map((p) => p.id)
  if (exact.length) return exact
  if (k.startsWith("sk-")) return ["opencode", "deepseek", "openai"]
  return ["mistral", "opencode", "deepseek"]
}

/** Finds which provider a pasted key belongs to by asking each likely one. */
export async function detectProvider(key: string) {
  let rejected: unknown = null
  for (const id of guessProviders(key)) {
    try {
      const models = await listModels(id, key.trim())
      if (models.length) return { id, models }
    } catch (e) {
      rejected = e
    }
  }
  throw rejected instanceof ProviderError && rejected.status === 0
    ? rejected
    : new ProviderError("No provider accepted that key. Pick the provider below and try again.", 401)
}

/** Builds the saved config for a key that just passed the check. */
export function makeConfig(
  id: ProviderId,
  apiKey: string,
  models: ModelInfo[],
  opts: { baseUrl?: string; model?: string } = {}
): AiConfig | null {
  const pick = pickModels(id, models, opts.model)
  if (!pick) return null
  const modelUrls: Record<string, string> = {}
  for (const m of models) if (m.baseUrl) modelUrls[m.id] = m.baseUrl
  return {
    provider: id,
    apiKey: apiKey.trim(),
    baseUrl: cleanBaseUrl(opts.baseUrl || provider(id).baseUrl),
    model: pick.model,
    fallbacks: pick.fallbacks,
    modelUrls: Object.keys(modelUrls).length ? modelUrls : undefined,
  }
}

/** Shows enough of a key to recognise it. */
export function maskKey(key: string) {
  return key.length <= 10 ? "••••" : `${key.slice(0, 4)}…${key.slice(-4)}`
}
