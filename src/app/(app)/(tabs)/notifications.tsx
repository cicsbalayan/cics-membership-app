import { useFocusEffect } from "expo-router"
import * as Linking from "expo-linking"
import { useCallback, useEffect, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { BellIcon } from "@/components/icons"
import { Group, Tag } from "@/components/list"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading, Label } from "@/components/text"
import type { InboxItem } from "@/lib/inbox"
import { timeAgo } from "@/lib/membership"
import { kindLabels, useNotifications } from "@/lib/notifications"
import { colors, fonts } from "@/theme"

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
      <ScreenHeader title="Inbox" back={false} />

      {permitted === false && (
        <Panel tone="warning">
          <Heading>Phone notifications are off</Heading>
          <Body style={{ color: colors.text, fontSize: 14.5 }}>
            Turn them on to hear about announcements without opening the app.
          </Body>
          <Button
            label="Turn on notifications"
            variant="secondary"
            onPress={async () => {
              await requestPermission()
              // Android and iOS only ask once; after that it's in Settings.
              Linking.openSettings()
            }}
          />
        </Panel>
      )}

      {savedAt && <Label style={{ color: colors.amber }}>Saved {timeAgo(savedAt)}</Label>}

      {loading ? (
        <Panel>
          <Label>Loading notifications…</Label>
        </Panel>
      ) : error && items.length === 0 ? (
        <Panel tone="danger">
          <Heading>Can&apos;t load notifications</Heading>
          <Body style={{ color: colors.text }}>{error}</Body>
          <Button label="Try again" variant="secondary" onPress={refresh} />
        </Panel>
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <BellIcon size={28} color={colors.faint} />
          <Body style={{ textAlign: "center" }}>
            No notifications yet. Announcements and replies from the CICS Student Council show up
            here.
          </Body>
        </View>
      ) : (
        <Group inset={16}>
          {items.map((item) => (
            <Message key={item.id} item={item} isNew={!item.read || justRead.has(item.id)} />
          ))}
        </Group>
      )}
    </Screen>
  )
}

function Message({ item, isNew }: { item: InboxItem; isNew: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const long = item.body.length > 220 || item.body.split("\n").length > 4

  return (
    <Pressable
      accessibilityRole={long ? "button" : undefined}
      accessibilityHint={long ? (expanded ? "Shows less" : "Shows the full message") : undefined}
      disabled={!long}
      onPress={() => setExpanded((v) => !v)}
      style={({ pressed }) => [styles.message, pressed && { backgroundColor: colors.sunken }]}
    >
      <View style={styles.meta}>
        {isNew && <View style={styles.dot} accessibilityLabel="New" />}
        <Label style={{ color: isNew ? colors.navy : colors.muted, flex: 1 }}>
          {kindLabels[item.kind]}
        </Label>
        <Label style={{ fontSize: 12 }}>{timeAgo(item.createdAt)}</Label>
      </View>
      <Heading style={!isNew && { fontFamily: fonts.medium }}>{item.title}</Heading>
      <Body style={{ fontSize: 14.5, lineHeight: 21 }} numberOfLines={expanded ? undefined : 4}>
        {item.body}
      </Body>
      {(item.personal || long) && (
        <View style={styles.foot}>
          {item.personal && <Tag label="Just for you" tone="gold" />}
          {long && (
            <Label style={{ color: colors.navy }}>{expanded ? "Show less" : "Read more"}</Label>
          )}
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  message: { padding: 16, gap: 5 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.navy },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  empty: { alignItems: "center", gap: 12, paddingVertical: 48, paddingHorizontal: 24 },
})
