/**
 * Digital theme, shared with the admin console and the CICS website:
 * a deep navy room lit by neon cyan, cobalt and violet.
 */
export const colors = {
  room: "#060a18",
  roomRaised: "#0b1130",
  panel: "rgba(12, 18, 46, 0.86)",
  card: "#0c1230",
  text: "#e6eaff",
  muted: "#959dc4",
  faint: "#5d6694",
  line: "rgba(140, 160, 255, 0.16)",
  lineStrong: "rgba(140, 160, 255, 0.3)",
  cobalt: "#3a5bff",
  cyan: "#5ce1ff",
  violet: "#8b5cf6",
  mint: "#3ef0a6",
  rose: "#ff5f7a",
  amber: "#ffcc66",
  ink: "#031018",
} as const

export const fonts = {
  regular: "Saira_400Regular",
  medium: "Saira_500Medium",
  semibold: "Saira_600SemiBold",
  bold: "Saira_700Bold",
  black: "Saira_800ExtraBold",
  mono: "GeistMono_500Medium",
  monoBold: "GeistMono_600SemiBold",
} as const

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
} as const

/** Glow behind neon elements. iOS renders the shadow; Android uses elevation. */
export function glow(color: string, size = 18) {
  return {
    shadowColor: color,
    shadowOpacity: 0.65,
    shadowRadius: size,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  } as const
}

export type StatusTone = "pending" | "approved" | "rejected"

export const statusColor: Record<StatusTone, string> = {
  pending: colors.amber,
  approved: colors.mint,
  rejected: colors.rose,
}
