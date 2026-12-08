import { Image } from "expo-image"
import { router, useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native"

import { Button } from "@/components/button"
import { CheckIcon, DownloadIcon, GridIcon, IdIcon, ReceiptIcon } from "@/components/icons"
import { Group, Row, Section } from "@/components/list"
import { MemberCard } from "@/components/member-card"
import { ApplyAction } from "@/components/members-only"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { StatusPill } from "@/components/status-pill"
import { StudyCard } from "@/components/study/study-card"
import { TryOnCard } from "@/components/tryon/tryon-card"
import { Body, Heading, Label, Title } from "@/components/text"
import { authClient } from "@/lib/auth-client"
import { formatDate, timeAgo, useMembership, yearLevelLabel, type Membership } from "@/lib/membership"
import { kindLabels, useNotifications } from "@/lib/notifications"
import { formatSize, useAppUpdate } from "@/lib/updates"
import { colors, fonts, space } from "@/theme"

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
  const line =
    membership?.status === "approved"
      ? `Your membership is active for AY ${membership.academicYear.replace("-", "–")}.`
      : membership?.status === "pending"
        ? "Your application is with the council."
        : "Welcome to the CICS Student Council."

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.navy}
          colors={[colors.navy]}
          onRefresh={async () => {
            setRefreshing(true)
            await Promise.all([refresh(), notifications.refresh()])
            setRefreshing(false)
          }}
        />
      }
    >
      <View style={styles.brand}>
        <Image source={require("@/assets/images/icon.png")} style={styles.brandIcon} />
        <Label style={{ color: colors.text }}>CICS Membership</Label>
      </View>

      <View style={{ gap: 4 }}>
        <Title>Hi, {firstName}</Title>
        <Body>{line}</Body>
        {savedAt && (
          <Label style={{ color: colors.amber }}>
            Saved {timeAgo(savedAt)}. It refreshes when you&apos;re back online.
          </Label>
        )}
      </View>

      <UpdateBanner />

      {loading ? (
        <Panel>
          <Label>Loading your membership…</Label>
        </Panel>
      ) : error && !membership ? (
        <Panel tone="danger">
          <Heading>Can&apos;t load your membership</Heading>
          <Body style={{ color: colors.text }}>{error}</Body>
          <Button label="Try again" variant="secondary" onPress={refresh} />
        </Panel>
      ) : !membership ? (
        <NotMember />
      ) : membership.status === "pending" ? (
        <Pending membership={membership} />
      ) : membership.status === "rejected" ? (
        <Rejected membership={membership} />
      ) : (
        <Approved membership={membership} />
      )}

      <StudyCard />
      <TryOnCard />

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
      style={({ pressed }) => [styles.update, pressed && { opacity: 0.85 }]}
    >
      <DownloadIcon color={colors.green} />
      <View style={{ flex: 1 }}>
        <Text style={styles.updateTitle}>Update available</Text>
        <Body style={{ fontSize: 13.5, lineHeight: 18, color: colors.text }}>
          Build {release.build}
          {size ? `, ${size}` : ""}. Tap to {status === "downloading" ? "see progress" : "install"}.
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
    <Section title="Latest from the council" aside={<Label>{timeAgo(latest.createdAt)}</Label>}>
      <Group inset={16}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Opens your inbox"
          onPress={() => router.push("/notifications")}
          style={({ pressed }) => [styles.notice, pressed && { backgroundColor: colors.sunken }]}
        >
          <View style={styles.noticeHead}>
            {!latest.read && <View style={styles.unread} />}
            <Label style={{ color: latest.read ? colors.muted : colors.navy }}>
              {kindLabels[latest.kind]}
            </Label>
          </View>
          <Heading>{latest.title}</Heading>
          <Body style={{ fontSize: 14.5, lineHeight: 21 }} numberOfLines={2}>
            {latest.body}
          </Body>
        </Pressable>
      </Group>
    </Section>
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
      <Panel>
        <Heading style={{ fontSize: 21, lineHeight: 27 }}>You&apos;re not a member yet</Heading>
        <Body>Membership is open to every CICS student. Apply in a minute with your school details.</Body>
        <ApplyAction />
      </Panel>
      <Section title="How membership works">
        <Group>
          {steps.map(([title, body], i) => (
            <Row
              key={title}
              leading={
                <View style={styles.stepNo}>
                  <Text style={styles.stepNoText}>{i + 1}</Text>
                </View>
              }
              title={title}
              subtitle={body}
            />
          ))}
        </Group>
      </Section>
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
    <Panel>
      <StatusPill status="pending" />
      <Heading style={{ fontSize: 21, lineHeight: 27 }}>Waiting for the council</Heading>
      <Body>
        Submitted {formatDate(membership.submittedAt)}. Your digital ID appears here as soon as the
        council approves it. Pull down to refresh.
      </Body>
      <View style={styles.track}>
        {track.map((t, i) => (
          <View key={t.label} style={styles.trackItem}>
            {i < track.length - 1 && <View style={[styles.link, t.done && styles.linkDone]} />}
            <View style={[styles.node, t.done && styles.nodeDone, t.active && styles.nodeActive]}>
              {t.done && <CheckIcon size={12} color={colors.onNavy} />}
            </View>
            <Label
              style={[{ fontSize: 12, textAlign: "center" }, (t.done || t.active) && { color: colors.text }]}
            >
              {t.label}
            </Label>
          </View>
        ))}
      </View>
      <Summary membership={membership} />
      <Button
        label="Check my payment"
        variant="secondary"
        icon={<ReceiptIcon size={18} color={colors.navy} />}
        onPress={() => router.push("/payments")}
      />
    </Panel>
  )
}

function Rejected({ membership }: { membership: Membership }) {
  return (
    <Panel>
      <StatusPill status="rejected" />
      <Heading style={{ fontSize: 21, lineHeight: 27 }}>Your application needs changes</Heading>
      {membership.reviewNote && (
        <Panel tone="danger" style={styles.note}>
          <Label style={{ color: colors.red }}>Note from the council</Label>
          <Body style={{ color: colors.text }}>{membership.reviewNote}</Body>
        </Panel>
      )}
      <ApplyAction label="Fix and resubmit" />
    </Panel>
  )
}

function Approved({ membership }: { membership: Membership }) {
  return (
    <>
      <Pressable
        onPress={() => router.push("/card")}
        accessibilityRole="button"
        accessibilityHint="Opens your digital ID"
        style={({ pressed }) => pressed && { transform: [{ scale: 0.99 }] }}
      >
        <MemberCard membership={membership} compact />
      </Pressable>
      <View style={styles.actions}>
        <View style={{ flex: 1 }}>
          <Button
            label="Show ID"
            icon={<IdIcon size={18} color={colors.onNavy} />}
            onPress={() => router.push("/card")}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label="Services"
            variant="secondary"
            icon={<GridIcon size={18} color={colors.navy} />}
            onPress={() => router.push("/services")}
          />
        </View>
      </View>
    </>
  )
}

function Summary({ membership }: { membership: Membership }) {
  const rows = [
    ["Name", membership.fullName],
    ["SR code", membership.srCode],
    ["Year and section", `${yearLevelLabel(membership.yearLevel)}, ${membership.section}`],
  ]
  return (
    <View style={styles.summary}>
      {rows.map(([k, v]) => (
        <View key={k} style={styles.summaryRow}>
          <Label>{k}</Label>
          <Body style={{ color: colors.text, fontSize: 14.5 }}>{v}</Body>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandIcon: { width: 28, height: 28, borderRadius: 7 },
  update: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#C7E5D8",
    backgroundColor: colors.greenTint,
    padding: 14,
  },
  updateTitle: { color: colors.green, fontFamily: fonts.semibold, fontSize: 15 },
  notice: { padding: 16, gap: 6 },
  noticeHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  unread: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.navy },
  actions: { flexDirection: "row", gap: space.md - 2 },
  stepNo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.navyTint,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNoText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.navy },
  track: { flexDirection: "row", marginTop: 6 },
  trackItem: { flex: 1, alignItems: "center", gap: 8 },
  node: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  nodeDone: { backgroundColor: colors.green, borderColor: colors.green },
  nodeActive: { borderColor: colors.amber, backgroundColor: colors.amberTint },
  link: {
    position: "absolute",
    top: 10,
    left: "50%",
    right: "-50%",
    height: 2,
    backgroundColor: colors.lineStrong,
  },
  linkDone: { backgroundColor: colors.green },
  note: { padding: 12, gap: 4, borderRadius: 10 },
  summary: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    paddingTop: 12,
    gap: 8,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
})
