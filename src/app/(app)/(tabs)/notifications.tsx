import { useFocusEffect } from "expo-router"
import * as Linking from "expo-linking"
import { useCallback, useEffect, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, View } from "react-native"

import { BellIcon } from "@/components/icons"
import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading, Readout } from "@/components/text"
import type { InboxItem } from "@/lib/inbox"
import { timeAgo } from "@/lib/membership"
import { kindLabels, useNotifications } from "@/lib/notifications"
import { colors, fonts, space } from "@/theme"

export default function NotificationsScreen() {
  const {
    items,
    unread,
    justRead,
    loading,
    error,
    savedAt,
    permitted,
    refresh,
    markAllRead,
    clearJustRead,
    requestPermission,
  } = useNotifications()
  const [refreshing, setRefreshing] = useState(false)
  const [focused, setFocused] = useState(false)

  // Load on every visit. Anything unread here gets marked read on the server
  // right away, but keeps its "new" look until the student leaves.
  useFocusEffect(
    useCallback(() => {
      setFocused(true)
      refresh()
      return () => {
        setFocused(false)
        clearJustRead()
      }
    }, [refresh, clearJustRead])
  )

  useEffect(() => {
    if (focused && unread > 0) markAllRead()
  }, [focused, unread, markAllRead])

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
      <ScreenHeader kicker="Inbox" title="Notifications" back={false} />

      {permitted === false && (
        <HudPanel accent={colors.amber}>
          <Heading style={{ fontSize: 17, lineHeight: 22 }}>Phone notifications are off</Heading>
          <Body style={{ fontSize: 14 }}>
            Turn them on to hear about announcements without opening the app.
          </Body>
          <NeonButton
            label="Turn on notifications"
            variant="outline"
            onPress={async () => {
              await requestPermission()
              // Android and iOS only ask once; after that it's in Settings.
              Linking.openSettings()
            }}
          />
        </HudPanel>
      )}

      {savedAt && (
        <Readout style={{ color: colors.amber }}>Saved {timeAgo(savedAt)}</Readout>
      )}

      {loading ? (
        <HudPanel>
          <Readout>Loading notifications…</Readout>
        </HudPanel>
      ) : error && items.length === 0 ? (
        <HudPanel accent={colors.rose}>
          <Heading>Can&apos;t load notifications</Heading>
          <Body>{error}</Body>
          <NeonButton label="Try again" variant="outline" onPress={refresh} />
        </HudPanel>
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <BellIcon size={28} color={colors.faint} />
          <Body style={{ textAlign: "center" }}>
            No notifications yet. Announcements and updates from the CICS Student
            Council show up here.
          </Body>
        </View>
      ) : (
        <View style={{ gap: space.md }}>
          {items.map((item) => (
            <NotificationCard key={item.id} item={item} isNew={!item.read || justRead.has(item.id)} />
          ))}
        </View>
      )}
    </Screen>
  )
}

const kindColor: Record<InboxItem["kind"], string> = {
  announcement: colors.cyan,
  update: colors.amber,
  membership: colors.mint,
}

function NotificationCard({ item, isNew }: { item: InboxItem; isNew: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const long = item.body.length > 220 || item.body.split("\n").length > 4
  const tone = kindColor[item.kind]

  return (
    <Pressable
      accessibilityRole={long ? "button" : undefined}
      accessibilityHint={long ? (expanded ? "Shows less" : "Shows the full message") : undefined}
      disabled={!long}
      onPress={() => setExpanded((v) => !v)}
      style={[styles.card, isNew && styles.cardNew]}
    >
      <View style={styles.tags}>
        <Tag label={kindLabels[item.kind]} color={tone} />
        {item.personal && <Tag label="Personal" color={colors.violet} />}
        <View style={{ flex: 1 }} />
        {isNew && <View style={styles.dot} accessibilityLabel="New" />}
        <Readout style={{ fontSize: 10, letterSpacing: 1 }}>{timeAgo(item.createdAt)}</Readout>
      </View>
      <Heading style={{ fontSize: 17, lineHeight: 23 }}>{item.title}</Heading>
      <Body style={{ fontSize: 14, lineHeight: 21 }} numberOfLines={expanded ? undefined : 4}>
        {item.body}
      </Body>
      {long && (
        <Readout style={{ color: colors.cyan, fontSize: 10 }}>
          {expanded ? "Show less" : "Read more"}
        </Readout>
      )}
    </Pressable>
  )
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.tag, { borderColor: color + "66", backgroundColor: color + "14" }]}>
      <Readout style={{ color, fontSize: 9.5, letterSpacing: 1.3, fontFamily: fonts.semibold }}>
        {label}
      </Readout>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    padding: 16,
  },
  cardNew: {
    borderColor: "rgba(92, 225, 255, 0.45)",
    backgroundColor: "rgba(20, 34, 72, 0.9)",
  },
  tags: { flexDirection: "row", alignItems: "center", gap: 6 },
  tag: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.cyan,
    marginRight: 2,
  },
  empty: { alignItems: "center", gap: 12, paddingVertical: 48, paddingHorizontal: 24 },
})
