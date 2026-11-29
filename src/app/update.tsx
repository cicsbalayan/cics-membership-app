import { useFocusEffect } from "expo-router"
import { useCallback } from "react"
import { Platform, StyleSheet, View } from "react-native"

import { DownloadIcon } from "@/components/icons"
import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading, Mono, Readout } from "@/components/text"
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
      <ScreenHeader kicker="App" title="Updates" />

      <HudPanel>
        <Readout>This phone</Readout>
        <View style={styles.row}>
          <Body>Version</Body>
          <Mono>
            {APP_VERSION} · build {BUILD_NUMBER || "dev"}
          </Mono>
        </View>
        <View style={styles.row}>
          <Body>Commit</Body>
          <Mono style={{ color: colors.muted }}>{BUILD_SHA}</Mono>
        </View>
      </HudPanel>

      {!UPDATES_ENABLED ? (
        <HudPanel accent={colors.violet}>
          <Body>
            This is a development build, so it doesn&apos;t check for updates. Builds
            from the app-latest release do.
          </Body>
        </HudPanel>
      ) : status === "checking" && !release ? (
        <HudPanel>
          <Readout>Checking for updates…</Readout>
        </HudPanel>
      ) : release ? (
        <HudPanel accent={colors.mint}>
          <View style={styles.title}>
            <DownloadIcon color={colors.mint} />
            <Heading>Update available</Heading>
          </View>
          <View style={styles.row}>
            <Body>New version</Body>
            <Mono style={{ color: colors.mint }}>
              {release.version || APP_VERSION} · build {release.build}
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
              <Readout style={{ fontSize: 10 }}>Downloading… {Math.round(progress * 100)}%</Readout>
            </View>
          )}
          {error && <Body style={{ color: colors.rose, fontSize: 14 }}>{error}</Body>}

          <NeonButton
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
        </HudPanel>
      ) : (
        <HudPanel>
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
          <NeonButton label="Check again" variant="outline" onPress={() => check(true)} />
        </HudPanel>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 10,
  },
  title: { flexDirection: "row", alignItems: "center", gap: 10 },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.line,
    overflow: "hidden",
  },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.mint },
})
