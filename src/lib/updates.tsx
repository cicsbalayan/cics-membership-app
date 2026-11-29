import Constants from "expo-constants"
import { Directory, File, Paths } from "expo-file-system"
import * as IntentLauncher from "expo-intent-launcher"
import * as Linking from "expo-linking"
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
import { AppState, Platform } from "react-native"

import { fetchWithTimeout } from "@/lib/api"
import { BUILD_NUMBER, RELEASE_DOWNLOADS, RELEASE_PAGE } from "@/lib/config"

/**
 * Self-updates for builds installed outside an app store.
 *
 * CI publishes latest-android.json / latest-ios.json next to each build on
 * the app-latest release. The app compares that build number with its own.
 * On Android it downloads the new APK and hands it to the system installer
 * (Android always asks the user to confirm). iPhones can't install an IPA
 * themselves, so they open the download page instead.
 */
export type Release = {
  build: number
  version: string
  sha: string
  url: string
  size: number
  publishedAt: string
}

export const APP_VERSION = Constants.expoConfig?.version ?? "1.0.0"

/** Updates only apply to CI builds; local and dev builds are build 0. */
export const UPDATES_ENABLED = BUILD_NUMBER > 0 && Platform.OS !== "web"

export async function fetchLatestRelease(): Promise<Release | null> {
  const res = await fetchWithTimeout(
    `${RELEASE_DOWNLOADS}/latest-${Platform.OS}.json?t=${Date.now()}`,
    { headers: { "Cache-Control": "no-cache" } }
  )
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Update check failed (${res.status}).`)
  const r = (await res.json()) as Partial<Release>
  if (typeof r.build !== "number" || typeof r.url !== "string") return null
  return {
    build: r.build,
    version: r.version ?? "",
    sha: r.sha ?? "",
    url: r.url,
    size: typeof r.size === "number" ? r.size : 0,
    publishedAt: r.publishedAt ?? "",
  }
}

export function isNewer(release: Release | null): release is Release {
  return !!release && UPDATES_ENABLED && release.build > BUILD_NUMBER
}

let downloadsDir: Directory | null = null

/** Created on first use: building it when the module loads throws on web. */
function downloads() {
  return (downloadsDir ??= new Directory(Paths.cache, "updates"))
}

function apkFor(build: number) {
  return new File(downloads(), `cics-membership-${build}.apk`)
}

/** Downloads the APK (or reuses a finished download) and checks its size. */
async function downloadApk(release: Release, onProgress: (fraction: number) => void) {
  if (!downloads().exists) downloads().create({ intermediates: true, idempotent: true })
  const target = apkFor(release.build)
  if (target.exists && release.size > 0 && target.size === release.size) return target
  if (target.exists) target.delete()

  const apk = await File.downloadFileAsync(release.url, target, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      const total = totalBytes > 0 ? totalBytes : release.size
      if (total > 0) onProgress(Math.min(1, bytesWritten / total))
    },
  })
  if (release.size > 0 && apk.size !== release.size) {
    apk.delete()
    throw new Error("The download didn't finish. Check your connection and try again.")
  }
  return apk
}

/** Opens Android's package installer on the downloaded APK. */
async function openInstaller(apk: File) {
  await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
    data: apk.contentUri,
    type: "application/vnd.android.package-archive",
    flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
  })
}

/** Deletes APKs for this build or older; they were installed already. */
function cleanUpDownloads() {
  try {
    if (!downloads().exists) return
    for (const entry of downloads().list()) {
      const build = Number(/-(\d+)\.apk$/.exec(entry.name)?.[1])
      if (entry instanceof File && build <= BUILD_NUMBER) entry.delete()
    }
  } catch {
    // Only costs a little cache space.
  }
}

export function formatSize(bytes: number) {
  return bytes > 0 ? `${(bytes / 1024 / 1024).toFixed(0)} MB` : ""
}

type Status = "idle" | "checking" | "current" | "available" | "downloading" | "installing" | "error"

type UpdateState = {
  status: Status
  release: Release | null
  /** 0..1 while downloading. */
  progress: number
  error: string | null
  check: (force?: boolean) => Promise<void>
  install: () => Promise<void>
}

const UpdateContext = createContext<UpdateState | null>(null)

const RECHECK_MS = 30 * 60 * 1000

export function UpdateProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("idle")
  const [release, setRelease] = useState<Release | null>(null)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const lastCheck = useRef(0)
  const busy = useRef(false)

  const check = useCallback(async (force = false) => {
    if (!UPDATES_ENABLED || busy.current) return
    if (!force && Date.now() - lastCheck.current < RECHECK_MS) return
    lastCheck.current = Date.now()
    setStatus("checking")
    setError(null)
    try {
      const latest = await fetchLatestRelease()
      if (isNewer(latest)) {
        setRelease(latest)
        setStatus("available")
      } else {
        setRelease(null)
        setStatus("current")
      }
    } catch (e) {
      setStatus("error")
      setError(e instanceof Error ? e.message : "Couldn't check for updates.")
    }
  }, [])

  const install = useCallback(async () => {
    if (!release || busy.current) return
    if (Platform.OS !== "android") {
      await Linking.openURL(RELEASE_PAGE)
      return
    }
    busy.current = true
    setError(null)
    setProgress(0)
    setStatus("downloading")
    try {
      const apk = await downloadApk(release, setProgress)
      setStatus("installing")
      await openInstaller(apk)
      // Back here means the installer was closed without updating.
      setStatus("available")
    } catch (e) {
      setStatus("error")
      setError(e instanceof Error ? e.message : "Couldn't download the update.")
    } finally {
      busy.current = false
    }
  }, [release])

  // Check shortly after launch (after the screen's own data loads) and
  // whenever the app comes back to the foreground.
  useEffect(() => {
    cleanUpDownloads()
    const first = setTimeout(check, 3000)
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check()
    })
    return () => {
      clearTimeout(first)
      sub.remove()
    }
  }, [check])

  const value = useMemo(
    () => ({ status, release, progress, error, check, install }),
    [status, release, progress, error, check, install]
  )
  return <UpdateContext.Provider value={value}>{children}</UpdateContext.Provider>
}

export function useAppUpdate() {
  const ctx = useContext(UpdateContext)
  if (!ctx) throw new Error("useAppUpdate must be used inside UpdateProvider")
  return ctx
}
