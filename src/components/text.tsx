import { Text as RNText, type TextProps } from "react-native"

import { colors, fonts } from "@/theme"

/** Big wide display title. */
export function Title({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[
        { fontFamily: fonts.black, fontSize: 30, lineHeight: 34, color: colors.text, letterSpacing: -0.3 },
        style,
      ]}
    />
  )
}

export function Heading({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[{ fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.text }, style]}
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

/** HUD readout label: small, tracked, uppercase. */
export function Readout({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[
        {
          fontFamily: fonts.semibold,
          fontSize: 11,
          letterSpacing: 1.8,
          textTransform: "uppercase",
          color: colors.muted,
        },
        style,
      ]}
    />
  )
}

export function Mono({ style, ...props }: TextProps) {
  return (
    <RNText
      {...props}
      style={[{ fontFamily: fonts.mono, fontSize: 14, color: colors.text }, style]}
    />
  )
}
