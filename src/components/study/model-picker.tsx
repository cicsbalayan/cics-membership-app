import { useState } from "react"
import { Pressable, StyleSheet, TextInput, View } from "react-native"

import { CheckIcon } from "@/components/icons"
import { Tag } from "@/components/list"
import { Body, Label } from "@/components/text"
import type { ModelInfo } from "@/lib/study/providers"
import { colors, fonts, radius, shadows } from "@/theme"

const SHOWN = 40

/** The models a key can use. Free ones are tagged; long lists get a filter. */
export function ModelPicker({
  models,
  current,
  onPick,
}: {
  models: ModelInfo[]
  current: string
  onPick: (id: string) => void
}) {
  const [filter, setFilter] = useState("")
  const q = filter.trim().toLowerCase()
  const matches = models
    .filter((m) => !q || m.id.toLowerCase().includes(q))
    .sort((a, b) => Number(b.id === current) - Number(a.id === current) || Number(!!b.free) - Number(!!a.free))
  return (
    <View style={{ gap: 8 }}>
      {models.length > 12 && (
        <TextInput
          value={filter}
          onChangeText={setFilter}
          placeholder={`Filter ${models.length} models`}
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.filter}
        />
      )}
      <View style={styles.list}>
        {matches.slice(0, SHOWN).map((m, i) => {
          const on = m.id === current
          return (
            <Pressable
              key={m.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => onPick(m.id)}
              style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && { backgroundColor: colors.sunken }]}
            >
              <Body style={[styles.id, on && { color: colors.navy, fontFamily: fonts.semibold }]} numberOfLines={1}>
                {m.id}
              </Body>
              {m.free && <Tag label="Free" tone="green" />}
              {on && <CheckIcon size={16} color={colors.navy} />}
            </Pressable>
          )
        })}
      </View>
      {matches.length > SHOWN && <Label>{matches.length - SHOWN} more. Type to filter.</Label>}
      {matches.length === 0 && <Label>No model matches that.</Label>}
    </View>
  )
}

const styles = StyleSheet.create({
  filter: {
    height: 44,
    borderRadius: radius.md - 2,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    boxShadow: shadows.well,
    paddingHorizontal: 12,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  list: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, minHeight: 44 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  id: { flex: 1, fontSize: 14, color: colors.text, fontFamily: fonts.mono },
})
