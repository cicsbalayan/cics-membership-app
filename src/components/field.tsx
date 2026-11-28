import { useState } from "react"
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native"

import { Body, Readout } from "@/components/text"
import { colors, fonts, radius } from "@/theme"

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
      <Readout style={focused && { color: colors.cyan }}>{label}</Readout>
      <TextInput
        placeholderTextColor={colors.faint}
        selectionColor={colors.cyan}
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
  wrap: { gap: 7 },
  input: {
    height: 50,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "rgba(6, 10, 24, 0.7)",
    paddingHorizontal: 14,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 16,
  },
  focused: {
    borderColor: colors.cyan,
    backgroundColor: "rgba(92, 225, 255, 0.05)",
  },
  invalid: { borderColor: colors.rose },
  hint: { fontSize: 13, lineHeight: 18 },
  error: { fontSize: 13, lineHeight: 18, color: colors.rose },
})
