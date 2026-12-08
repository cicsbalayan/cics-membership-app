import * as Haptics from "expo-haptics"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { colors, fonts, radius } from "@/theme"

/** A row of radio chips, e.g. Top / Bottom / Dress. */
export function Choice<T extends string>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  disabled?: boolean
}) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: on, disabled }}
            disabled={disabled}
            onPress={() => {
              onChange(o.value)
              Haptics.selectionAsync().catch(() => undefined)
            }}
            style={({ pressed }) => [
              styles.chip,
              on && styles.chipOn,
              pressed && !on && { backgroundColor: colors.sunken },
              disabled && { opacity: 0.5 },
            ]}
          >
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={2}>
              {o.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  chip: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { borderColor: colors.navy, backgroundColor: colors.navyTint, borderWidth: 1.5 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.text, textAlign: "center" },
  labelOn: { fontFamily: fonts.semibold, color: colors.navy },
})
