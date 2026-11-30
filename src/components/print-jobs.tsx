import { StyleSheet, Text, View } from "react-native"

import { Group, Section, Tag } from "@/components/list"
import { Body, Label } from "@/components/text"
import { timeAgo } from "@/lib/membership"
import { clockTime, printStatusLabels, type PrintJob, type PrintJobStatus } from "@/lib/print"
import { peso } from "@/lib/services"
import { colors, fonts } from "@/theme"

const tone: Record<PrintJobStatus, "navy" | "green" | "amber" | "gold" | "neutral"> = {
  sent: "navy",
  printing: "navy",
  ready: "gold",
  claimed: "green",
  declined: "amber",
  expired: "neutral",
}

const tabular = { fontVariant: ["tabular-nums" as const] }

/** The student's print jobs at this desk, newest first. */
export function PrintJobs({ jobs, unit = "page" }: { jobs: PrintJob[]; unit?: string }) {
  if (jobs.length === 0) return null
  return (
    <Section title="Your print jobs">
      <Group inset={16}>
        {jobs.map((j) => (
          <View key={j.id} style={styles.item}>
            <View style={styles.head}>
              <Tag label={printStatusLabels[j.status]} tone={tone[j.status]} />
              <Label style={{ fontSize: 12 }}>{timeAgo(j.createdAt)}</Label>
            </View>
            <View style={styles.row}>
              <Body style={{ flex: 1, color: colors.text, fontSize: 15 }} numberOfLines={2}>
                {j.fileName}
              </Body>
              <Text style={[styles.total, tabular]}>{peso(j.total)}</Text>
            </View>
            <Label style={{ fontSize: 12.5 }}>
              {j.option} · {j.pages} {j.pages === 1 ? unit : `${unit}s`}
              {j.pageRange ? ` (${j.pageRange})` : ""} × {j.copies} {j.copies === 1 ? "copy" : "copies"}
              {j.unitDiscount > 0 ? " · member price" : ""}
            </Label>
            {j.status === "ready" && (
              <Body style={{ color: colors.goldInk, fontSize: 14 }}>
                Ready at the council office. Pay {peso(j.total)} when you pick it up.
              </Body>
            )}
            {j.status === "expired" && (
              <Body style={{ fontSize: 14 }}>The file was deleted before it was printed. Send it again.</Body>
            )}
            {(j.status === "sent" || j.status === "printing") && (
              <Label style={{ fontSize: 12 }}>
                {j.fileAvailable ? `File kept until ${clockTime(j.fileExpiresAt)}` : "File deleted after an hour"}
              </Label>
            )}
            {j.reply && (
              <View style={styles.reply}>
                <Label style={{ color: colors.text }}>Council</Label>
                <Body style={{ fontSize: 14.5 }}>{j.reply}</Body>
              </View>
            )}
          </View>
        ))}
      </Group>
    </Section>
  )
}

const styles = StyleSheet.create({
  item: { gap: 6, padding: 16 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  row: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  total: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  reply: { gap: 3, borderLeftWidth: 2, borderLeftColor: colors.lineStrong, paddingLeft: 12, marginTop: 2 },
})
