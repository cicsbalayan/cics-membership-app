import { router } from "expo-router"

import { Group, IconTile, Row, Tag, Tags } from "@/components/list"
import { ShirtIcon } from "@/components/tryon/icons"
import { useFlags } from "@/lib/flags"
import { useMembership } from "@/lib/membership"
import { colors } from "@/theme"

/** The way into virtual try-on from Home and Services. */
export function TryOnCard() {
  const { flags } = useFlags()
  const { membership } = useMembership()
  // Hidden until the council turns virtual try-on on.
  if (!flags.tryon.enabled) return null
  const member = membership?.status === "approved"
  return (
    <Group>
      <Row
        leading={
          <IconTile tone={member ? "navy" : "locked"}>
            <ShirtIcon size={20} color={member ? colors.navy : colors.faint} />
          </IconTile>
        }
        title="Virtual try-on"
        locked={!member}
        subtitle="See how clothes look on you from two photos"
        meta={
          <Tags>
            <Tag label={member ? "New" : "Members"} tone={member ? "gold" : "navy"} />
          </Tags>
        }
        onPress={() => router.push("/tryon")}
      />
    </Group>
  )
}
