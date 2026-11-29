import { router } from "expo-router"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, View } from "react-native"

import { ChevronLeft } from "@/components/icons"
import { Readout, Title } from "@/components/text"
import { colors, space } from "@/theme"

export function ScreenHeader({
  kicker,
  title,
  back = true,
  right,
}: {
  kicker: string
  title: string
  back?: boolean
  right?: ReactNode
}) {
  return (
    <View style={styles.wrap}>
      {(back || right) && (
        <View style={styles.row}>
          {back ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={12}
              onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
              style={styles.back}
            >
              <ChevronLeft />
            </Pressable>
          ) : (
            <View />
          )}
          {right}
        </View>
      )}
      <View style={[styles.kickerRow, !back && !right && { marginTop: 0 }]}>
        <View style={styles.rule} />
        <Readout style={{ color: colors.cyan }}>{kicker}</Readout>
      </View>
      <Title>{title}</Title>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginBottom: space.xs },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 40,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(12, 18, 46, 0.8)",
  },
  kickerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: space.sm },
  rule: { width: 26, height: 2, backgroundColor: colors.cyan },
})
