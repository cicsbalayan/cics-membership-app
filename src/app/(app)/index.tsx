import { Image } from "expo-image"
import { router, useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native"

import { BellIcon, CheckIcon, DownloadIcon, UserIcon } from "@/components/icons"
import { HudPanel } from "@/components/hud-panel"
import { MemberCard } from "@/components/member-card"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { StatusPill } from "@/components/status-pill"
import { Body, Heading, Readout, Title } from "@/components/text"
import { authClient } from "@/lib/auth-client"
import { formatDate, timeAgo, useMembership, type Membership } from "@/lib/membership"
import { kindLabels, useNotifications } from "@/lib/notifications"
import { formatSize, useAppUpdate } from "@/lib/updates"
import { colors, fonts, glow, space } from "@/theme"

export default function HomeScreen() {
  const { data: session } = authClient.useSession()
  const { membership, loading, error, savedAt, refresh } = useMembership()
  const notifications = useNotifications()
  const [refreshing, setRefreshing] = useState(false)

  // Pick up the council's decision whenever the student comes back here.
  const refreshInbox = notifications.refresh
  useFocusEffect(
    useCallback(() => {
      refresh()
      refreshInbox()
    }, [refresh, refreshInbox])
  )

  const firstName = session?.user.name.split(" ")[0] ?? "there"

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.cyan}
          colors={[colors.cyan]}
          onRefresh={async () => {
            setRefreshing(true)
            await Promise.all([refresh(), notifications.refresh()])
            setRefreshing(false)
          }}
        />
      }
    >
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <Image source={require("@/assets/images/icon.png")} style={styles.brandIcon} />
          <Readout style={{ color: colors.text }}>CICS · Membership</Readout>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              notifications.unread > 0
                ? `Notifications, ${notifications.unread} unread`
                : "Notifications"
            }
            hitSlop={10}
            onPress={() => router.push("/notifications")}
            style={styles.profile}
          >
            <BellIcon size={20} color={colors.cyan} />
            {notifications.unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {notifications.unread > 9 ? "9+" : notifications.unread}
                </Text>
              </View>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profile"
            hitSlop={10}
            onPress={() => router.push("/profile")}
            style={styles.profile}
          >
            <UserIcon size={20} color={colors.cyan} />
          </Pressable>
        </View>
      </View>

      <View style={{ gap: 6 }}>
        <Readout style={{ color: colors.cyan }}>Member console</Readout>
        <Title>Hi, {firstName}</Title>
        {savedAt && (
          <Readout style={{ color: colors.amber, fontSize: 10 }}>
            Saved {timeAgo(savedAt)} · refreshes when you&apos;re back online
          </Readout>
        )}
      </View>

      <UpdateBanner />

      {loading ? (
        <HudPanel>
          <Readout>Loading your membership…</Readout>
        </HudPanel>
      ) : error && !membership ? (
        <HudPanel accent={colors.rose}>
          <Heading>Can&apos;t load your membership</Heading>
          <Body>{error}</Body>
          <NeonButton label="Try again" variant="outline" onPress={refresh} />
        </HudPanel>
      ) : !membership ? (
        <NotMember />
      ) : membership.status === "pending" ? (
        <Pending membership={membership} />
      ) : membership.status === "rejected" ? (
        <Rejected membership={membership} />
      ) : (
        <Approved membership={membership} />
      )}

      <LatestNotice />
    </Screen>
  )
}

/** Shown on Android and iPhone builds from CI when a newer one is out. */
function UpdateBanner() {
  const { release, status } = useAppUpdate()
  if (!release || status === "current") return null
  const size = formatSize(release.size)
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push("/update")}
      style={styles.update}
    >
      <DownloadIcon color={colors.mint} />
      <View style={{ flex: 1 }}>
        <Text style={styles.updateTitle}>Update available</Text>
        <Body style={{ fontSize: 13, lineHeight: 18 }}>
          Build {release.build}
          {size ? ` · ${size}` : ""} · tap to {status === "downloading" ? "see progress" : "install"}
        </Body>
      </View>
    </Pressable>
  )
}

/** The newest council notification, so it's seen without opening the inbox. */
function LatestNotice() {
  const { items } = useNotifications()
  const latest = items[0]
  if (!latest) return null
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push("/notifications")}>
      <HudPanel accent={latest.read ? colors.violet : colors.cyan}>
        <View style={styles.noticeHead}>
          <Readout style={{ color: latest.read ? colors.muted : colors.cyan }}>
            Latest from the council
          </Readout>
          <Readout style={{ fontSize: 10, letterSpacing: 1 }}>{timeAgo(latest.createdAt)}</Readout>
        </View>
        <Heading style={{ fontSize: 17, lineHeight: 23 }}>{latest.title}</Heading>
        <Body style={{ fontSize: 14 }} numberOfLines={2}>
          {latest.body}
        </Body>
        <Readout style={{ fontSize: 10, color: colors.cyan }}>
          {kindLabels[latest.kind]} · open inbox
        </Readout>
      </HudPanel>
    </Pressable>
  )
}

function NotMember() {
  const steps = [
    ["Apply", "Fill in your SR code, year level and section."],
    ["Council review", "CICS Student Council officers check your details."],
    ["Digital ID", "Get your member number and a QR code you can show anywhere."],
  ] as const
  return (
    <>
      <HudPanel>
        <Readout>Membership status</Readout>
        <Heading style={{ fontSize: 24, lineHeight: 30 }}>
          You&apos;re not a member yet
        </Heading>
        <Body>
          Membership is open to every CICS student. Apply in a minute with your
          school details.
        </Body>
        <NeonButton label="Start application" onPress={() => router.push("/apply")} />
      </HudPanel>
      <HudPanel accent={colors.violet}>
        <Readout>How it works</Readout>
        {steps.map(([title, body], i) => (
          <View key={title} style={styles.step}>
            <View style={styles.stepNo}>
              <Readout style={{ color: colors.cyan, letterSpacing: 0 }}>0{i + 1}</Readout>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Heading style={{ fontSize: 16, lineHeight: 22 }}>{title}</Heading>
              <Body style={{ fontSize: 14 }}>{body}</Body>
            </View>
          </View>
        ))}
      </HudPanel>
    </>
  )
}

function Pending({ membership }: { membership: Membership }) {
  const track = [
    { label: "Submitted", done: true },
    { label: "Council review", done: false, active: true },
    { label: "Digital ID", done: false },
  ]
  return (
    <HudPanel accent={colors.amber}>
      <StatusPill status="pending" />
      <Heading style={{ fontSize: 24, lineHeight: 30 }}>Application under review</Heading>
      <Body>
        Submitted {formatDate(membership.submittedAt)}. You&apos;ll see your digital ID
        here as soon as the council approves it. Pull down to refresh.
      </Body>
      <View style={styles.track}>
        {track.map((t, i) => (
          <View key={t.label} style={styles.trackItem}>
            <View
              style={[
                styles.node,
                t.done && styles.nodeDone,
                t.active && [styles.nodeActive, glow(colors.amber, 10)],
              ]}
            >
              {t.done && <CheckIcon size={12} />}
            </View>
            <Readout style={[{ fontSize: 10, textAlign: "center" }, (t.done || t.active) && { color: colors.text }]}>
              {t.label}
            </Readout>
            {i < track.length - 1 && <View style={[styles.link, t.done && styles.linkDone]} />}
          </View>
        ))}
      </View>
      <Summary membership={membership} />
    </HudPanel>
  )
}

function Rejected({ membership }: { membership: Membership }) {
  return (
    <HudPanel accent={colors.rose}>
      <StatusPill status="rejected" />
      <Heading style={{ fontSize: 24, lineHeight: 30 }}>Your application needs changes</Heading>
      {membership.reviewNote && (
        <View style={styles.note}>
          <Readout style={{ color: colors.rose }}>Note from the council</Readout>
          <Body style={{ color: colors.text }}>{membership.reviewNote}</Body>
        </View>
      )}
      <NeonButton label="Fix and resubmit" onPress={() => router.push("/apply")} />
    </HudPanel>
  )
}

function Approved({ membership }: { membership: Membership }) {
  return (
    <>
      <Pressable onPress={() => router.push("/card")} accessibilityRole="button">
        <MemberCard membership={membership} compact />
      </Pressable>
      <NeonButton label="Open digital ID" onPress={() => router.push("/card")} />
      <HudPanel accent={colors.mint}>
        <StatusPill status="approved" />
        <Body>
          Welcome to CICS. Approved {membership.reviewedAt ? formatDate(membership.reviewedAt) : ""} for
          AY {membership.academicYear}. Show your digital ID&apos;s QR code when the council asks
          for proof of membership.
        </Body>
      </HudPanel>
    </>
  )
}

function Summary({ membership }: { membership: Membership }) {
  const rows = [
    ["Name", membership.fullName],
    ["SR code", membership.srCode],
    ["Year · Section", `${membership.yearLevel} · ${membership.section}`],
  ]
  return (
    <View style={styles.summary}>
      {rows.map(([k, v]) => (
        <View key={k} style={styles.summaryRow}>
          <Readout style={{ fontSize: 10 }}>{k}</Readout>
          <Body style={{ color: colors.text, fontSize: 14 }}>{v}</Body>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  actions: { flexDirection: "row", gap: 10 },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.rose,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.room,
  },
  badgeText: { color: "#fff", fontFamily: fonts.bold, fontSize: 10, lineHeight: 12 },
  update: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(62, 240, 166, 0.45)",
    backgroundColor: "rgba(62, 240, 166, 0.08)",
    padding: 14,
  },
  updateTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 15 },
  noticeHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brandIcon: { width: 30, height: 30, borderRadius: 8 },
  profile: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "rgba(92, 225, 255, 0.4)",
    backgroundColor: "rgba(92, 225, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  step: { flexDirection: "row", gap: space.md, alignItems: "flex-start" },
  stepNo: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  track: { flexDirection: "row", marginTop: 4 },
  trackItem: { flex: 1, alignItems: "center", gap: 8 },
  node: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.lineStrong,
    backgroundColor: colors.room,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  nodeDone: { backgroundColor: colors.mint, borderColor: colors.mint },
  nodeActive: { borderColor: colors.amber, backgroundColor: "rgba(255, 204, 102, 0.2)" },
  link: {
    position: "absolute",
    top: 10,
    left: "60%",
    right: "-40%",
    height: 2,
    backgroundColor: colors.lineStrong,
  },
  linkDone: { backgroundColor: colors.mint },
  note: {
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 95, 122, 0.35)",
    backgroundColor: "rgba(255, 95, 122, 0.08)",
    padding: 12,
  },
  summary: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 8 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
})
