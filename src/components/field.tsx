import { useState } from "react"
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native"

import { Body, Label } from "@/components/text"
import { colors, fonts, radius, shadows } from "@/theme"

export function Field({
  label,
  hint,
  error,
  mono,
  ...input
}: TextInputProps & {
  label: string
  hint?: string
  error?: string
  mono?: boolean
}) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.wrap}>
      <Label style={{ color: colors.text }}>{label}</Label>
      <TextInput
        placeholderTextColor={colors.faint}
        selectionColor={colors.navy}
        {...input}
        onFocus={(e) => {
          setFocused(true)
          input.onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          input.onBlur?.(e)
        }}
        style={[
          styles.input,
          mono && { fontFamily: fonts.mono, letterSpacing: 0.5 },
          focused && styles.focused,
          !!error && styles.invalid,
        ]}
      />
      {error ? (
        <Body style={styles.error}>{error}</Body>
      ) : hint ? (
        <Body style={styles.hint}>{hint}</Body>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  input: {
    height: 50,
    borderRadius: radius.md - 2,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    boxShadow: shadows.well,
    paddingHorizontal: 14,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
  },
  focused: { borderColor: colors.navy, boxShadow: shadows.focus },
  invalid: { borderColor: colors.red },
  hint: { fontSize: 13, lineHeight: 18 },
  error: { fontSize: 13, lineHeight: 18, color: colors.red },
})
