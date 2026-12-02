import { useCallback, useEffect, useRef, useState } from "react"

import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"
import { runAgent, type Activity } from "@/lib/study/agent"
import type { Assignment } from "@/lib/study/classroom"
import { AiError } from "@/lib/study/llm"
import { useStudy } from "@/lib/study/store"

export type ChatItem =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; text: string; model?: string }
  | { id: string; role: "error"; text: string }

type PendingRequest =
  | { kind: "approve"; label: string; slug: string; args: Record<string, unknown> }
  | { kind: "connect"; toolkit: string; reason: string }

/** Something the helper is waiting on the student for. */
export type Pending = PendingRequest & { answer: (ok: boolean) => void }

const MAX_SAVED = 60
let counter = 0
const newId = () => `${Date.now()}-${counter++}`

/**
 * One conversation with the study helper, saved on the phone per chat key
 * (one per assignment, plus a general one). Only the text of past turns is
 * sent back to the model, which keeps free tiers' token budgets in reach.
 */
export function useStudyChat(chatKey: string, focus: Assignment | null) {
  const study = useStudy()
  const userId = authClient.useSession().data?.user.id ?? ""
  const cacheKey = `study-chat-${chatKey.replace(/[^A-Za-z0-9_-]/g, "_")}`
  const load = () => (userId ? (readCache<ChatItem[]>(cacheKey, userId)?.value ?? []) : [])
  const [items, setItems] = useState<ChatItem[]>(load)
  const [loadedFor, setLoadedFor] = useState(`${userId}|${cacheKey}`)
  const [activity, setActivity] = useState<Activity[]>([])
  const [pending, setPending] = useState<Pending | null>(null)
  const [busy, setBusy] = useState(false)
  const abort = useRef<AbortController | null>(null)

  // Another chat (or account) on the same screen: load its saved messages.
  if (loadedFor !== `${userId}|${cacheKey}`) {
    setLoadedFor(`${userId}|${cacheKey}`)
    setItems(load())
  }

  const save = useCallback(
    (next: ChatItem[]) => {
      if (userId) writeCache(cacheKey, userId, next.slice(-MAX_SAVED))
    },
    [cacheKey, userId]
  )

  // Stop the helper when the screen closes.
  useEffect(() => () => abort.current?.abort(), [])

  const send = useCallback(
    async (text: string) => {
      const question = text.trim()
      if (!question || busy || !study.ai) return
      const history = items
        .filter((i): i is Extract<ChatItem, { role: "user" | "assistant" }> => i.role === "user" || i.role === "assistant")
        .map((i) => ({ role: i.role, content: i.text }))
      const withQuestion: ChatItem[] = [...items, { id: newId(), role: "user", text: question }]
      setItems(withQuestion)
      setActivity([])
      setBusy(true)
      const controller = new AbortController()
      abort.current = controller

      const ask = (p: PendingRequest) =>
        new Promise<boolean>((resolve) => {
          const finish = (ok: boolean) => {
            setPending(null)
            resolve(ok)
          }
          controller.signal.addEventListener("abort", () => finish(false))
          setPending({ ...p, answer: finish })
        })

      let next: ChatItem[]
      try {
        const { text: reply, model } = await runAgent(
          {
            ai: study.ai,
            composio: study.composio,
            connections: study.connections,
            history,
            assignments: study.classroom?.assignments ?? [],
            focus,
            askBeforeChanges: study.prefs.askBeforeChanges,
            signal: controller.signal,
            hooks: {
              onActivity: (a) => setActivity((prev) => [...prev.slice(-5), a]),
              approve: (req) => ask({ kind: "approve", ...req }),
              connect: async (toolkit, reason) => {
                const ok = await ask({ kind: "connect", toolkit, reason })
                if (!ok) return false
                return study.connectApp(toolkit).catch(() => false)
              },
            },
          },
          question
        )
        next = [...withQuestion, { id: newId(), role: "assistant", text: reply, model }]
      } catch (e) {
        const stopped = e instanceof AiError && e.status === -1
        next = stopped
          ? withQuestion
          : [...withQuestion, { id: newId(), role: "error", text: e instanceof Error ? e.message : "Something went wrong." }]
      } finally {
        abort.current = null
        setBusy(false)
        setPending(null)
      }
      setItems(next)
      save(next)
    },
    [busy, focus, items, save, study]
  )

  const stop = useCallback(() => abort.current?.abort(), [])

  const clear = useCallback(() => {
    abort.current?.abort()
    setItems([])
    setActivity([])
    save([])
  }, [save])

  return { items, activity, pending, busy, send, stop, clear }
}
