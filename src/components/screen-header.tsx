import { router } from "expo-router"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, View } from "react-native"

import { ChevronLeft } from "@/components/icons"
import { Body, Title } from "@/components/text"
import { colors, shadows, space } from "@/theme"

/** Large left-aligned title, with an optional back key and right-hand action. */
export function ScreenHeader({
  title,
  subtitle,
  back = true,
  right,
}: {
  title: string
  subtitle?: string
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
              style={({ pressed }) => [
                styles.back,
                { boxShadow: pressed ? shadows.secondaryPressed : shadows.secondary },
                pressed && { backgroundColor: colors.sunken },
              ]}
            >
              <ChevronLeft size={20} />
            </Pressable>
          ) : (
            <View />
          )}
          {right}
        </View>
      )}
      <Title>{title}</Title>
      {!!subtitle && <Body>{subtitle}</Body>}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs + 2, marginTop: space.sm },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 40,
    marginBottom: space.sm,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
})
