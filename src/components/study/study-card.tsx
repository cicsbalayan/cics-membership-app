import { router } from "expo-router"

import { Group, IconTile, Row, Tag, Tags } from "@/components/list"
import { BookIcon } from "@/components/study/icons"
import { useFlags } from "@/lib/flags"
import { dueWithin, groupAssignments } from "@/lib/study/classroom"
import { useStudy } from "@/lib/study/store"
import { colors } from "@/theme"

/** The way into the study helper from Home and Services, with what's due. */
export function StudyCard() {
  const study = useStudy()
  const { flags } = useFlags()
  const groups = groupAssignments(study.classroom?.assignments ?? [])
  const thisWeek = dueWithin(groups, 7)
  const setUp = !!study.ai
  const subtitle = !setUp
    ? "Answer assignments with AI that can read your Google Classroom"
    : study.classroom
      ? thisWeek
        ? `${thisWeek} due this week. Tap to get help with them.`
        : "Nothing due this week. Ask the helper anything."
      : "Ask the helper, or connect Classroom to see what's due"
  // Hidden while the council has the study helper switched off.
  if (!flags.study.enabled) return null
  return (
    <Group>
      <Row
        leading={
          <IconTile tone="gold">
            <BookIcon size={20} color={colors.goldInk} />
          </IconTile>
        }
        title="Study helper"
        subtitle={subtitle}
        meta={
          groups.overdue.length > 0 || !setUp ? (
            <Tags>
              {!setUp && <Tag label="New" tone="gold" />}
              {groups.overdue.length > 0 && <Tag label={`${groups.overdue.length} missing`} tone="amber" />}
            </Tags>
          ) : undefined
        }
        onPress={() => router.push("/study")}
      />
    </Group>
  )
}
