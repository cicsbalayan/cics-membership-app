import { Directory, File, Paths } from "expo-file-system"

/**
 * Last good server responses, kept on the device. The app is online-first:
 * it always asks the server, and only falls back to these when the phone
 * can't reach it. Entries are tied to the account that saved them.
 */
let cacheDir: Directory | null = null

/** Created on first use, inside each caller's try, so a platform without a file system just skips caching. */
function dir() {
  return (cacheDir ??= new Directory(Paths.document, "cache"))
}

type Entry<T> = { userId: string; savedAt: string; value: T }

function file(key: string) {
  return new File(dir(), `${key}.json`)
}

export function readCache<T>(key: string, userId: string): Entry<T> | null {
  try {
    const f = file(key)
    if (!f.exists) return null
    const entry = JSON.parse(f.textSync()) as Entry<T>
    return entry.userId === userId ? entry : null
  } catch {
    return null
  }
}

export function writeCache<T>(key: string, userId: string, value: T) {
  try {
    if (!dir().exists) dir().create({ intermediates: true, idempotent: true })
    const entry: Entry<T> = { userId, savedAt: new Date().toISOString(), value }
    file(key).write(JSON.stringify(entry))
  } catch {
    // A missing cache only costs the offline fallback.
  }
}

/** Called on sign-out so the next account starts clean. */
export function clearCache() {
  try {
    if (dir().exists) dir().delete()
  } catch {
    // Nothing to clear.
  }
}
