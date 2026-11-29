import * as Haptics from "expo-haptics"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native"

import { Button } from "@/components/button"
import { IdIcon } from "@/components/icons"
import { Panel } from "@/components/panel"
import { Body, Heading, Label } from "@/components/text"
import { peso, type ServicePricing } from "@/lib/services"
import { colors, fonts, radius, shadows } from "@/theme"

const MAX_COUNT = 9999
const tabular = { fontVariant: ["tabular-nums" as const] }

/**
 * Prices with the discount applied and a calculator for a whole job.
 * `locked`: a non-member looking at a members-only service, who sees what
 * the member price would save them.
 */
export function PriceList({
  pricing,
  locked,
  membersOnly,
}: {
  pricing: ServicePricing
  locked: boolean
  membersOnly: boolean
}) {
  const [pick, setPick] = useState(0)
  const [count, setCount] = useState(10)
  const rate = pricing.rates[Math.min(pick, pricing.rates.length - 1)]
  const each = rate.price - rate.discount
  const regular = rate.price * count
  const deal = each * count
  const saved = regular - deal
  const anyDiscount = pricing.rates.some((r) => r.discount > 0)

  function change(next: number) {
    setCount(Math.max(0, Math.min(MAX_COUNT, next)))
    Haptics.selectionAsync().catch(() => undefined)
  }

  return (
    <Panel>
      <Heading>{locked ? "Member prices" : membersOnly ? "Your member price" : "Prices"}</Heading>

      <View>
        {pricing.rates.map((r, i) => (
          <View key={i} style={[styles.rate, i > 0 && styles.rateLine]}>
            <Body style={{ flex: 1, color: colors.text }}>{r.label}</Body>
            {r.discount > 0 && <Text style={[styles.was, tabular]}>{peso(r.price)}</Text>}
            <Text style={[styles.now, tabular]}>
              {peso(r.price - r.discount)}
              <Text style={styles.unit}> / {pricing.unit}</Text>
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.calc}>
        <Label>Estimate a job</Label>
        {pricing.rates.length > 1 && (
          <View style={styles.segments} accessibilityRole="radiogroup">
            {pricing.rates.map((r, i) => {
              const on = i === pick
              return (
                <Pressable
                  key={i}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    setPick(i)
                    Haptics.selectionAsync().catch(() => undefined)
                  }}
                  style={[styles.segment, on && styles.segmentOn]}
                >
                  <Text style={[styles.segmentText, on && { color: colors.text }]} numberOfLines={1}>
                    {r.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        )}

        <View style={styles.stepper}>
          <Step label="−" hint="Fewer" disabled={count === 0} onPress={() => change(count - 1)} />
          <TextInput
            value={String(count)}
            onChangeText={(t) => setCount(Math.min(MAX_COUNT, Number(t.replace(/\D/g, "")) || 0))}
            keyboardType="number-pad"
            maxLength={4}
            selectTextOnFocus
            selectionColor={colors.navy}
            accessibilityLabel={`How many, priced per ${pricing.unit}`}
            style={[styles.count, tabular]}
          />
          <Step label="+" hint="More" disabled={count === MAX_COUNT} onPress={() => change(count + 1)} />
          <Body style={{ flex: 1, fontSize: 14 }} numberOfLines={1}>
            × {peso(locked ? rate.price : each)} each
          </Body>
        </View>

        <View style={styles.total}>
          <Label>{locked ? "You'd pay" : "You pay"}</Label>
          <Text style={[styles.totalValue, tabular]}>{peso(locked ? regular : deal)}</Text>
          {saved > 0 && (
            <Body style={{ fontSize: 14, color: locked ? colors.muted : colors.green }}>
              {locked
                ? `Members pay ${peso(deal)} and save ${peso(saved)}.`
                : `You save ${peso(saved)} off the regular ${peso(regular)}.`}
            </Body>
          )}
        </View>
      </View>

      {!locked && membersOnly && anyDiscount && (
        <>
          <Body style={{ fontSize: 14 }}>Show your digital ID at the counter to get the member price.</Body>
          <Button
            label="Show my ID"
            variant="secondary"
            icon={<IdIcon size={18} color={colors.navy} />}
            onPress={() => router.navigate("/card")}
          />
        </>
      )}
    </Panel>
  )
}

function Step({
  label,
  hint,
  disabled,
  onPress,
}: {
  label: string
  hint: string
  disabled: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.step,
        { boxShadow: pressed ? shadows.secondaryPressed : shadows.secondary },
        pressed && { backgroundColor: colors.sunken, transform: [{ translateY: 1 }] },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  rate: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  rateLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  was: { fontFamily: fonts.regular, fontSize: 14, color: colors.faint, textDecorationLine: "line-through" },
  now: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  unit: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  calc: {
    gap: 12,
    marginTop: 4,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.sunken,
    borderWidth: 1,
    borderColor: colors.line,
  },
  segments: {
    flexDirection: "row",
    padding: 3,
    gap: 3,
    borderRadius: 10,
    backgroundColor: "#E9E9E5",
    boxShadow: shadows.well,
  },
  segment: { flex: 1, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  segmentOn: { backgroundColor: colors.surface, boxShadow: shadows.secondary },
  segmentText: { fontFamily: fonts.medium, fontSize: 13.5, color: colors.muted },
  stepper: { flexDirection: "row", alignItems: "center", gap: 8 },
  step: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 24, color: colors.text },
  count: {
    width: 72,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    boxShadow: shadows.well,
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 17,
    textAlign: "center",
    paddingHorizontal: 8,
  },
  total: { gap: 2, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong, paddingTop: 10 },
  totalValue: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, color: colors.text, letterSpacing: -0.5 },
})
