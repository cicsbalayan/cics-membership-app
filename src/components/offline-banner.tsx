import { StyleSheet, View } from "react-native"

import { OfflineIcon } from "@/components/icons"
import { Body } from "@/components/text"
import { useOffline } from "@/lib/network"
import { colors } from "@/theme"

/** Shown on every screen while the phone has no internet. */
export function OfflineBanner() {
  const offline = useOffline()
  if (!offline) return null
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <OfflineIcon color={colors.amber} />
      <Body style={styles.text}>
        You&apos;re offline. Showing what&apos;s saved on this phone; it updates when
        you reconnect.
      </Body>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#F1DCA8",
    backgroundColor: colors.amberTint,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  text: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.text },
})
