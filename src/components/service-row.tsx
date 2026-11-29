import { router } from "expo-router"

import { IconTile, Row, Tag, Tags } from "@/components/list"
import { ServiceIcon } from "@/components/service-icon"
import { discountLabel, type Service } from "@/lib/services"
import { colors } from "@/theme"

/** One service in a Group: icon, title, summary and what's special about it. */
export function ServiceRow({ service }: { service: Service }) {
  const discount = discountLabel(service.pricing)
  const paused = service.status === "paused"
  const perk = service.kind === "perk"
  const links = service.linkCount ?? 0
  const tone = service.locked ? "locked" : perk ? "gold" : "navy"
  const tags = [
    discount && <Tag key="d" label={discount} tone="gold" />,
    links > 0 && <Tag key="l" label={`${links} ${links === 1 ? "link" : "links"}`} />,
    paused && <Tag key="p" label="Paused" tone="amber" />,
    service.locked && <Tag key="m" label="Members only" tone="navy" />,
  ].filter(Boolean)

  return (
    <Row
      leading={
        <IconTile tone={tone}>
          <ServiceIcon
            name={service.icon}
            size={20}
            color={service.locked ? colors.faint : perk ? colors.goldInk : colors.navy}
          />
        </IconTile>
      }
      title={service.title}
      subtitle={service.summary}
      meta={tags.length > 0 ? <Tags>{tags}</Tags> : null}
      locked={service.locked}
      accessibilityHint={service.locked ? "Members only" : undefined}
      onPress={() => router.push({ pathname: "/service/[id]", params: { id: service.id } })}
    />
  )
}
