import { useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { RefreshControl, StyleSheet, View } from "react-native"

import { HudPanel } from "@/components/hud-panel"
import { GridIcon } from "@/components/icons"
import { ApplyAction } from "@/components/members-only"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { ServiceCard } from "@/components/service-card"
import { Body, Heading, Readout } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { timeAgo, useMembership } from "@/lib/membership"
import { useServices } from "@/lib/services"
import { colors, space } from "@/theme"

export default function ServicesScreen() {
  const { flags } = useFlags()
  const { membership } = useMembership()
  const { data, loading, error, savedAt, refresh } = useServices()
  const [refreshing, setRefreshing] = useState(false)
  const on = flags.services.enabled

  useFocusEffect(
    useCallback(() => {
      if (on) refresh()
    }, [on, refresh])
  )

  const services = data?.services ?? []
  const locked = services.filter((s) => s.locked).length

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.cyan}
          colors={[colors.cyan]}
          onRefresh={async () => {
            setRefreshing(true)
            await refresh()
            setRefreshing(false)
          }}
        />
      }
    >
      <ScreenHeader kicker="Services" title="Member services" back={false} />

      {!on ? (
        <HudPanel accent={colors.amber}>
          <Readout style={{ color: colors.amber }}>Paused by the council</Readout>
          <Body style={{ color: colors.text }}>{flags.services.message}</Body>
        </HudPanel>
      ) : loading ? (
        <HudPanel>
          <Readout>Loading services…</Readout>
        </HudPanel>
      ) : error && !data ? (
        <HudPanel accent={colors.rose}>
          <Heading>Can&apos;t load services</Heading>
          <Body>{error}</Body>
          <NeonButton label="Try again" variant="outline" onPress={refresh} />
        </HudPanel>
      ) : services.length === 0 ? (
        <View style={styles.empty}>
          <GridIcon size={28} color={colors.faint} />
          <Body style={{ textAlign: "center" }}>
            No services yet. Perks, links and request desks from the CICS Student Council
            show up here.
          </Body>
        </View>
      ) : (
        <>
          {savedAt && (
            <Readout style={{ color: colors.amber }}>Saved {timeAgo(savedAt)}</Readout>
          )}
          {locked > 0 && membership?.status !== "approved" && (
            <HudPanel accent={colors.violet}>
              <Readout style={{ color: colors.violet }}>
                {locked} locked · members only
              </Readout>
              <Body style={{ fontSize: 14 }}>
                {membership?.status === "pending"
                  ? "These unlock as soon as the council approves your membership."
                  : "Become a CICS member to unlock every service below."}
              </Body>
              {membership?.status !== "pending" && (
                <ApplyAction
                  label={membership?.status === "rejected" ? "Fix and resubmit" : "Start application"}
                />
              )}
            </HudPanel>
          )}
          <View style={{ gap: space.md }}>
            {services.map((s) => (
              <ServiceCard key={s.id} service={s} />
            ))}
          </View>
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  empty: { alignItems: "center", gap: 12, paddingVertical: 48, paddingHorizontal: 24 },
})
