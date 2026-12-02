import * as WebBrowser from "expo-web-browser"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { authClient } from "@/lib/auth-client"
import { readCache, writeCache } from "@/lib/cache"
import { syncClassroom, type ClassroomData } from "@/lib/study/classroom"
import {
  checkLogin,
  connectLink,
  connections as fetchConnections,
  disconnect,
  startLogin,
  type ComposioAuth,
  type Connections,
} from "@/lib/study/composio"
import type { AiConfig } from "@/lib/study/providers"
import {
  loadStudySettings,
  saveAi,
  saveComposio,
  savePrefs,
  type StudyPrefs,
} from "@/lib/study/settings"

export const CLASSROOM = "google_classroom"
const CACHE_KEY = "study-classroom"

/** What's being waited on in the browser: Composio sign-in or an app's sign-in. */
export type Waiting = { kind: "composio" } | { kind: "app"; toolkit: string }

type StudyState = {
  ready: boolean
  ai: AiConfig | null
  composio: ComposioAuth | null
  prefs: StudyPrefs
  connections: Connections
  connectionsError: string | null
  classroom: ClassroomData | null
  syncing: string | null
  syncError: string | null
  waiting: Waiting | null
  setAi: (ai: AiConfig | null) => Promise<void>
  setComposio: (auth: ComposioAuth | null) => Promise<void>
  setPrefs: (prefs: StudyPrefs) => Promise<void>
  signInComposio: () => Promise<boolean>
  connectApp: (toolkit: string) => Promise<boolean>
  disconnectApp: (toolkit: string) => Promise<void>
  cancelWaiting: () => void
  refreshConnections: () => Promise<Connections>
  sync: () => Promise<void>
}

const StudyContext = createContext<StudyState | null>(null)

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function StudyProvider({ children }: { children: ReactNode }) {
  const userId = authClient.useSession().data?.user.id ?? ""
  const [ready, setReady] = useState(false)
  const [ai, setAiState] = useState<AiConfig | null>(null)
  const [composio, setComposioState] = useState<ComposioAuth | null>(null)
  const [prefs, setPrefsState] = useState<StudyPrefs>({ askBeforeChanges: true })
  const [connections, setConnections] = useState<Connections>({})
  const [connectionsError, setConnectionsError] = useState<string | null>(null)
  const [classroom, setClassroom] = useState<ClassroomData | null>(null)
  const [syncing, setSyncing] = useState<string | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [waiting, setWaiting] = useState<Waiting | null>(null)
  const waitToken = useRef(0)

  useEffect(() => {
    if (!userId) return
    let live = true
    loadStudySettings(userId).then((s) => {
      if (!live) return
      setAiState(s.ai)
      setComposioState(s.composio)
      setPrefsState(s.prefs)
      setClassroom(readCache<ClassroomData>(CACHE_KEY, userId)?.value ?? null)
      setReady(true)
    })
    return () => {
      live = false
    }
  }, [userId])

  const refreshConnections = useCallback(async () => {
    if (!composio) {
      setConnections({})
      return {}
    }
    try {
      const next = await fetchConnections(composio)
      setConnections(next)
      setConnectionsError(null)
      return next
    } catch (e) {
      setConnectionsError(e instanceof Error ? e.message : "Couldn't load your apps.")
      return {}
    }
  }, [composio])

  // Load the student's app connections once their Composio sign-in is known.
  useEffect(() => {
    if (!ready || !composio) return
    let live = true
    fetchConnections(composio)
      .then((next) => {
        if (!live) return
        setConnections(next)
        setConnectionsError(null)
      })
      .catch((e: unknown) => {
        if (live) setConnectionsError(e instanceof Error ? e.message : "Couldn't load your apps.")
      })
    return () => {
      live = false
    }
  }, [ready, composio])

  const setAi = useCallback(
    async (next: AiConfig | null) => {
      await saveAi(userId, next)
      setAiState(next)
    },
    [userId]
  )

  const setComposio = useCallback(
    async (next: ComposioAuth | null) => {
      await saveComposio(userId, next)
      setComposioState(next)
      if (!next) setConnections({})
    },
    [userId]
  )

  const setPrefs = useCallback(
    async (next: StudyPrefs) => {
      setPrefsState(next)
      await savePrefs(userId, next)
    },
    [userId]
  )

  const cancelWaiting = useCallback(() => {
    waitToken.current++
    setWaiting(null)
  }, [])

  /** Polls `check` until it's done, the deadline passes or the wait is cancelled. */
  const waitFor = useCallback(
    async <T,>(what: Waiting, url: string, until: number, check: () => Promise<T | null>) => {
      const token = ++waitToken.current
      setWaiting(what)
      WebBrowser.openBrowserAsync(url).catch(() => undefined)
      try {
        while (Date.now() < until && waitToken.current === token) {
          await sleep(2500)
          if (waitToken.current !== token) break
          const found = await check().catch(() => null)
          if (found) {
            WebBrowser.dismissBrowser().catch(() => undefined)
            return found
          }
        }
        return null
      } finally {
        if (waitToken.current === token) setWaiting(null)
      }
    },
    []
  )

  const signInComposio = useCallback(async () => {
    const login = await startLogin()
    const auth = await waitFor({ kind: "composio" }, login.url, login.expiresAt, () => checkLogin(login.id))
    if (!auth) return false
    await setComposio(auth)
    return true
  }, [setComposio, waitFor])

  const connectApp = useCallback(
    async (toolkit: string) => {
      if (!composio) throw new Error("Sign in to Composio first.")
      const url = await connectLink(composio, toolkit)
      const found = await waitFor({ kind: "app", toolkit }, url, Date.now() + 5 * 60_000, async () => {
        const next = await fetchConnections(composio)
        if (!next[toolkit]) return null
        setConnections(next)
        return next
      })
      return !!found
    },
    [composio, waitFor]
  )

  const disconnectApp = useCallback(
    async (toolkit: string) => {
      const conn = connections[toolkit]
      if (!composio || !conn) return
      await disconnect(composio, conn.id)
      await refreshConnections()
    },
    [composio, connections, refreshConnections]
  )

  const sync = useCallback(async () => {
    if (!composio || syncing) return
    setSyncing("Starting")
    setSyncError(null)
    try {
      const data = await syncClassroom(composio, setSyncing)
      setClassroom(data)
      writeCache(CACHE_KEY, userId, data)
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : "Couldn't read Google Classroom.")
    } finally {
      setSyncing(null)
    }
  }, [composio, syncing, userId])

  const value = useMemo(
    () => ({
      ready,
      ai,
      composio,
      prefs,
      connections,
      connectionsError,
      classroom,
      syncing,
      syncError,
      waiting,
      setAi,
      setComposio,
      setPrefs,
      signInComposio,
      connectApp,
      disconnectApp,
      cancelWaiting,
      refreshConnections,
      sync,
    }),
    [
      ready,
      ai,
      composio,
      prefs,
      connections,
      connectionsError,
      classroom,
      syncing,
      syncError,
      waiting,
      setAi,
      setComposio,
      setPrefs,
      signInComposio,
      connectApp,
      disconnectApp,
      cancelWaiting,
      refreshConnections,
      sync,
    ]
  )
  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>
}

export function useStudy() {
  const ctx = useContext(StudyContext)
  if (!ctx) throw new Error("useStudy must be used inside StudyProvider")
  return ctx
}
