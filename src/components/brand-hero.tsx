import { Image } from "expo-image"
import { StyleSheet, View } from "react-native"

import { Body, Readout, Title } from "@/components/text"
import { colors, glow } from "@/theme"

/** Icon, name and a line of copy for the sign-in and sign-up screens. */
export function BrandHero({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.iconFrame, glow(colors.cyan, 26)]}>
        <Image source={require("@/assets/images/icon.png")} style={styles.icon} />
      </View>
      <View style={styles.kicker}>
        <View style={styles.dot} />
        <Readout style={{ color: colors.cyan }}>CICS Student Council</Readout>
      </View>
      <Title style={{ fontSize: 34, lineHeight: 38 }}>CICS{"\n"}Membership</Title>
      <Body>{subtitle}</Body>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 10, marginTop: 24, marginBottom: 8 },
  iconFrame: { width: 84, height: 84, borderRadius: 22, marginBottom: 14 },
  icon: { width: 84, height: 84, borderRadius: 22 },
  kicker: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.cyan, ...glow(colors.cyan, 6) },
})
