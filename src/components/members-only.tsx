import { router } from "expo-router"
import { StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { LockIcon } from "@/components/icons"
import { Panel } from "@/components/panel"
import { Body, Heading, Label } from "@/components/text"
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
      <Panel tone="warning" style={styles.closed}>
        <Label style={{ color: colors.amber }}>Applications are closed</Label>
        <Body style={{ color: colors.text, fontSize: 14 }}>{flags.applications.message}</Body>
      </Panel>
    )
  }
  return <Button label={label} onPress={() => router.push("/apply")} />
}

/** Shown in place of a members-only feature, with the next step for this student. */
export function MembersOnly({ feature }: { feature: string }) {
  const { membership } = useMembership()
  const status = membership?.status

  return (
    <Panel>
      <View style={styles.head}>
        <View style={styles.lock}>
          <LockIcon size={18} color={colors.navy} />
        </View>
        <Label style={{ color: colors.navy }}>For active members</Label>
      </View>
      <Heading style={{ fontSize: 19, lineHeight: 25 }}>
        {status === "pending"
          ? `${feature} unlocks once you're approved`
          : `${feature} is for CICS members`}
      </Heading>
      <Body style={{ fontSize: 14.5, lineHeight: 21 }}>
        {status === "pending"
          ? "Your application is with the council. You'll get a notification when it's approved."
          : status === "rejected"
            ? "Your application needs changes. Fix it and resubmit to become a member."
            : "Become a member to unlock it. Applying takes a minute with your school details."}
      </Body>
      {status !== "pending" && (
        <ApplyAction label={status === "rejected" ? "Fix and resubmit" : "Start application"} />
      )}
    </Panel>
  )
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  lock: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: colors.navyTint,
    alignItems: "center",
    justifyContent: "center",
  },
  closed: { padding: 12, gap: 4, borderRadius: 10 },
})
