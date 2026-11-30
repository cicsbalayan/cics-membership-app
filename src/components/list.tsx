import { Children, Fragment, type ReactNode } from "react"
import { Pressable, StyleSheet, View } from "react-native"

import { ChevronRight, LockIcon } from "@/components/icons"
import { Body, Heading, Label } from "@/components/text"
import { colors, radius, shadows, space } from "@/theme"

/** A titled block on a screen: a label, then its content. */
export function Section({
  title,
  aside,
  children,
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.sectionHead}>
        <Label style={{ color: colors.text, fontSize: 14 }}>{title}</Label>
        {aside}
      </View>
      {children}
    </View>
  )
}

/**
 * Rows on one white surface, split by hairlines, like a settings list.
 * `inset` lines the hairlines up with the row text (70 clears an icon tile).
 */
export function Group({ children, inset = 70 }: { children: ReactNode; inset?: number }) {
  const rows = Children.toArray(children).filter(Boolean)
  return (
    <View style={styles.group}>
      {rows.map((row, i) => (
        <Fragment key={i}>
          {i > 0 && <View style={[styles.divider, { marginLeft: inset }]} />}
          {row}
        </Fragment>
      ))}
    </View>
  )
}

export type TileTone = "navy" | "gold" | "green" | "neutral" | "locked"

const tileTones: Record<TileTone, { backgroundColor: string; borderColor: string }> = {
  navy: { backgroundColor: colors.navyTint, borderColor: "#DCE1F1" },
  gold: { backgroundColor: colors.goldTint, borderColor: "#F0E0B4" },
  green: { backgroundColor: colors.greenTint, borderColor: "#C7E5D8" },
  neutral: { backgroundColor: colors.sunken, borderColor: colors.line },
  locked: { backgroundColor: colors.sunken, borderColor: colors.line },
}

/** Square icon well at the start of a row. */
export function IconTile({ children, tone = "navy" }: { children: ReactNode; tone?: TileTone }) {
  return <View style={[styles.tile, tileTones[tone]]}>{children}</View>
}

/** One line in a Group. Pressable when it has onPress. */
export function Row({
  leading,
  title,
  subtitle,
  meta,
  locked,
  onPress,
  accessibilityHint,
}: {
  leading?: ReactNode
  title: string
  subtitle?: string
  /** Small badges under the title. */
  meta?: ReactNode
  locked?: boolean
  onPress?: () => void
  accessibilityHint?: string
}) {
  const body = (
    <>
      {leading}
      <View style={{ flex: 1, gap: 3 }}>
        <Heading style={[styles.title, locked && { color: colors.muted }]} numberOfLines={2}>
          {title}
        </Heading>
        {!!subtitle && (
          <Body style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Body>
        )}
        {meta}
      </View>
      {onPress && (locked ? <LockIcon size={16} color={colors.faint} /> : <ChevronRight />)}
    </>
  )
  if (!onPress) return <View style={styles.row}>{body}</View>
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.sunken }]}
    >
      {body}
    </Pressable>
  )
}

/** Small rounded tag, e.g. "₱1 off / page" or "Paused". */
export function Tag({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "gold" | "navy" | "amber" | "green" }) {
  const t = {
    neutral: { bg: colors.sunken, ink: colors.muted, border: colors.line },
    gold: { bg: colors.goldTint, ink: colors.goldInk, border: "#EEDDB0" },
    navy: { bg: colors.navyTint, ink: colors.navy, border: "#D9DEF0" },
    amber: { bg: colors.amberTint, ink: colors.amber, border: "#F1DCA8" },
    green: { bg: colors.greenTint, ink: colors.green, border: "#C7E5D8" },
  }[tone]
  return (
    <View style={[styles.tag, { backgroundColor: t.bg, borderColor: t.border }]}>
      <Label style={{ color: t.ink, fontSize: 12, lineHeight: 16 }}>{label}</Label>
    </View>
  )
}

export function Tags({ children }: { children: ReactNode }) {
  return <View style={styles.tags}>{children}</View>
}

const styles = StyleSheet.create({
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingHorizontal: 2,
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    boxShadow: shadows.surface,
    overflow: "hidden",
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 64,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 16, lineHeight: 21 },
  subtitle: { fontSize: 14, lineHeight: 19 },
  tag: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 1,
    alignSelf: "flex-start",
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
})
