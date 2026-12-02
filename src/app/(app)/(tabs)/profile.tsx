import { router } from "expo-router"
import { useState } from "react"
import { StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { DownloadIcon, HelpIcon, ReceiptIcon, UserIcon } from "@/components/icons"
import { Group, IconTile, Row, Section } from "@/components/list"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { StatusPill } from "@/components/status-pill"
import { Body, Label, Mono } from "@/components/text"
import { authClient } from "@/lib/auth-client"
import { clearCache } from "@/lib/cache"
import { API_URL, BUILD_NUMBER } from "@/lib/config"
import { forgetAccount } from "@/lib/inbox"
import { useMembership } from "@/lib/membership"
import { forgetStudySettings } from "@/lib/study/settings"
import { APP_VERSION, useAppUpdate } from "@/lib/updates"
import { colors } from "@/theme"

export default function ProfileScreen() {
  const { data: session } = authClient.useSession()
  const { membership } = useMembership()
  const { release } = useAppUpdate()
  const [signingOut, setSigningOut] = useState(false)

  return (
    <Screen>
      <ScreenHeader title="Profile" back={false} />

      <Group>
        <Row
          leading={
            <IconTile>
              <UserIcon size={20} color={colors.navy} />
            </IconTile>
          }
          title={session?.user.name ?? ""}
          subtitle={session?.user.email}
        />
      </Group>

      <Section title="Membership">
        <Group inset={16}>
          <View style={styles.line}>
            <Body style={{ color: colors.text }}>Status</Body>
            {membership ? (
              <StatusPill status={membership.status} style={{ alignSelf: "center" }} />
            ) : (
              <Body>Not applied</Body>
            )}
          </View>
          {membership?.memberNo && (
            <View style={styles.line}>
              <Body style={{ color: colors.text }}>Member no.</Body>
              <Mono style={{ color: colors.navy }}>{membership.memberNo}</Mono>
            </View>
          )}
          {membership && (
            <View style={styles.line}>
              <Body style={{ color: colors.text }}>SR code</Body>
              <Mono>{membership.srCode}</Mono>
            </View>
          )}
        </Group>
        {membership && membership.status !== "rejected" && (
          <Group>
            <Row
              leading={
                <IconTile tone="green">
                  <ReceiptIcon size={20} color={colors.green} />
                </IconTile>
              }
              title="Payment history"
              subtitle="Membership fees recorded in Project C.L.E.A.R"
              onPress={() => router.push("/payments")}
            />
          </Group>
        )}
      </Section>

      <Section title="Help">
        <Group>
          <Row
            leading={
              <IconTile>
                <HelpIcon size={20} color={colors.navy} />
              </IconTile>
            }
            title="Help & FAQs"
            subtitle="Answers to common questions from the council"
            onPress={() => router.push("/faqs")}
          />
        </Group>
      </Section>

      <Section title="App">
        <Group>
          <Row
            leading={
              <IconTile tone={release ? "gold" : "neutral"}>
                <DownloadIcon size={20} color={release ? colors.goldInk : colors.muted} />
              </IconTile>
            }
            title={release ? "Update available" : "Check for updates"}
            subtitle={release ? `Build ${release.build} is ready to install` : `You're on build ${BUILD_NUMBER || "dev"}`}
            onPress={() => router.push("/update")}
          />
        </Group>
      </Section>

      <Button
        label="Sign out"
        variant="danger"
        loading={signingOut}
        onPress={async () => {
          setSigningOut(true)
          // Saved data and background checks belong to this account only.
          clearCache()
          await forgetAccount().catch(() => undefined)
          if (session?.user.id) await forgetStudySettings(session.user.id)
          // The root layout switches back to sign-in once the session clears.
          await authClient.signOut()
        }}
      />

      <View style={{ gap: 2, alignItems: "center" }}>
        <Label style={{ fontSize: 12 }}>
          Version {APP_VERSION}, build {BUILD_NUMBER || "dev"}
        </Label>
        <Label style={{ fontSize: 12, color: colors.faint }}>{API_URL.replace(/^https?:\/\//, "")}</Label>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    minHeight: 52,
  },
})
