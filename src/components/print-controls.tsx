import * as Haptics from "expo-haptics"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { Label } from "@/components/text"
import type { PrintRate } from "@/lib/print-pricing"
import { peso } from "@/lib/services"
import { colors, fonts, radius, shadows } from "@/theme"

const tabular = { fontVariant: ["tabular-nums" as const] }

/** One card per price list row, e.g. Black & white ₱3 / page. */
export function OptionPicker({
  rates,
  unit,
  member,
  value,
  onChange,
}: {
  rates: PrintRate[]
  unit: string
  member: boolean
  value: number
  onChange: (index: number) => void
}) {
  return (
    <View style={styles.options} accessibilityRole="radiogroup">
      {rates.map((r, i) => {
        const on = i === value
        const each = member ? r.price - Math.min(r.discount, r.price) : r.price
        return (
          <Pressable
            key={r.label}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => {
              onChange(i)
              Haptics.selectionAsync().catch(() => undefined)
            }}
            style={[styles.option, on && styles.optionOn]}
          >
            <Text style={[styles.optionLabel, on && { color: colors.navy }]} numberOfLines={2}>
              {r.label}
            </Text>
            <Text style={[styles.optionPrice, tabular]}>
              {peso(each)}
              <Text style={styles.unit}> / {unit}</Text>
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** − 1 + */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  const step = (by: number) => {
    const next = Math.max(min, Math.min(max, value + by))
    if (next !== value) {
      onChange(next)
      Haptics.selectionAsync().catch(() => undefined)
    }
  }
  return (
    <View style={styles.stepperWrap}>
      <Label style={{ color: colors.text }}>{label}</Label>
      <View style={styles.stepper}>
        <Key label="−" disabled={value <= min} onPress={() => step(-1)} hint={`Fewer ${label.toLowerCase()}`} />
        <Text style={[styles.count, tabular]} accessibilityLiveRegion="polite">
          {value}
        </Text>
        <Key label="+" disabled={value >= max} onPress={() => step(1)} hint={`More ${label.toLowerCase()}`} />
      </View>
    </View>
  )
}

function Key({ label, disabled, onPress, hint }: { label: string; disabled: boolean; onPress: () => void; hint: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.key, pressed && { backgroundColor: colors.sunken }, disabled && { opacity: 0.4 }]}
    >
      <Text style={styles.keyLabel}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: {
    flexGrow: 1,
    flexBasis: "45%",
    gap: 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  optionOn: { borderColor: colors.navy, backgroundColor: colors.navyTint, boxShadow: shadows.focus },
  optionLabel: { fontFamily: fonts.semibold, fontSize: 14.5, color: colors.text },
  optionPrice: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  unit: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.faint },
  stepperWrap: { gap: 6 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  key: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  keyLabel: { fontFamily: fonts.semibold, fontSize: 20, color: colors.navy, includeFontPadding: false },
  count: { minWidth: 40, textAlign: "center", fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
})
