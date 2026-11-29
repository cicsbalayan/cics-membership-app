import { useFocusEffect, useLocalSearchParams } from "expo-router"
import * as WebBrowser from "expo-web-browser"
import { useCallback } from "react"
import { StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { LinkList } from "@/components/link-list"
import { IconTile } from "@/components/list"
import { MembersOnly } from "@/components/members-only"
import { Panel } from "@/components/panel"
import { PriceList } from "@/components/price-list"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { RequestForm, RequestHistory } from "@/components/service-requests"
import { ServiceIcon } from "@/components/service-icon"
import { Body, Heading, Label } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { useService } from "@/lib/services"
import { colors } from "@/theme"

const kindLabels: Record<string, string> = {
  perk: "Member perk",
  info: "Resource",
  link: "Link",
  request: "Request desk",
}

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
        <ScreenHeader title="Services are paused" />
        <Panel tone="warning">
          <Body style={{ color: colors.text }}>{flags.services.message}</Body>
        </Panel>
      </Screen>
    )
  }

  if (!data) {
    return (
      <Screen>
        <ScreenHeader title={loading ? "Loading…" : "Not available"} />
        {!loading && (
          <Panel tone="danger">
            <Body style={{ color: colors.text }}>{error ?? "This service isn't available."}</Body>
            <Button label="Try again" variant="secondary" onPress={refresh} />
          </Panel>
        )}
      </Screen>
    )
  }

  const { service, requests } = data
  const paused = service.status === "paused"
  const perk = service.kind === "perk"
  const prices = service.pricing ? (
    <PriceList
      pricing={service.pricing}
      locked={service.locked}
      membersOnly={service.audience === "members"}
    />
  ) : null

  return (
    <Screen>
      <ScreenHeader title={service.title} />
      <View style={styles.lead}>
        <IconTile tone={perk ? "gold" : "navy"}>
          <ServiceIcon name={service.icon} size={20} color={perk ? colors.goldInk : colors.navy} />
        </IconTile>
        <View style={{ flex: 1, gap: 4 }}>
          <Label>{kindLabels[service.kind] ?? "Service"}</Label>
          <Body style={{ color: colors.text }}>{service.summary}</Body>
        </View>
      </View>

      {service.locked ? (
        <>
          {prices}
          {!!service.linkCount && (
            <Label>
              {service.linkCount} {service.linkCount === 1 ? "link" : "links"} inside, for members
            </Label>
          )}
          <MembersOnly feature={service.title} />
        </>
      ) : (
        <>
          {paused && (
            <Panel tone="warning">
              <Heading style={{ color: colors.amber }}>Paused for now</Heading>
              <Body style={{ color: colors.text, fontSize: 14.5 }}>
                The council switched this service off for now. Check back later.
              </Body>
            </Panel>
          )}

          {/* A request desk's instructions sit inside its form instead. */}
          {!!service.details && !(service.kind === "request" && !paused) && (
            <Panel>
              <Body style={{ color: colors.text, lineHeight: 23 }}>{service.details}</Body>
            </Panel>
          )}

          {prices}

          {!!service.links?.length && <LinkList links={service.links} />}

          {service.kind === "link" && service.url && (
            <Button
              label="Open link"
              onPress={() => WebBrowser.openBrowserAsync(service.url!).catch(() => undefined)}
            />
          )}

          {service.kind === "request" && (
            <>
              {!paused && <RequestForm intro={service.details ?? undefined} onSend={sendRequest} />}
              <RequestHistory requests={requests} />
            </>
          )}

          {(service.kind === "info" || perk) && !service.details && !prices && !service.linkCount && (
            <Body>Ask a council officer for details.</Body>
          )}
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  lead: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
})
