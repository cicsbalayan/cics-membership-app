import { addNetworkStateListener, useNetworkState } from "expo-network"
import { useEffect, useRef } from "react"

/** True only when the phone reports no internet; unknown counts as online. */
export function useOffline() {
  const state = useNetworkState()
  return state.isConnected === false || state.isInternetReachable === false
}

/** Runs `callback` each time the phone gets its internet connection back. */
export function useOnReconnect(callback: () => void) {
  const latest = useRef(callback)
  useEffect(() => {
    latest.current = callback
  })
  useEffect(() => {
    let online: boolean | null = null
    const sub = addNetworkStateListener((state) => {
      const now = state.isConnected !== false && state.isInternetReachable !== false
      if (online === false && now) latest.current()
      online = now
    })
    return () => sub.remove()
  }, [])
}
