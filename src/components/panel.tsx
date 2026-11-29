import type { ReactNode } from "react"
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"

import { colors, radius, shadows, space } from "@/theme"

export type PanelTone = "plain" | "brand" | "gold" | "success" | "warning" | "danger"

const tones: Record<Exclude<PanelTone, "plain">, ViewStyle> = {
  brand: { backgroundColor: colors.navyTint, borderColor: "#D9DEF0" },
  gold: { backgroundColor: colors.goldTint, borderColor: "#EEDDB0" },
  success: { backgroundColor: colors.greenTint, borderColor: "#C7E5D8" },
  warning: { backgroundColor: colors.amberTint, borderColor: "#F1DCA8" },
  danger: { backgroundColor: colors.redTint, borderColor: "#F2C8CF" },
}

/**
 * A surface on the page. Plain panels are white and rest on the canvas;
 * toned ones are flat tinted notices (warnings, errors, members-only).
 */
export function Panel({
  children,
  tone = "plain",
  style,
}: {
  children: ReactNode
  tone?: PanelTone
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[styles.panel, tone === "plain" ? styles.plain : tones[tone], style]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.lg + 2,
    gap: space.md,
  },
  plain: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    boxShadow: shadows.surface,
  },
})
