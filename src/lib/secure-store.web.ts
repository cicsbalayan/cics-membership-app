/**
 * Web has no keychain. The app only runs on the web for design previews, so
 * keep the session in memory there instead of failing on every API call.
 */
const memory = new Map<string, string>()

export function getItem(key: string) {
  return memory.get(key) ?? null
}

export function setItem(key: string, value: string) {
  memory.set(key, value)
}

export async function getItemAsync(key: string) {
  return getItem(key)
}

export async function setItemAsync(key: string, value: string) {
  setItem(key, value)
}

export async function deleteItemAsync(key: string) {
  memory.delete(key)
}
