import { useFocusEffect, useLocalSearchParams } from "expo-router"
import * as WebBrowser from "expo-web-browser"
import { useCallback } from "react"
import { StyleSheet, View } from "react-native"

import { HudPanel } from "@/components/hud-panel"
import { MembersOnly } from "@/components/members-only"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { RequestForm, RequestHistory } from "@/components/service-requests"
import { ServiceIcon } from "@/components/service-icon"
import { Body, Heading, Readout } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { useService } from "@/lib/services"
import { colors } from "@/theme"

export default function ServiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { flags } = useFlags()
  const { data, loading, error, refresh, sendRequest } = useService(id)

  useFocusEffect(
    useCallback(() => {
      refresh()
    }, [refresh])
  )

  if (!flags.services.enabled) {
    return (
      <Screen>
        <ScreenHeader kicker="Service" title="Paused" />
        <HudPanel accent={colors.amber}>
          <Body style={{ color: colors.text }}>{flags.services.message}</Body>
        </HudPanel>
      </Screen>
    )
  }

  if (!data) {
    return (
      <Screen>
        <ScreenHeader kicker="Service" title={loading ? "Loading…" : "Not available"} />
        {!loading && (
          <HudPanel accent={colors.rose}>
            <Body>{error ?? "This service isn't available."}</Body>
            <NeonButton label="Try again" variant="outline" onPress={refresh} />
          </HudPanel>
        )}
      </Screen>
    )
  }

  const { service, requests } = data
  const paused = service.status === "paused"

  return (
    <Screen>
      <ScreenHeader kicker="Service" title={service.title} />
      <View style={styles.lead}>
        <View style={styles.icon}>
          <ServiceIcon name={service.icon} size={26} />
        </View>
        <Body style={{ flex: 1, color: colors.text }}>{service.summary}</Body>
      </View>

      {service.locked ? (
        <MembersOnly feature={service.title} />
      ) : (
        <>
          {paused && (
            <HudPanel accent={colors.amber}>
              <Readout style={{ color: colors.amber }}>Paused</Readout>
              <Body style={{ fontSize: 14 }}>
                The council switched this service off for now. Check back later.
              </Body>
            </HudPanel>
          )}

          {!!service.details && (
            <HudPanel accent={colors.violet}>
              <Readout>Details</Readout>
              <Body style={{ color: colors.text }}>{service.details}</Body>
            </HudPanel>
          )}

          {service.kind === "link" && service.url && (
            <NeonButton
              label="Open"
              onPress={() => WebBrowser.openBrowserAsync(service.url!).catch(() => undefined)}
            />
          )}

          {service.kind === "request" && (
            <>
              {!paused && <RequestForm onSend={sendRequest} />}
              <RequestHistory requests={requests} />
            </>
          )}

          {service.kind === "info" && !service.details && (
            <Heading style={{ fontSize: 16 }}>Ask a council officer for details.</Heading>
          )}
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  lead: { flexDirection: "row", alignItems: "center", gap: 14 },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(92, 225, 255, 0.4)",
    backgroundColor: "rgba(92, 225, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
})
