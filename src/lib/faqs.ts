import { useCallback, useState } from "react"

import { ApiError, api } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"

export type Faq = { id: string; question: string; answer: string; category: string }

const CACHE = "faqs"

/** The council's published FAQs. Online first; the saved copy shows offline. */
export function useFaqs() {
  const userId = authClient.useSession().data?.user.id ?? ""
  const [faqs, setFaqs] = useState<Faq[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const { faqs: list } = await api<{ faqs: Faq[] }>("/api/v1/faqs")
      setFaqs(list)
      setError(null)
      setSavedAt(null)
      writeCache(CACHE, userId, list)
    } catch (e) {
      const saved = e instanceof ApiError && e.offline ? readCache<Faq[]>(CACHE, userId) : null
      if (saved) {
        setFaqs(saved.value)
        setSavedAt(saved.savedAt)
        setError(null)
      } else {
        setError(e instanceof Error ? e.message : "Couldn't load the FAQs.")
      }
    } finally {
      setLoading(false)
    }
  }, [userId])

  return { faqs, loading, error, savedAt, refresh }
}

/** Groups questions by category in the council's order; uncategorised ones go under "General". */
export function groupFaqs(faqs: Faq[]) {
  const groups = new Map<string, Faq[]>()
  for (const f of faqs) {
    const key = f.category.trim() || "General"
    groups.set(key, [...(groups.get(key) ?? []), f])
  }
  return [...groups.entries()].map(([title, items]) => ({ title, items }))
}
