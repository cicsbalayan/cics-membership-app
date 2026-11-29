import { router } from "expo-router"
import { StyleSheet, View } from "react-native"

import { HudPanel } from "@/components/hud-panel"
import { LockIcon } from "@/components/icons"
import { NeonButton } from "@/components/neon-button"
import { Body, Heading, Readout } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { useMembership } from "@/lib/membership"
import { colors } from "@/theme"

/**
 * "Start application" (or "Fix and resubmit"), unless the council closed
 * applications, in which case their message shows instead.
 */
export function ApplyAction({ label = "Start application" }: { label?: string }) {
  const { flags } = useFlags()
  if (!flags.applications.enabled) {
    return (
      <View style={styles.closed}>
        <Readout style={{ color: colors.amber }}>Applications closed</Readout>
        <Body style={{ color: colors.text, fontSize: 14 }}>{flags.applications.message}</Body>
      </View>
    )
  }
  return <NeonButton label={label} onPress={() => router.push("/apply")} />
}

/** Shown in place of a members-only feature, with the next step for this student. */
export function MembersOnly({ feature }: { feature: string }) {
  const { membership } = useMembership()
  const status = membership?.status

  return (
    <HudPanel accent={colors.violet}>
      <View style={styles.head}>
        <View style={styles.lock}>
          <LockIcon color={colors.violet} />
        </View>
        <Readout style={{ color: colors.violet }}>Active members only</Readout>
      </View>
      <Heading style={{ fontSize: 19, lineHeight: 25 }}>
        {status === "pending"
          ? `${feature} unlocks once you're approved`
          : `${feature} is for CICS members`}
      </Heading>
      <Body style={{ fontSize: 14 }}>
        {status === "pending"
          ? "Your application is with the council. You'll get a notification when it's approved."
          : status === "rejected"
            ? "Your application needs changes. Fix it and resubmit to become a member."
            : "Become a member to unlock it. Applying takes a minute with your school details."}
      </Body>
      {status !== "pending" && (
        <ApplyAction label={status === "rejected" ? "Fix and resubmit" : "Start application"} />
      )}
    </HudPanel>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  lock: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.5)",
    backgroundColor: "rgba(139, 92, 246, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  closed: {
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 204, 102, 0.4)",
    backgroundColor: "rgba(255, 204, 102, 0.08)",
    padding: 12,
  },
})
