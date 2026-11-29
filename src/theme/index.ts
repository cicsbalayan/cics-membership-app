/**
 * Clean campus look: a neutral paper canvas with white surfaces and ink
 * text, CICS navy for actions and the ID card, and brass gold for perks.
 * Depth is physical rather than glowing: surfaces sit on the canvas,
 * buttons are pressable keys, and the ID card is lifted like a real card.
 */
export const colors = {
  canvas: "#F2F2EF",
  surface: "#FFFFFF",
  /** Inputs and pressed rows. */
  sunken: "#F6F6F3",
  text: "#141933",
  muted: "#5C6070",
  faint: "#8E919B",
  line: "#E4E4E0",
  lineStrong: "#D2D3D6",

  navy: "#1D2D6E",
  navyHi: "#2C4192",
  navyLo: "#15215A",
  navyTint: "#ECEFF8",
  onNavy: "#FFFFFF",
  onNavyMuted: "rgba(255, 255, 255, 0.7)",

  gold: "#C99A2E",
  goldHi: "#EFD07A",
  goldLo: "#A27417",
  goldInk: "#7A5605",
  goldTint: "#FBF4E1",

  green: "#0E7A54",
  greenTint: "#E7F4EE",
  amber: "#975B00",
  amberTint: "#FFF4DC",
  red: "#B3263A",
  redTint: "#FCECEE",
} as const

export const fonts = {
  regular: "IBMPlexSans_400Regular",
  medium: "IBMPlexSans_500Medium",
  semibold: "IBMPlexSans_600SemiBold",
  bold: "IBMPlexSans_700Bold",
  mono: "IBMPlexMono_500Medium",
  monoBold: "IBMPlexMono_600SemiBold",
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
  lg: 16,
  xl: 20,
} as const

/**
 * Layered shadows (React Native `boxShadow`). Each level is a tight contact
 * shadow plus a soft ambient one, so things sit on the page instead of glowing.
 */
export const shadows = {
  /** Grouped surfaces resting on the canvas. */
  surface: "0px 1px 2px rgba(20, 25, 51, 0.06), 0px 1px 0px rgba(20, 25, 51, 0.03)",
  /** Tab bar, floating above the content. */
  bar: "0px -1px 0px rgba(20, 25, 51, 0.05), 0px -6px 20px rgba(20, 25, 51, 0.06)",
  /** Navy key: lit top edge, dark contact line, soft drop. */
  primary:
    "inset 0px 1px 0px rgba(255, 255, 255, 0.22), 0px 1px 2px rgba(13, 20, 58, 0.32), 0px 6px 14px -6px rgba(21, 33, 90, 0.6)",
  primaryPressed: "inset 0px 2px 4px rgba(0, 0, 0, 0.28), 0px 1px 1px rgba(13, 20, 58, 0.2)",
  /** White key. */
  secondary:
    "inset 0px 1px 0px #FFFFFF, 0px 1px 2px rgba(20, 25, 51, 0.12), 0px 3px 8px -3px rgba(20, 25, 51, 0.12)",
  secondaryPressed: "inset 0px 1px 3px rgba(20, 25, 51, 0.14)",
  /** Inputs are pressed into the page. */
  well: "inset 0px 1px 2px rgba(20, 25, 51, 0.07)",
  focus: "inset 0px 1px 2px rgba(20, 25, 51, 0.05), 0px 0px 0px 3px rgba(29, 45, 110, 0.14)",
  /** The ID card, lifted off the page. */
  idCard:
    "0px 1px 2px rgba(10, 15, 45, 0.25), 0px 10px 18px -6px rgba(10, 15, 45, 0.3), 0px 26px 40px -20px rgba(10, 15, 45, 0.5)",
} as const

export type StatusTone = "pending" | "approved" | "rejected"

export const statusColor: Record<StatusTone, { ink: string; tint: string }> = {
  pending: { ink: colors.amber, tint: colors.amberTint },
  approved: { ink: colors.green, tint: colors.greenTint },
  rejected: { ink: colors.red, tint: colors.redTint },
}
