import * as Haptics from "expo-haptics"
import { router } from "expo-router"
import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { Field } from "@/components/field"
import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Readout } from "@/components/text"
import { useFlags } from "@/lib/flags"
import { useMembership } from "@/lib/membership"
import { colors, fonts, radius } from "@/theme"

type Errors = Partial<Record<"fullName" | "srCode" | "section" | "contactNumber", string>>

export default function ApplyScreen() {
  const { membership, submit } = useMembership()
  const { flags } = useFlags()
  // A rejected application comes back prefilled so the student only fixes what's wrong.
  const prev = membership?.status === "rejected" ? membership : null

  const [fullName, setFullName] = useState(prev?.fullName ?? "")
  const [srCode, setSrCode] = useState(prev?.srCode ?? "")
  const [yearLevel, setYearLevel] = useState(prev?.yearLevel ?? 1)
  const [section, setSection] = useState(prev?.section ?? "")
  const [contactNumber, setContactNumber] = useState(prev?.contactNumber ?? "")
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (membership && membership.status !== "rejected") {
    return (
      <Screen>
        <ScreenHeader kicker="Application" title="Already submitted" />
        <Body>
          {membership.status === "approved"
            ? "You're already a CICS member."
            : "Your application is with the council. You can't edit it while it's under review."}
        </Body>
      </Screen>
    )
  }

  if (!flags.applications.enabled) {
    return (
      <Screen>
        <ScreenHeader kicker="Application" title="Applications closed" />
        <HudPanel accent={colors.amber}>
          <Body style={{ color: colors.text }}>{flags.applications.message}</Body>
        </HudPanel>
      </Screen>
    )
  }

  function validate(): Errors {
    const e: Errors = {}
    if (fullName.trim().length < 3) e.fullName = "Enter your full name."
    if (!/^\d{2}-\d{5}$/.test(srCode.trim())) e.srCode = "Use your SR code, for example 23-12345."
    if (!section.trim()) e.section = "Enter your section."
    const phone = contactNumber.trim()
    if (phone && !/^(\+63|0)9\d{9}$/.test(phone))
      e.contactNumber = "Use an 11-digit mobile number, e.g. 09171234567."
    return e
  }

  async function onSubmit() {
    setFormError(null)
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return

    setLoading(true)
    try {
      await submit({
        fullName: fullName.trim(),
        srCode: srCode.trim(),
        yearLevel,
        section: section.trim(),
        contactNumber: contactNumber.trim() || undefined,
      })
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      router.dismissTo("/")
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Couldn't submit. Try again.")
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen>
      <ScreenHeader
        kicker={prev ? "Resubmit application" : "Membership application"}
        title="Your school details"
      />
      <Body>The council uses these to confirm you&apos;re a CICS student.</Body>

      <HudPanel>
        <Field
          label="Full name"
          placeholder="Juan Dela Cruz"
          value={fullName}
          onChangeText={setFullName}
          autoComplete="name"
          error={errors.fullName}
        />
        <Field
          label="SR code"
          placeholder="23-12345"
          value={srCode}
          onChangeText={setSrCode}
          keyboardType="numbers-and-punctuation"
          autoCapitalize="none"
          maxLength={8}
          mono
          error={errors.srCode}
        />

        <View style={{ gap: 7 }}>
          <Readout>Program</Readout>
          <View style={styles.program}>
            <Text style={styles.programText}>BSIT</Text>
            <Body style={{ fontSize: 13 }}>BS Information Technology</Body>
          </View>
        </View>

        <View style={{ gap: 7 }}>
          <Readout>Year level</Readout>
          <View style={styles.segment}>
            {[1, 2, 3, 4].map((y) => {
              const on = y === yearLevel
              return (
                <Pressable
                  key={y}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setYearLevel(y)}
                  style={[styles.segmentItem, on && styles.segmentOn]}
                >
                  <Text style={[styles.segmentText, on && { color: colors.ink }]}>
                    {["1st", "2nd", "3rd", "4th"][y - 1]}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        <Field
          label="Section"
          placeholder="e.g. 3101"
          value={section}
          onChangeText={setSection}
          autoCapitalize="characters"
          maxLength={20}
          error={errors.section}
        />
        <Field
          label="Mobile number (optional)"
          placeholder="09171234567"
          value={contactNumber}
          onChangeText={setContactNumber}
          keyboardType="phone-pad"
          autoComplete="tel"
          maxLength={13}
          mono
          error={errors.contactNumber}
        />

        {formError && <Body style={{ color: colors.rose }}>{formError}</Body>}
        <NeonButton
          label={prev ? "Resubmit application" : "Submit application"}
          onPress={onSubmit}
          loading={loading}
        />
      </HudPanel>
    </Screen>
  )
}

const styles = StyleSheet.create({
  program: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(92, 225, 255, 0.05)",
  },
  programText: { fontFamily: fonts.monoBold, color: colors.cyan, fontSize: 15 },
  segment: {
    flexDirection: "row",
    gap: 6,
    padding: 4,
    borderRadius: radius.sm + 4,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "rgba(6, 10, 24, 0.7)",
  },
  segmentItem: { flex: 1, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  segmentOn: { backgroundColor: colors.cyan },
  segmentText: { fontFamily: fonts.bold, fontSize: 15, color: colors.muted },
})
