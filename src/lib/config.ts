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

/**
 * CI stamps each build with its workflow run number and commit. Local and
 * development builds are build 0, which never offers updates.
 */
export const BUILD_NUMBER = Number(process.env.EXPO_PUBLIC_BUILD_NUMBER ?? 0) || 0
export const BUILD_SHA = process.env.EXPO_PUBLIC_BUILD_SHA?.slice(0, 7) ?? "dev"

/** CI publishes every build from main to this rolling GitHub release. */
const RELEASE_REPO = "cicsbalayan/cics-membership-app"
export const RELEASE_DOWNLOADS = `https://github.com/${RELEASE_REPO}/releases/download/app-latest`
export const RELEASE_PAGE = `https://github.com/${RELEASE_REPO}/releases/tag/app-latest`
