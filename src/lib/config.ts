/**
 * The admin platform (cics-membership-admin) hosts the auth and membership
 * API. Set EXPO_PUBLIC_API_URL at build time; CI reads it from the
 * repository variable API_URL.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? "https://cics-membership-admin.vercel.app"
).replace(/\/$/, "")

/** Must match the scheme in app.json and APP_SCHEME on the server. */
export const APP_SCHEME = "cicsmember"

export const SCHOOL_EMAIL_DOMAIN = "g.batstate-u.edu.ph"
