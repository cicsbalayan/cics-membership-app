import { router } from "expo-router"

import { IconTile, Row, Tag, Tags } from "@/components/list"
import { BookIcon } from "@/components/study/icons"
import { dueLabel, stateLabel, type Assignment } from "@/lib/study/classroom"
import { colors } from "@/theme"

function tone(label: string) {
  if (label === "Missing") return "amber" as const
  if (label === "Turned in" || label.startsWith("Graded") || label === "Returned") return "green" as const
  return "navy" as const
}

/** One Classroom assignment in a list. Opens its page. */
export function AssignmentRow({ assignment: a }: { assignment: Assignment }) {
  const state = stateLabel(a)
  return (
    <Row
      leading={
        <IconTile tone={state === "Missing" ? "gold" : "navy"}>
          <BookIcon size={20} color={state === "Missing" ? colors.goldInk : colors.navy} />
        </IconTile>
      }
      title={a.title}
      subtitle={`${a.course} · ${dueLabel(a)}`}
      meta={
        <Tags>
          <Tag label={state} tone={tone(state)} />
          {a.late && state !== "Missing" && <Tag label="Late" tone="amber" />}
        </Tags>
      }
      onPress={() => router.push({ pathname: "/study/assignment/[id]", params: { id: a.id } })}
    />
  )
}
