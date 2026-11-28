import { Image } from "expo-image"
import { LinearGradient } from "expo-linear-gradient"
import { StyleSheet, Text, View } from "react-native"
import QRCode from "react-native-qrcode-svg"

import { Mono, Readout } from "@/components/text"
import { yearLevelLabel, type Membership } from "@/lib/membership"
import { colors, fonts, glow, radius } from "@/theme"

/** The digital member ID. The QR opens /verify/<code> on the admin site. */
export function MemberCard({
  membership,
  compact,
}: {
  membership: Membership
  compact?: boolean
}) {
  return (
    <View style={[styles.frame, glow(colors.cyan, 24)]}>
      <LinearGradient
        colors={[colors.cyan, colors.cobalt, colors.violet]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.border}
      >
        <LinearGradient
          colors={["#121c52", "#0a1036", "#120b38"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          {/* Scanlines */}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {Array.from({ length: 28 }, (_, i) => (
              <View key={i} style={[styles.scanline, { top: i * 14 }]} />
            ))}
          </View>

          <View style={styles.top}>
            <Image
              source={require("@/assets/images/icon.png")}
              style={styles.logo}
              contentFit="cover"
            />
            <View style={{ flex: 1 }}>
              <Readout style={{ color: colors.cyan }}>CICS Student Council</Readout>
              <Readout style={{ fontSize: 10, letterSpacing: 1.2 }}>
                BatStateU TNEU Balayan
              </Readout>
            </View>
            <Readout style={styles.ay}>AY {membership.academicYear}</Readout>
          </View>

          <View style={styles.middle}>
            <View style={{ flex: 1, gap: 10 }}>
              <View>
                <Readout style={{ fontSize: 10 }}>Member</Readout>
                <Text style={styles.name} numberOfLines={2}>
                  {membership.fullName}
                </Text>
              </View>
              <View>
                <Readout style={{ fontSize: 10 }}>Member no.</Readout>
                <Mono style={styles.memberNo}>{membership.memberNo ?? "—"}</Mono>
              </View>
              <View style={styles.metaRow}>
                <View>
                  <Readout style={{ fontSize: 10 }}>Program</Readout>
                  <Text style={styles.meta}>{membership.program}</Text>
                </View>
                <View>
                  <Readout style={{ fontSize: 10 }}>Year · Sec</Readout>
                  <Text style={styles.meta}>
                    {yearLevelLabel(membership.yearLevel).replace(" year", "")} · {membership.section}
                  </Text>
                </View>
              </View>
            </View>
            {!compact && membership.verifyUrl && (
              <View style={styles.qrBox}>
                <QRCode
                  value={membership.verifyUrl}
                  size={104}
                  color={colors.room}
                  backgroundColor="#ffffff"
                  ecl="M"
                />
              </View>
            )}
          </View>

          <View style={styles.bottom}>
            <Mono style={styles.sr}>SR {membership.srCode}</Mono>
            <View style={styles.activeChip}>
              <View style={styles.activeDot} />
              <Readout style={{ color: colors.mint, fontSize: 10 }}>Active</Readout>
            </View>
          </View>
        </LinearGradient>
      </LinearGradient>
    </View>
  )
}

const styles = StyleSheet.create({
  frame: { borderRadius: radius.lg + 2 },
  border: { borderRadius: radius.lg + 2, padding: 1.5 },
  card: { borderRadius: radius.lg, padding: 18, gap: 16, overflow: "hidden" },
  scanline: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(140, 170, 255, 0.05)",
  },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 34, height: 34, borderRadius: 9 },
  ay: { color: colors.text, fontSize: 10 },
  middle: { flexDirection: "row", gap: 14, alignItems: "center" },
  name: { fontFamily: fonts.black, fontSize: 22, lineHeight: 26, color: colors.text },
  memberNo: { fontFamily: fonts.monoBold, fontSize: 17, color: colors.cyan, letterSpacing: 0.6 },
  metaRow: { flexDirection: "row", gap: 22 },
  meta: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  qrBox: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    ...glow(colors.cyan, 14),
  },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 12,
  },
  sr: { fontSize: 13, color: colors.muted },
  activeChip: { flexDirection: "row", alignItems: "center", gap: 6 },
  activeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.mint, ...glow(colors.mint, 6) },
})
