import type { ReactNode } from "react"
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native"

import { colors, radius, space } from "@/theme"

/** Glass panel with neon corner brackets, like a heads-up display frame. */
export function HudPanel({
  children,
  accent = colors.cyan,
  style,
}: {
  children: ReactNode
  accent?: string
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[styles.panel, style]}>
      <View style={[styles.corner, styles.topLeft, { borderColor: accent }]} />
      <View style={[styles.corner, styles.bottomRight, { borderColor: accent }]} />
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.panel,
    borderColor: colors.line,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderRadius: radius.md,
    padding: space.lg + 2,
    gap: space.md,
  },
  corner: { position: "absolute", width: 18, height: 18 },
  topLeft: {
    top: -1,
    left: -1,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: radius.md,
  },
  bottomRight: {
    right: -1,
    bottom: -1,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderBottomRightRadius: radius.md,
  },
})
