import * as WebBrowser from "expo-web-browser"
import { useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { RefreshControl, View } from "react-native"

import { ApplyAction } from "@/components/members-only"
import { Button } from "@/components/button"
import { PaymentList, PaymentSummary } from "@/components/payment-list"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading, Label } from "@/components/text"
import { timeAgo, useMembership } from "@/lib/membership"
import { usePayments } from "@/lib/payments"
import { colors } from "@/theme"

/**
 * Membership fees the council recorded under the student's SR code in
 * Project C.L.E.A.R, the public ledger.
 */
export default function PaymentsScreen() {
  const { membership } = useMembership()
  const { history, loading, error, savedAt, refresh } = usePayments()
  const [refreshing, setRefreshing] = useState(false)
  const canCheck = !!membership && membership.status !== "rejected"

  useFocusEffect(
    useCallback(() => {
      if (canCheck) refresh()
    }, [canCheck, refresh])
  )

  return (
    <Screen
      refreshControl={
        canCheck ? (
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
        ) : undefined
      }
    >
      <ScreenHeader
        title="Payment history"
        subtitle="Membership fees the council recorded for you in Project C.L.E.A.R."
      />

      {!canCheck ? (
        <Panel>
          <Heading>Apply first</Heading>
          <Body>
            Payments are matched by SR code, so they show up here once your membership application
            is on file.
          </Body>
          <ApplyAction label={membership ? "Fix and resubmit" : "Start application"} />
        </Panel>
      ) : loading && !history ? (
        <Panel>
          <Label>Loading…</Label>
        </Panel>
      ) : error || !history ? (
        <Panel tone="danger">
          <Heading>Can&apos;t load your payments</Heading>
          <Body style={{ color: colors.text }}>{error ?? "Try again in a bit."}</Body>
          <Button label="Try again" variant="secondary" onPress={refresh} />
        </Panel>
      ) : (
        <>
          {savedAt && <Label style={{ color: colors.amber }}>Saved {timeAgo(savedAt)}</Label>}
          <PaymentSummary payments={history.payments} srCode={history.srCode} />
          <PaymentList payments={history.payments} />
          {history.ledgerUrl && (
            <View style={{ gap: 8 }}>
              <Body style={{ fontSize: 14, textAlign: "center" }}>
                Every peso the council collects and spends is on the public ledger.
              </Body>
              <Button
                label="Open Project C.L.E.A.R"
                variant="secondary"
                onPress={() =>
                  WebBrowser.openBrowserAsync(history.ledgerUrl as string).catch(() => undefined)
                }
              />
            </View>
          )}
        </>
      )}
    </Screen>
  )
}
