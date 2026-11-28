import { router } from "expo-router"
import { View } from "react-native"

import { HudPanel } from "@/components/hud-panel"
import { QrIcon } from "@/components/icons"
import { MemberCard } from "@/components/member-card"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Readout } from "@/components/text"
import { useMembership } from "@/lib/membership"
import { colors } from "@/theme"

export default function CardScreen() {
  const { membership } = useMembership()

  if (membership?.status !== "approved") {
    return (
      <Screen>
        <ScreenHeader kicker="Digital ID" title="Not available yet" />
        <Body>Your digital ID appears here once the council approves your membership.</Body>
        <NeonButton label="Back to home" variant="outline" onPress={() => router.dismissTo("/")} />
      </Screen>
    )
  }

  return (
    <Screen>
      <ScreenHeader kicker="Digital ID" title="CICS member" />
      <MemberCard membership={membership} />
      <HudPanel accent={colors.violet}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <QrIcon />
          <Readout style={{ color: colors.text }}>Verify with the QR code</Readout>
        </View>
        <Body>
          Council officers scan the code to see your membership status live on the CICS
          site, so a screenshot of a revoked ID won&apos;t pass.
        </Body>
      </HudPanel>
    </Screen>
  )
}
