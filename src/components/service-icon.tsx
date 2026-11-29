import Svg, { Circle, Path, Rect } from "react-native-svg"

import { colors } from "@/theme"

/**
 * Icons the council can pick for a service. Keep the names in sync with
 * SERVICE_ICONS in cics-membership-admin/lib/service-info.ts; unknown names
 * fall back to "spark" so a newer console can't break an older app.
 */
export function ServiceIcon({
  name,
  size = 22,
  color = colors.navy,
}: {
  name: string
  size?: number
  color?: string
}) {
  const s = { stroke: color, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {name === "print" ? (
        <>
          <Path d="M7 9V4h10v5" {...s} />
          <Rect x={3.5} y={9} width={17} height={8} rx={2} {...s} />
          <Path d="M7 14h10v6H7z" {...s} />
        </>
      ) : name === "book" ? (
        <>
          <Path d="M4 5.5A1.5 1.5 0 015.5 4H11v16H5.5A1.5 1.5 0 014 18.5v-13z" {...s} />
          <Path d="M13 4h5.5A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5H13V4z" {...s} />
        </>
      ) : name === "calendar" ? (
        <>
          <Rect x={4} y={5.5} width={16} height={14.5} rx={2} {...s} />
          <Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...s} />
        </>
      ) : name === "tag" ? (
        <>
          <Path d="M3.5 12.2V4.5a1 1 0 011-1h7.7l8.3 8.3a1.5 1.5 0 010 2.1l-6.1 6.1a1.5 1.5 0 01-2.1 0l-8.8-7.8z" {...s} />
          <Circle cx={8} cy={8} r={1.4} fill={color} />
        </>
      ) : name === "tool" ? (
        <Path d="M14.5 5.5a4 4 0 00-5 5L4 16l4 4 5.5-5.5a4 4 0 005-5L16 12l-4-4 2.5-2.5z" {...s} />
      ) : name === "chat" ? (
        <Path d="M4.5 6.5A2 2 0 016.5 4.5h11a2 2 0 012 2v8a2 2 0 01-2 2H10l-4.5 3.5v-3.5h-1v-10z" {...s} />
      ) : name === "link" ? (
        <>
          <Path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 10-5.7-5.7L11.5 6.8" {...s} />
          <Path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 105.7 5.7l1.5-1.5" {...s} />
        </>
      ) : (
        <Path d="M12 3.5l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2 2-5.5z" {...s} />
      )}
    </Svg>
  )
}
