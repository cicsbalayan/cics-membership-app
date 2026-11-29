import { router } from "expo-router"
import { Pressable, StyleSheet, View } from "react-native"

import { ChevronRight, LockIcon } from "@/components/icons"
import { ServiceIcon } from "@/components/service-icon"
import { Body, Heading, Readout } from "@/components/text"
import type { Service } from "@/lib/services"
import { colors, fonts } from "@/theme"

const kindLabels: Record<Service["kind"], string> = {
  info: "Perk",
  link: "Link",
  request: "Request",
}

export function ServiceCard({ service }: { service: Service }) {
  const dim = service.locked || service.status === "paused"
  const tone = service.locked ? colors.violet : service.status === "paused" ? colors.amber : colors.cyan

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={service.locked ? "Members only" : undefined}
      onPress={() => router.push({ pathname: "/service/[id]", params: { id: service.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <View style={[styles.icon, { borderColor: tone + "66", backgroundColor: tone + "14" }]}>
        <ServiceIcon name={service.icon} color={dim ? colors.muted : colors.cyan} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.tags}>
          <Tag label={kindLabels[service.kind]} color={colors.muted} />
          {service.audience === "members" && (
            <Tag label={service.locked ? "Members only" : "Member perk"} color={colors.violet} />
          )}
          {service.status === "paused" && <Tag label="Paused" color={colors.amber} />}
        </View>
        <Heading style={[styles.title, dim && { color: colors.muted }]}>{service.title}</Heading>
        <Body style={styles.summary} numberOfLines={2}>
          {service.summary}
        </Body>
      </View>
      {service.locked ? <LockIcon size={16} color={colors.violet} /> : <ChevronRight />}
    </Pressable>
  )
}

function Tag({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.tag, { borderColor: color + "66" }]}>
      <Readout style={{ color, fontSize: 9, letterSpacing: 1.2, fontFamily: fonts.semibold }}>
        {label}
      </Readout>
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    padding: 14,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  tag: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 5, paddingVertical: 1 },
  title: { fontSize: 16, lineHeight: 21 },
  summary: { fontSize: 13, lineHeight: 18 },
})
