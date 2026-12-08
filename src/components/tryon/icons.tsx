import Svg, { Circle, Path } from "react-native-svg"

import { colors } from "@/theme"

type IconProps = { size?: number; color?: string }

/** A T-shirt: virtual try-on. */
export function ShirtIcon({ size = 22, color = colors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 3.5 4 5.8 2.5 10l3.2 1.2V20.5h12.6v-9.3l3.2-1.2L20 5.8l-5-2.3c-.4 1.4-1.6 2.3-3 2.3s-2.6-.9-3-2.3z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  )
}

/** A camera: take a photo. */
export function CameraIcon({ size = 20, color = colors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.8l1.5-2.2h6.4L16.7 7h2.8A1.5 1.5 0 0 1 21 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={13.3} r={3.6} stroke={color} strokeWidth={2} />
    </Svg>
  )
}

/** Stacked pictures: choose from the gallery. */
export function GalleryIcon({ size = 20, color = colors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" stroke={color} strokeWidth={2} />
      <Path d="m4.5 16 4.3-4.3 3.4 3.4 2.3-2.3 5 5" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx={15.5} cy={9} r={1.5} fill={color} />
    </Svg>
  )
}
