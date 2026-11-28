import { StyleSheet, Text, View } from "react-native"

import { colors, fonts, statusColor, type StatusTone } from "@/theme"

const labels: Record<StatusTone, string> = {
  pending: "Under review",
  approved: "Active member",
  rejected: "Needs changes",
}

export function StatusPill({ status }: { status: StatusTone }) {
  const tone = statusColor[status]
  return (
    <View style={[styles.pill, { borderColor: tone + "66", backgroundColor: tone + "18" }]}>
      <View style={[styles.dot, { backgroundColor: tone, shadowColor: tone }]} />
      <Text style={[styles.label, { color: tone }]}>{labels[status]}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 7,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: colors.text,
  },
})
