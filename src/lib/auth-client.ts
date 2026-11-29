import { expoClient } from "@better-auth/expo/client"
import { createAuthClient } from "better-auth/react"
import * as SecureStore from "@/lib/secure-store"

import { API_URL, APP_SCHEME } from "@/lib/config"

/** Session cookies live in the device keychain / keystore via SecureStore. */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({
      scheme: APP_SCHEME,
      storagePrefix: APP_SCHEME,
      storage: SecureStore,
    }),
  ],
})
