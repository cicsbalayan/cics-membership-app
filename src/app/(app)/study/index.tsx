import { router } from "expo-router"
import { useState } from "react"
import { Pressable, RefreshControl, StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { CheckIcon } from "@/components/icons"
import { Group, IconTile, Row, Section } from "@/components/list"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { AssignmentRow } from "@/components/study/assignment-row"
import { GearIcon, PlugIcon, SparkIcon } from "@/components/study/icons"
import { WaitingBanner } from "@/components/study/waiting-banner"
import { withStudyFlag } from "@/components/study/study-gate"
import { Body, Heading, Label } from "@/components/text"
import { timeAgo } from "@/lib/membership"
import { groupAssignments } from "@/lib/study/classroom"
import { CLASSROOM, useStudy } from "@/lib/study/store"
import { colors, shadows } from "@/theme"

const DONE_SHOWN = 5

export default withStudyFlag(StudyScreen)

function StudyScreen() {
  const study = useStudy()
  const [showDone, setShowDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const hasClassroom = !!study.connections[CLASSROOM]
  const groups = groupAssignments(study.classroom?.assignments ?? [])

  const steps = [
    { done: !!study.ai, title: "Pick an AI model", body: "Gemini, Groq, OpenCode, OpenRouter or any other provider.", go: () => router.push("/study/settings") },
    { done: !!study.composio, title: "Sign in with Composio", body: "So the helper can use your apps.", go: () => router.push("/study/settings") },
    {
      done: hasClassroom,
      title: "Connect Google Classroom",
      body: "See your assignments and due dates here.",
      go: () => {
        if (!study.composio) return router.push("/study/settings")
        setError(null)
        study
          .connectApp(CLASSROOM)
          .then((ok) => {
            if (ok) return study.sync()
          })
          .catch((e: unknown) => setError(e instanceof Error ? e.message : "Couldn't connect."))
      },
    },
  ]
  const setupLeft = steps.filter((s) => !s.done).length

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={!!study.syncing}
          tintColor={colors.navy}
          colors={[colors.navy]}
          onRefresh={async () => {
            await study.refreshConnections()
            if (study.composio) await study.sync()
          }}
        />
      }
    >
      <ScreenHeader
        title="Study"
        subtitle="Your Classroom work, with an AI helper that can answer it and use your apps."
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Study settings"
            hitSlop={10}
            onPress={() => router.push("/study/settings")}
            style={({ pressed }) => [styles.gear, { boxShadow: pressed ? shadows.secondaryPressed : shadows.secondary }]}
          >
            <GearIcon size={20} />
          </Pressable>
        }
      />

      {study.ready && setupLeft > 0 && (
        <Section title={`Set up · ${3 - setupLeft} of 3 done`}>
          <Group>
            {steps.map((s) => (
              <Row
                key={s.title}
                leading={
                  <IconTile tone={s.done ? "green" : "neutral"}>
                    {s.done ? <CheckIcon color={colors.green} /> : <PlugIcon size={18} color={colors.muted} />}
                  </IconTile>
                }
                title={s.title}
                subtitle={s.body}
                onPress={s.done ? undefined : s.go}
              />
            ))}
          </Group>
          <WaitingBanner />
          {error && <Body style={{ color: colors.red }}>{error}</Body>}
        </Section>
      )}

      <Button
        label="Ask the study helper"
        icon={<SparkIcon size={18} color={colors.onNavy} />}
        disabled={!study.ai}
        onPress={() => router.push("/study/chat")}
      />

      {hasClassroom && (
        <>
          <View style={styles.syncRow}>
            <Label style={{ flex: 1 }}>
              {study.syncing
                ? `${study.syncing}…`
                : study.classroom
                  ? `Classroom synced ${timeAgo(study.classroom.syncedAt)}`
                  : "Not synced yet"}
            </Label>
            <Pressable accessibilityRole="button" hitSlop={10} disabled={!!study.syncing} onPress={study.sync}>
              <Label style={{ color: study.syncing ? colors.faint : colors.navy }}>Sync now</Label>
            </Pressable>
          </View>
          {study.syncError && (
            <Panel tone="danger">
              <Body style={{ color: colors.text }}>{study.syncError}</Body>
            </Panel>
          )}
          {!study.classroom && !study.syncing && (
            <Button label="Load my assignments" variant="secondary" onPress={study.sync} />
          )}
          {groups.overdue.length > 0 && (
            <Section title={`Missing · ${groups.overdue.length}`}>
              <Group>{groups.overdue.map((a) => <AssignmentRow key={a.id} assignment={a} />)}</Group>
            </Section>
          )}
          {groups.upcoming.length > 0 && (
            <Section title={`Due soon · ${groups.upcoming.length}`}>
              <Group>{groups.upcoming.map((a) => <AssignmentRow key={a.id} assignment={a} />)}</Group>
            </Section>
          )}
          {groups.undated.length > 0 && (
            <Section title={`No due date · ${groups.undated.length}`}>
              <Group>{groups.undated.map((a) => <AssignmentRow key={a.id} assignment={a} />)}</Group>
            </Section>
          )}
          {groups.done.length > 0 && (
            <Section
              title={`Done · ${groups.done.length}`}
              aside={
                groups.done.length > DONE_SHOWN ? (
                  <Pressable hitSlop={10} onPress={() => setShowDone((v) => !v)}>
                    <Label style={{ color: colors.navy }}>{showDone ? "Show less" : "Show all"}</Label>
                  </Pressable>
                ) : undefined
              }
            >
              <Group>
                {(showDone ? groups.done : groups.done.slice(0, DONE_SHOWN)).map((a) => (
                  <AssignmentRow key={a.id} assignment={a} />
                ))}
              </Group>
            </Section>
          )}
          {study.classroom && study.classroom.assignments.length === 0 && (
            <Panel>
              <Heading>No assignments</Heading>
              <Body>Nothing in your active Google Classroom classes yet.</Body>
            </Panel>
          )}
        </>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  gear: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  syncRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 2 },
})
