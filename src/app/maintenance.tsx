import { router } from "expo-router"
import { useState } from "react"
import { StyleSheet, View } from "react-native"

import { BrandHero } from "@/components/brand-hero"
import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { Body, Readout } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { useAppUpdate } from "@/lib/updates"
import { colors } from "@/theme"

/** Shown instead of the whole app while the council has it switched off. */
export default function MaintenanceScreen() {
  const { flags, refresh } = useFlags()
  const { release, status } = useAppUpdate()
  const [checking, setChecking] = useState(false)

  return (
    <Screen>
      <BrandHero subtitle="We're working on the app. It'll be back shortly." />
      <HudPanel accent={colors.amber}>
        <View style={styles.head}>
          <View style={styles.dot} />
          <Readout style={{ color: colors.amber }}>Down for maintenance</Readout>
        </View>
        <Body style={{ color: colors.text }}>{flags.app.message}</Body>
      </HudPanel>
      <NeonButton
        label="Check again"
        variant="outline"
        loading={checking}
        onPress={async () => {
          setChecking(true)
          await refresh()
          setChecking(false)
        }}
      />
      {release && status !== "current" && (
        <NeonButton label={`Install update · build ${release.build}`} onPress={() => router.push("/update")} />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.amber },
})
