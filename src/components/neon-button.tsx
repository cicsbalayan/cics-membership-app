import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native"

import { colors, fonts, glow, radius } from "@/theme"

type Variant = "primary" | "outline" | "ghost" | "danger"

export function NeonButton({
  label,
  onPress,
  variant = "primary",
  loading,
  disabled,
}: {
  label: string
  onPress?: () => void
  variant?: Variant
  loading?: boolean
  disabled?: boolean
}) {
  const inactive = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        variant === "primary" && [styles.primary, glow(colors.cobalt, 16)],
        variant === "outline" && styles.outline,
        variant === "danger" && styles.danger,
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
        inactive && { opacity: 0.55 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : colors.cyan} />
      ) : (
        <Text
          style={[
            styles.label,
            variant === "outline" && { color: colors.cyan },
            variant === "ghost" && { color: colors.muted },
            variant === "danger" && { color: colors.rose },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  primary: { backgroundColor: colors.cobalt },
  outline: {
    borderWidth: 1.5,
    borderColor: "rgba(92, 225, 255, 0.55)",
    backgroundColor: "rgba(92, 225, 255, 0.06)",
  },
  danger: {
    borderWidth: 1.5,
    borderColor: "rgba(255, 95, 122, 0.5)",
    backgroundColor: "rgba(255, 95, 122, 0.08)",
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: 15,
    letterSpacing: 0.4,
    color: "#fff",
  },
})
