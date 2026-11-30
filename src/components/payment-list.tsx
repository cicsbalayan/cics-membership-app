import * as WebBrowser from "expo-web-browser"
import { StyleSheet, View } from "react-native"

import { CheckIcon, ReceiptIcon } from "@/components/icons"
import { Group, IconTile, Row, Section, Tag, Tags } from "@/components/list"
import { Panel } from "@/components/panel"
import { Body, Heading, Label, Mono } from "@/components/text"
import { formatDay, groupByPeriod, pesos, shareOf, type Payment } from "@/lib/payments"
import { colors } from "@/theme"

/** Top of the screen: is a fee on record, and the latest one. */
export function PaymentSummary({ payments, srCode }: { payments: Payment[]; srCode: string }) {
  const latest = payments[0]
  if (!latest) {
    return (
      <Panel>
        <View style={styles.summaryHead}>
          <IconTile tone="neutral">
            <ReceiptIcon size={20} color={colors.muted} />
          </IconTile>
          <Heading style={{ flex: 1 }}>No payments on record yet</Heading>
        </View>
        <Body>
          Officers add membership fees to Project C.L.E.A.R after collecting them. Paid already and
          still not here after a few days? Show your official receipt to a council officer.
        </Body>
        <Label>
          Looking under SR code <Mono style={{ color: colors.text }}>{srCode}</Mono>
        </Label>
      </Panel>
    )
  }
  const share = shareOf(latest)
  return (
    <Panel tone="success">
      <View style={styles.summaryHead}>
        <View style={styles.check}>
          <CheckIcon size={14} color={colors.onNavy} />
        </View>
        <Heading style={{ flex: 1 }}>Membership fee on record</Heading>
      </View>
      <Body style={{ color: colors.text }}>
        Latest: {share.exact ? "" : "about "}
        {pesos(share.centavos)} on {formatDay(latest.paidOn)} ({latest.period}).
      </Body>
      <Label style={{ color: colors.green }}>
        {payments.length === 1 ? "1 payment" : `${payments.length} payments`} under SR code{" "}
        <Mono style={{ color: colors.green }}>{srCode}</Mono>
      </Label>
    </Panel>
  )
}

/** Every payment, grouped by semester, newest first. */
export function PaymentList({ payments }: { payments: Payment[] }) {
  return groupByPeriod(payments).map((g) => (
    <Section key={g.title} title={g.title}>
      <Group inset={16}>
        {g.items.map((p) => (
          <PaymentRow key={p.id} payment={p} />
        ))}
      </Group>
    </Section>
  ))
}

function PaymentRow({ payment: p }: { payment: Payment }) {
  const share = shareOf(p)
  const classPayment = p.groupSize > 1
  const when = [formatDay(p.paidOn), p.reference && `OR ${p.reference}`].filter(Boolean).join(" · ")
  return (
    <Row
      title={`${share.exact ? "" : "≈ "}${pesos(share.centavos)}`}
      subtitle={p.description}
      meta={
        <>
          <Label style={styles.when}>{when}</Label>
          {classPayment && (
            <Label style={styles.when}>
              Your share of {pesos(p.amountCentavos)} for {p.groupSize} students
            </Label>
          )}
          {(classPayment || p.eventName || p.receiptUrl) && (
            <Tags>
              {classPayment && <Tag label="Class payment" tone="navy" />}
              {p.eventName && <Tag label={p.eventName} tone="gold" />}
              {p.receiptUrl && <Tag label="Receipt" tone="green" />}
            </Tags>
          )}
        </>
      }
      accessibilityHint={p.receiptUrl ? "Opens the scanned receipt" : undefined}
      onPress={
        p.receiptUrl
          ? () => WebBrowser.openBrowserAsync(p.receiptUrl as string).catch(() => undefined)
          : undefined
      }
    />
  )
}

const styles = StyleSheet.create({
  summaryHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  when: { fontSize: 13, lineHeight: 18 },
})
