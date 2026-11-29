import { LinearGradient } from "expo-linear-gradient"
import type { ReactNode } from "react"
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native"

import { colors, fonts, radius, shadows } from "@/theme"

type Variant = "primary" | "secondary" | "danger" | "quiet"

/**
 * Pressable keys. Primary is a navy key with a lit top edge; secondary and
 * danger are white keys. Pressing sinks the key by a pixel and swaps the drop
 * shadow for an inner one, so it reads as pushed in.
 */
export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  loading,
  disabled,
}: {
  label: string
  onPress?: () => void
  variant?: Variant
  icon?: ReactNode
  loading?: boolean
  disabled?: boolean
}) {
  const inactive = disabled || loading
  const primary = variant === "primary"
  const ink = primary ? colors.onNavy : variant === "danger" ? colors.red : colors.text

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        primary && [styles.primary, { boxShadow: pressed ? shadows.primaryPressed : shadows.primary }],
        (variant === "secondary" || variant === "danger") && [
          styles.secondary,
          { boxShadow: pressed ? shadows.secondaryPressed : shadows.secondary },
          pressed && { backgroundColor: colors.sunken },
        ],
        variant === "quiet" && pressed && { backgroundColor: "rgba(20, 25, 51, 0.05)" },
        pressed && variant !== "quiet" && { transform: [{ translateY: 1 }] },
        inactive && { opacity: 0.5 },
      ]}
    >
      {({ pressed }) => (
        <>
          {primary && (
            <LinearGradient
              colors={pressed ? [colors.navyLo, colors.navy] : [colors.navyHi, colors.navyLo]}
              style={[StyleSheet.absoluteFill, { borderRadius: radius.md - 1 }]}
            />
          )}
          {loading ? (
            <ActivityIndicator color={ink} />
          ) : (
            <View style={styles.content}>
              {icon}
              <Text style={[styles.label, { color: ink }]}>{label}</Text>
            </View>
          )}
        </>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  primary: { borderWidth: 1, borderColor: colors.navyLo, backgroundColor: colors.navy },
  secondary: { borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface },
  content: { flexDirection: "row", alignItems: "center", gap: 8 },
  label: { fontFamily: fonts.semibold, fontSize: 15.5, letterSpacing: 0.1 },
})
