import { StyleSheet, Text, View } from "react-native"

import { Body, Label } from "@/components/text"
import type { PrintQuote } from "@/lib/print-pricing"
import { peso } from "@/lib/services"
import { colors, fonts, radius } from "@/theme"

const tabular = { fontVariant: ["tabular-nums" as const] }

/** How the total adds up: pages × copies × price, less the member discount. */
export function QuoteCard({
  quote,
  unit = "page",
  member,
  memberSaving,
}: {
  quote: PrintQuote
  unit?: string
  member: boolean
  /** What an active member would save on this job, shown to non-members. */
  memberSaving: number
}) {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`
  return (
    <View style={styles.card}>
      <Line label={`${plural(quote.pages, unit)} × ${quote.copies} ${quote.copies === 1 ? "copy" : "copies"}`}>
        {plural(quote.printed, unit)}
      </Line>
      <Line label={`${peso(quote.unitPrice)} / ${unit}`}>{peso(quote.subtotal)}</Line>
      {quote.discount > 0 && (
        <Line label="Member discount" tone={colors.green}>
          −{peso(quote.discount)}
        </Line>
      )}
      <View style={styles.total}>
        <Label style={{ color: colors.text }}>Total, pay at pickup</Label>
        <Text style={[styles.totalValue, tabular]}>{peso(quote.total)}</Text>
      </View>
      {!member && memberSaving > 0 && (
        <Body style={{ fontSize: 13.5, lineHeight: 19, color: colors.goldInk }}>
          Active members pay {peso(quote.total - memberSaving)} for this.
        </Body>
      )}
    </View>
  )
}

function Line({ label, tone, children }: { label: string; tone?: string; children: React.ReactNode }) {
  return (
    <View style={styles.line}>
      <Body style={{ flex: 1, fontSize: 14.5 }}>{label}</Body>
      <Text style={[styles.value, tabular, tone ? { color: tone } : null]}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    gap: 6,
    borderRadius: radius.md,
    backgroundColor: colors.sunken,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
  },
  line: { flexDirection: "row", alignItems: "baseline", gap: 12 },
  value: { fontFamily: fonts.medium, fontSize: 14.5, color: colors.text },
  total: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    paddingTop: 8,
    marginTop: 2,
  },
  totalValue: { fontFamily: fonts.bold, fontSize: 24, color: colors.navy, letterSpacing: -0.3 },
})
