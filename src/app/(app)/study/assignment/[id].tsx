import * as WebBrowser from "expo-web-browser"
import { router, useLocalSearchParams } from "expo-router"
import { Text, View } from "react-native"

import { Button } from "@/components/button"
import { Group, Row, Tag, Tags } from "@/components/list"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { SparkIcon } from "@/components/study/icons"
import { withStudyFlag } from "@/components/study/study-gate"
import { Body, Heading, Label } from "@/components/text"
import { dueLabel, isDone, stateLabel } from "@/lib/study/classroom"
import { useStudy } from "@/lib/study/store"
import { colors, fonts } from "@/theme"

const KIND_LABEL = { drive: "Drive file", video: "YouTube", link: "Link", form: "Google Form" } as const

export default withStudyFlag(AssignmentScreen)

function AssignmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const study = useStudy()
  const a = study.classroom?.assignments.find((x) => x.id === id)

  if (!a) {
    return (
      <Screen>
        <ScreenHeader title="Assignment" />
        <Panel>
          <Heading>Not found</Heading>
          <Body>Sync Classroom again from the Study page; this assignment may have been removed.</Body>
        </Panel>
      </Screen>
    )
  }

  const state = stateLabel(a)
  const open = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => undefined)

  return (
    <Screen>
      <ScreenHeader title={a.title} subtitle={a.course} />
      <Tags>
        <Tag label={state} tone={state === "Missing" ? "amber" : isDone(a) ? "green" : "navy"} />
        <Tag label={dueLabel(a)} />
        {a.points ? <Tag label={`${a.points} points`} tone="gold" /> : null}
        {a.workType !== "ASSIGNMENT" && <Tag label={a.workType === "SHORT_ANSWER_QUESTION" ? "Short answer" : "Question"} />}
      </Tags>

      <View style={{ gap: 10 }}>
        <Button
          label="Answer with AI"
          icon={<SparkIcon size={18} color={colors.onNavy} />}
          disabled={!study.ai}
          onPress={() => router.push({ pathname: "/study/chat", params: { assignment: a.id, ask: "1" } })}
        />
        <Button
          label="Ask about it"
          variant="secondary"
          disabled={!study.ai}
          onPress={() => router.push({ pathname: "/study/chat", params: { assignment: a.id } })}
        />
        {!study.ai && <Label>Pick an AI model in Study settings first.</Label>}
      </View>

      <Panel>
        <Label>Instructions</Label>
        {a.description ? (
          <Text selectable style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text }}>
            {a.description}
          </Text>
        ) : (
          <Body>No written instructions. Check the attachments.</Body>
        )}
      </Panel>

      {a.materials.length > 0 && (
        <Group inset={16}>
          {a.materials.map((m, i) => (
            <Row
              key={`${m.url}-${i}`}
              title={m.title}
              subtitle={KIND_LABEL[m.kind]}
              onPress={m.url ? () => open(m.url) : undefined}
            />
          ))}
        </Group>
      )}

      {a.link && (
        <Panel tone="brand">
          <Body style={{ color: colors.text, fontSize: 14.5 }}>
            Google Classroom only lets you attach work and turn it in yourself. Save the helper&apos;s answer as a Google Doc,
            then attach it here.
          </Body>
          <Button label="Open in Classroom" variant="secondary" onPress={() => open(a.link!)} />
        </Panel>
      )}
    </Screen>
  )
}
