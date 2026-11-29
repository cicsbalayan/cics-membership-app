import { Image } from "expo-image"
import { LinearGradient } from "expo-linear-gradient"
import { StyleSheet, Text, View } from "react-native"
import QRCode from "react-native-qrcode-svg"

import { yearLevelLabel, type Membership } from "@/lib/membership"
import { colors, fonts, shadows } from "@/theme"

/** ID-1 card proportions (85.6 × 54 mm), the size of a real school ID. */
const CARD_RATIO = 85.6 / 54

/**
 * The digital member ID, drawn as a laminated card: navy stock with a soft
 * diagonal sheen, a lit top edge and gold foil for the member number. The QR
 * opens /verify/<code> on the admin site.
 */
export function MemberCard({
  membership,
  compact,
}: {
  membership: Membership
  compact?: boolean
}) {
  const year = yearLevelLabel(membership.yearLevel).toLowerCase()
  return (
    <View
      style={styles.lift}
      accessible
      accessibilityLabel={`CICS member ID for ${membership.fullName}, member number ${membership.memberNo ?? "pending"}`}
    >
      <LinearGradient
        colors={["#2B3F90", "#1C2B6A", "#121C4C"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {/* Light catching the laminate. */}
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.09)", "rgba(255,255,255,0)"]}
          locations={[0.25, 0.42, 0.6]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.7 }}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.header}>
          <Image source={require("@/assets/images/icon.png")} style={styles.logo} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <Text style={styles.org}>CICS Student Council</Text>
            <Text style={styles.school}>BatStateU TNEU Balayan</Text>
          </View>
          <Text style={styles.ay}>{membership.academicYear.replace("-", "–")}</Text>
        </View>

        <View style={styles.main}>
          <View style={styles.identity}>
            <View>
              <Text style={styles.name} numberOfLines={2}>
                {membership.fullName}
              </Text>
              <Text style={styles.program}>
                {membership.program} · {year} · {membership.section}
              </Text>
            </View>
            <View style={styles.numbers}>
              <View>
                <Text style={styles.fieldLabel}>Member no.</Text>
                <Text style={styles.memberNo}>{membership.memberNo ?? "—"}</Text>
              </View>
              <View>
                <Text style={styles.fieldLabel}>SR code</Text>
                <Text style={styles.sr}>{membership.srCode}</Text>
              </View>
            </View>
          </View>

          <View style={styles.side}>
            {!compact && membership.verifyUrl ? (
              <View style={styles.qr}>
                <QRCode value={membership.verifyUrl} size={78} color={colors.text} backgroundColor="#ffffff" ecl="M" />
              </View>
            ) : (
              <View style={styles.seal}>
                <LinearGradient
                  colors={[colors.goldHi, colors.gold, colors.goldLo]}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.8, y: 1 }}
                  style={styles.sealFoil}
                >
                  <Text style={styles.sealText}>CICS</Text>
                </LinearGradient>
              </View>
            )}
            <View style={styles.active}>
              <View style={styles.activeDot} />
              <Text style={styles.activeText}>Active</Text>
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  )
}

const styles = StyleSheet.create({
  lift: { borderRadius: 16, boxShadow: shadows.idCard },
  card: {
    aspectRatio: CARD_RATIO,
    borderRadius: 16,
    padding: 16,
    paddingBottom: 14,
    justifyContent: "space-between",
    overflow: "hidden",
    boxShadow: "inset 0px 1px 0px rgba(255, 255, 255, 0.2), inset 0px -1px 0px rgba(0, 0, 0, 0.3)",
  },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  org: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 16, color: colors.onNavy },
  school: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 14, color: colors.onNavyMuted },
  ay: { fontFamily: fonts.mono, fontSize: 11, color: colors.onNavyMuted, alignSelf: "flex-start" },
  main: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  identity: { flex: 1, gap: 12 },
  name: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 24, color: colors.onNavy, letterSpacing: -0.2 },
  program: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 17, color: colors.onNavyMuted, marginTop: 2 },
  numbers: { flexDirection: "row", gap: 18 },
  fieldLabel: { fontFamily: fonts.regular, fontSize: 10.5, lineHeight: 13, color: colors.onNavyMuted },
  memberNo: { fontFamily: fonts.monoBold, fontSize: 14, lineHeight: 18, color: colors.goldHi, letterSpacing: 0.4 },
  sr: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 18, color: colors.onNavy, letterSpacing: 0.4 },
  side: { alignItems: "center", gap: 8 },
  qr: { padding: 5, borderRadius: 8, backgroundColor: "#ffffff" },
  seal: {
    width: 54,
    height: 54,
    borderRadius: 27,
    padding: 2,
    backgroundColor: "rgba(0, 0, 0, 0.18)",
  },
  sealFoil: {
    flex: 1,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "inset 0px 1px 1px rgba(255, 255, 255, 0.6), inset 0px -1px 2px rgba(80, 50, 0, 0.4)",
  },
  sealText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: "#5A3E04" },
  active: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#7BE0B6" },
  activeText: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: "#BDF0DA" },
})
