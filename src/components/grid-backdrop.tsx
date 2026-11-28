import { StyleSheet, useWindowDimensions } from "react-native"
import Svg, { Defs, Line, Pattern, RadialGradient, Rect, Stop } from "react-native-svg"

import { colors } from "@/theme"

/** Grid floor with cobalt and violet blooms, behind every screen. */
export function GridBackdrop() {
  const { width, height } = useWindowDimensions()
  return (
    <Svg
      pointerEvents="none"
      width={width}
      height={height}
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        <Pattern id="grid" width={32} height={32} patternUnits="userSpaceOnUse">
          <Line x1={0} y1={0} x2={32} y2={0} stroke="rgba(140,160,255,0.07)" strokeWidth={1} />
          <Line x1={0} y1={0} x2={0} y2={32} stroke="rgba(140,160,255,0.07)" strokeWidth={1} />
        </Pattern>
        <RadialGradient id="bloomTop" cx="85%" cy="0%" rx="80%" ry="45%">
          <Stop offset="0" stopColor={colors.cobalt} stopOpacity={0.38} />
          <Stop offset="1" stopColor={colors.cobalt} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="bloomBottom" cx="0%" cy="100%" rx="75%" ry="40%">
          <Stop offset="0" stopColor={colors.violet} stopOpacity={0.3} />
          <Stop offset="1" stopColor={colors.violet} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={colors.room} />
      <Rect width="100%" height="100%" fill="url(#grid)" />
      <Rect width="100%" height="100%" fill="url(#bloomTop)" />
      <Rect width="100%" height="100%" fill="url(#bloomBottom)" />
    </Svg>
  )
}
