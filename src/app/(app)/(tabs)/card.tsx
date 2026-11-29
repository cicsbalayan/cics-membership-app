import { useFocusEffect } from "expo-router"
import { useCallback } from "react"
import { StyleSheet, View } from "react-native"

import { QrIcon } from "@/components/icons"
import { Group, Section } from "@/components/list"
import { MemberCard } from "@/components/member-card"
import { MembersOnly } from "@/components/members-only"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { ServiceRow } from "@/components/service-row"
import { Body, Label } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { useMembership } from "@/lib/membership"
import { useServices } from "@/lib/services"
import { colors, radius } from "@/theme"

export default function CardScreen() {
  const { membership, loading, refresh } = useMembership()
  const approved = membership?.status === "approved"

  // This tab can be opened first (e.g. from a notification), so it loads the
  // membership itself instead of relying on Home.
  useFocusEffect(
    useCallback(() => {
      refresh()
    }, [refresh])
  )

  return (
    <Screen>
      <ScreenHeader title="Digital ID" back={false} />

      {loading && !membership ? (
        <View style={styles.slot}>
          <Label>Loading your ID…</Label>
        </View>
      ) : approved ? (
        <>
          <MemberCard membership={membership} />
          <View style={styles.verify}>
            <QrIcon size={18} color={colors.muted} />
            <Body style={{ flex: 1, fontSize: 13.5, lineHeight: 19 }}>
              Officers scan the QR to check your membership live, so a screenshot of a revoked ID
              won&apos;t pass.
            </Body>
          </View>
        </>
      ) : (
        <>
          <View style={styles.slot} accessibilityLabel="Your digital ID appears here once you're a member">
            <Label style={{ textAlign: "center" }}>Your digital ID appears here once you&apos;re a member</Label>
          </View>
          <MembersOnly feature="Your digital ID" />
        </>
      )}

      <Perks approved={approved} />
    </Screen>
  )
}

/** Perks are claimed by showing this card, so they live under it. */
function Perks({ approved }: { approved: boolean }) {
  const { flags } = useFlags()
  const { data, loading, error, refresh } = useServices()
  const on = flags.services.enabled

  useFocusEffect(
    useCallback(() => {
      if (on) refresh()
    }, [on, refresh])
  )

  const perks = (data?.services ?? []).filter((s) => s.kind === "perk")
  const title = approved ? "Your perks" : "Perks for members"

  if (!on) {
    return (
      <Section title={title}>
        <Panel tone="warning">
          <Body style={{ color: colors.text, fontSize: 14.5 }}>{flags.services.message}</Body>
        </Panel>
      </Section>
    )
  }
  if (loading && !data) return null
  if (error && !data) {
    return (
      <Section title={title}>
        <Body style={{ fontSize: 14 }}>{error}</Body>
      </Section>
    )
  }

  return (
    <Section title={title} aside={perks.length > 0 ? <Label>{perks.length}</Label> : undefined}>
      {perks.length > 0 ? (
        <Group>
          {perks.map((s) => (
            <ServiceRow key={s.id} service={s} />
          ))}
        </Group>
      ) : (
        <Body style={{ fontSize: 14 }}>
          No perks yet. Discounts the council arranges for members show up here.
        </Body>
      )}
    </Section>
  )
}

const styles = StyleSheet.create({
  verify: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingHorizontal: 4 },
  slot: {
    aspectRatio: 85.6 / 54,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
})
