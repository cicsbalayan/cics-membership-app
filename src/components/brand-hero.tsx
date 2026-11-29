import { Image } from "expo-image"
import { StyleSheet, View } from "react-native"

import { Body, Label, Title } from "@/components/text"
import { colors, shadows } from "@/theme"

/** Icon, name and a line of copy for the sign-in and sign-up screens. */
export function BrandHero({ subtitle }: { subtitle: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconFrame}>
        <Image source={require("@/assets/images/icon.png")} style={styles.icon} />
      </View>
      <Label style={{ color: colors.navy }}>CICS Student Council, BatStateU TNEU Balayan</Label>
      <Title style={{ fontSize: 32, lineHeight: 38 }}>CICS Membership</Title>
      <Body>{subtitle}</Body>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginTop: 28, marginBottom: 8 },
  iconFrame: {
    width: 72,
    height: 72,
    borderRadius: 18,
    marginBottom: 14,
    boxShadow: shadows.idCard,
  },
  icon: { width: 72, height: 72, borderRadius: 18 },
})
