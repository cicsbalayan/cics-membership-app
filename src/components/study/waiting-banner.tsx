import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native"

import { Body, Label } from "@/components/text"
import { appName } from "@/lib/study/apps"
import { useStudy } from "@/lib/study/store"
import { colors, radius } from "@/theme"

/** Shown while a sign-in is open in the browser; the app notices on its own when it's done. */
export function WaitingBanner() {
  const { waiting, cancelWaiting } = useStudy()
  if (!waiting) return null
  const what = waiting.kind === "composio" ? "Composio" : appName(waiting.toolkit)
  return (
    <View style={styles.wrap}>
      <ActivityIndicator color={colors.navy} />
      <Body style={styles.text}>Finish signing in to {what} in the browser. This updates by itself.</Body>
      <Pressable accessibilityRole="button" hitSlop={10} onPress={cancelWaiting}>
        <Label style={{ color: colors.navy }}>Cancel</Label>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.navyTint,
    borderWidth: 1,
    borderColor: "#D9DEF0",
  },
  text: { flex: 1, fontSize: 14, lineHeight: 19, color: colors.text },
})
