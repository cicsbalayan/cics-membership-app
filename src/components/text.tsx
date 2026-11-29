import { Text as RNText, type TextProps } from "react-native"

import { colors, fonts } from "@/theme"

/** Screen title. */
export function Title({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[
        { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34, color: colors.text, letterSpacing: -0.5 },
        style,
      ]}
    />
  )
}

/** Section and card titles. */
export function Heading({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[
        { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, color: colors.text, letterSpacing: -0.1 },
        style,
      ]}
    />
  )
}

export function Body({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.muted }, style]}
    />
  )
}

/** Small label: field names, section names, metadata. */
export function Label({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[{ fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.muted }, style]}
    />
  )
}

/** Codes and numbers that are read character by character, like member numbers. */
export function Mono({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[{ fontFamily: fonts.mono, fontSize: 14, color: colors.text, letterSpacing: 0.2 }, style]}
    />
  )
}
