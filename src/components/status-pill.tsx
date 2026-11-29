import { StyleSheet, Text, View } from "react-native"

import { fonts, statusColor, type StatusTone } from "@/theme"

const labels: Record<StatusTone, string> = {
  pending: "Under review",
  approved: "Active member",
  rejected: "Needs changes",
}

export function StatusPill({ status }: { status: StatusTone }) {
  const { ink, tint } = statusColor[status]
  return (
    <View style={[styles.pill, { backgroundColor: tint, borderColor: ink + "33" }]}>
      <View style={[styles.dot, { backgroundColor: ink }]} />
      <Text style={[styles.label, { color: ink }]}>{labels[status]}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
})
