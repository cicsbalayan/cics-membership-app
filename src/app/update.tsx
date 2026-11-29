import { useFocusEffect } from "expo-router"
import { useCallback } from "react"
import { Platform, StyleSheet, View } from "react-native"

import { DownloadIcon } from "@/components/icons"
import { Button } from "@/components/button"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading, Label, Mono } from "@/components/text"
import { BUILD_NUMBER, BUILD_SHA } from "@/lib/config"
import { formatDate } from "@/lib/membership"
import { APP_VERSION, UPDATES_ENABLED, formatSize, useAppUpdate } from "@/lib/updates"
import { colors } from "@/theme"

export default function UpdateScreen() {
  const { status, release, progress, error, check, install } = useAppUpdate()

  useFocusEffect(
    useCallback(() => {
      check(true)
    }, [check])
  )

  const android = Platform.OS === "android"
  const busy = status === "downloading" || status === "installing"
  const size = formatSize(release?.size ?? 0)

  return (
    <Screen>
      <ScreenHeader title="App updates" />

      <Panel>
        <Label style={{ color: colors.text }}>This phone</Label>
        <View style={styles.row}>
          <Body>Version</Body>
          <Mono>
            {APP_VERSION}, build {BUILD_NUMBER || "dev"}
          </Mono>
        </View>
        <View style={styles.row}>
          <Body>Commit</Body>
          <Mono style={{ color: colors.muted }}>{BUILD_SHA}</Mono>
        </View>
      </Panel>

      {!UPDATES_ENABLED ? (
        <Panel tone="brand">
          <Body>
            This is a development build, so it doesn&apos;t check for updates. Builds
            from the app-latest release do.
          </Body>
        </Panel>
      ) : status === "checking" && !release ? (
        <Panel>
          <Label>Checking for updates…</Label>
        </Panel>
      ) : release ? (
        <Panel>
          <View style={styles.title}>
            <DownloadIcon color={colors.green} />
            <Heading>Update available</Heading>
          </View>
          <View style={styles.row}>
            <Body>New version</Body>
            <Mono style={{ color: colors.green }}>
              {release.version || APP_VERSION}, build {release.build}
            </Mono>
          </View>
          {release.publishedAt ? (
            <View style={styles.row}>
              <Body>Released</Body>
              <Mono>{formatDate(release.publishedAt)}</Mono>
            </View>
          ) : null}
          {size ? (
            <View style={styles.row}>
              <Body>Download</Body>
              <Mono>{size}</Mono>
            </View>
          ) : null}

          {status === "downloading" && (
            <View style={{ gap: 6 }}>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              <Label>Downloading… {Math.round(progress * 100)}%</Label>
            </View>
          )}
          {error && <Body style={{ color: colors.red, fontSize: 14 }}>{error}</Body>}

          <Button
            label={
              android
                ? status === "installing"
                  ? "Opening installer…"
                  : `Download and install${size ? ` (${size})` : ""}`
                : "Open download page"
            }
            loading={busy}
            onPress={install}
          />
          <Body style={{ fontSize: 13, lineHeight: 19 }}>
            {android
              ? "Android asks you to confirm the install. The first time, it may also ask you to allow installs from CICS Membership: tap Settings, turn it on, then go back. You stay signed in."
              : "iPhones can't update sideloaded apps by themselves. Download the new IPA and install it with AltStore or Sideloadly, like the first time."}
          </Body>
        </Panel>
      ) : (
        <Panel>
          <Heading style={{ fontSize: 18 }}>
            {status === "error" ? "Couldn't check for updates" : "You're up to date"}
          </Heading>
          {error ? (
            <Body style={{ fontSize: 14 }}>{error}</Body>
          ) : (
            <Body style={{ fontSize: 14 }}>
              The app checks by itself and lets you know when a new version is out.
            </Body>
          )}
          <Button label="Check again" variant="secondary" onPress={() => check(true)} />
        </Panel>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    paddingTop: 10,
  },
  title: { flexDirection: "row", alignItems: "center", gap: 10 },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.line,
    overflow: "hidden",
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.green },
})
