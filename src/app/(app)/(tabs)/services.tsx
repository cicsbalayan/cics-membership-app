import { useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { RefreshControl, StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { GridIcon } from "@/components/icons"
import { Group, Section } from "@/components/list"
import { ApplyAction } from "@/components/members-only"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { ServiceRow } from "@/components/service-row"
import { StudyCard } from "@/components/study/study-card"
import { TryOnCard } from "@/components/tryon/tryon-card"
import { Body, Heading, Label } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { timeAgo, useMembership } from "@/lib/membership"
import { useServices, type Service } from "@/lib/services"
import { colors } from "@/theme"

/** Perks live on the ID tab; everything else is grouped here by what it does. */
function sections(services: Service[]) {
  const rest = services.filter((s) => s.kind !== "perk")
  return [
    { title: "Request desks", items: rest.filter((s) => s.kind === "request" || s.kind === "print") },
    { title: "Resources", items: rest.filter((s) => s.kind !== "request" && s.kind !== "print") },
  ].filter((g) => g.items.length > 0)
}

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

  const groups = sections(data?.services ?? [])
  const locked = groups.flatMap((g) => g.items).filter((s) => s.locked).length

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.navy}
          colors={[colors.navy]}
          onRefresh={async () => {
            setRefreshing(true)
            await refresh()
            setRefreshing(false)
          }}
        />
      }
    >
      <ScreenHeader
        title="Services"
        subtitle="Request help from the council and open shared resources."
        back={false}
      />

      <StudyCard />
      <TryOnCard />

      {!on ? (
        <Panel tone="warning">
          <Heading style={{ color: colors.amber }}>Paused by the council</Heading>
          <Body style={{ color: colors.text }}>{flags.services.message}</Body>
        </Panel>
      ) : loading ? (
        <Panel>
          <Label>Loading services…</Label>
        </Panel>
      ) : error && !data ? (
        <Panel tone="danger">
          <Heading>Can&apos;t load services</Heading>
          <Body style={{ color: colors.text }}>{error}</Body>
          <Button label="Try again" variant="secondary" onPress={refresh} />
        </Panel>
      ) : groups.length === 0 ? (
        <View style={styles.empty}>
          <GridIcon size={28} color={colors.faint} />
          <Body style={{ textAlign: "center" }}>
            No services yet. Request desks and resources from the CICS Student Council show up here.
          </Body>
        </View>
      ) : (
        <>
          {savedAt && <Label style={{ color: colors.amber }}>Saved {timeAgo(savedAt)}</Label>}
          {locked > 0 && membership?.status !== "approved" && (
            <Panel tone="brand">
              <Heading>
                {locked === 1 ? "1 service is" : `${locked} services are`} for members
              </Heading>
              <Body style={{ color: colors.text, fontSize: 14.5 }}>
                {membership?.status === "pending"
                  ? "They unlock as soon as the council approves your membership."
                  : "Become a CICS member to unlock the ones marked Members only."}
              </Body>
              {membership?.status !== "pending" && (
                <ApplyAction
                  label={membership?.status === "rejected" ? "Fix and resubmit" : "Start application"}
                />
              )}
            </Panel>
          )}
          {groups.map((g) => (
            <Section key={g.title} title={g.title}>
              <Group>
                {g.items.map((s) => (
                  <ServiceRow key={s.id} service={s} />
                ))}
              </Group>
            </Section>
          ))}
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  empty: { alignItems: "center", gap: 12, paddingVertical: 48, paddingHorizontal: 24 },
})
