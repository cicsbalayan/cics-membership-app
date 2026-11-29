import { router } from "expo-router"
import { useState } from "react"
import { StyleSheet, View } from "react-native"

import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { StatusPill } from "@/components/status-pill"
import { Body, Heading, Mono, Readout } from "@/components/text"
import { authClient } from "@/lib/auth-client"
import { clearCache } from "@/lib/cache"
import { API_URL, BUILD_NUMBER } from "@/lib/config"
import { forgetAccount } from "@/lib/inbox"
import { useMembership } from "@/lib/membership"
import { APP_VERSION, useAppUpdate } from "@/lib/updates"
import { colors } from "@/theme"

export default function ProfileScreen() {
  const { data: session } = authClient.useSession()
  const { membership } = useMembership()
  const { release } = useAppUpdate()
  const [signingOut, setSigningOut] = useState(false)

  return (
    <Screen>
      <ScreenHeader kicker="Account" title="Profile" back={false} />
      <HudPanel>
        <Readout>Signed in as</Readout>
        <Heading>{session?.user.name}</Heading>
        <Mono style={{ color: colors.muted, fontSize: 13 }}>{session?.user.email}</Mono>
        <View style={styles.row}>
          <Readout>Membership</Readout>
          {membership ? <StatusPill status={membership.status} /> : <Body>Not applied</Body>}
        </View>
        {membership?.memberNo && (
          <View style={styles.row}>
            <Readout>Member no.</Readout>
            <Mono style={{ color: colors.cyan }}>{membership.memberNo}</Mono>
          </View>
        )}
      </HudPanel>

      <NeonButton
        label={release ? `Update available · build ${release.build}` : "Check for updates"}
        variant="outline"
        onPress={() => router.push("/update")}
      />

      <NeonButton
        label="Sign out"
        variant="danger"
        loading={signingOut}
        onPress={async () => {
          setSigningOut(true)
          // Saved data and background checks belong to this account only.
          clearCache()
          await forgetAccount().catch(() => undefined)
          // The root layout switches back to sign-in once the session clears.
          await authClient.signOut()
        }}
      />

      <View style={{ gap: 4, alignItems: "center", marginTop: 12 }}>
        <Readout style={{ fontSize: 10 }}>
          v{APP_VERSION} · build {BUILD_NUMBER || "dev"} · CICS Student Council
        </Readout>
        <Mono style={{ fontSize: 11, color: colors.faint }}>{API_URL.replace(/^https?:\/\//, "")}</Mono>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 12,
  },
})
