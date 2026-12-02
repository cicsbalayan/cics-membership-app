import { useState } from "react"
import { Alert, StyleSheet, Text } from "react-native"

import { Button } from "@/components/button"
import { Field } from "@/components/field"
import { Group, Row, Section, Tag } from "@/components/list"
import { Panel } from "@/components/panel"
import { WaitingBanner } from "@/components/study/waiting-banner"
import { Body, Heading, Label } from "@/components/text"
import { STUDY_APPS } from "@/lib/study/apps"
import { accountFor } from "@/lib/study/composio"
import { useStudy } from "@/lib/study/store"
import { colors, fonts } from "@/theme"

/** Composio sign-in, then one-tap connections for school apps. */
export function AppsSetup() {
  const study = useStudy()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pasting, setPasting] = useState(false)
  const [key, setKey] = useState("")

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(label)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.")
    } finally {
      setBusy(null)
    }
  }

  if (!study.composio) {
    return (
      <Panel>
        <Heading>Connect your apps</Heading>
        <Body>
          Sign in with a free Composio account. Composio keeps your Google Classroom, Drive and other logins, so the
          helper can read your coursework and save answers to Docs. The helper finds the right tool for each request on
          its own.
        </Body>
        <WaitingBanner />
        {error && <Body style={{ color: colors.red }}>{error}</Body>}
        <Button
          label="Sign in with Composio"
          loading={busy === "signin"}
          disabled={!!study.waiting}
          onPress={() =>
            run("signin", async () => {
              const ok = await study.signInComposio()
              if (!ok) setError("Sign-in didn't finish. Try again.")
            })
          }
        />
        {pasting ? (
          <>
            <Field
              label="Composio API key"
              value={key}
              onChangeText={setKey}
              placeholder="uak_… or ak_…"
              autoCapitalize="none"
              autoCorrect={false}
              mono
            />
            <Button
              label="Use this key"
              variant="secondary"
              loading={busy === "key"}
              disabled={!key.trim()}
              onPress={() => run("key", async () => study.setComposio(await accountFor(key)))}
            />
          </>
        ) : (
          <Button label="I have an API key" variant="quiet" onPress={() => setPasting(true)} />
        )}
      </Panel>
    )
  }

  const account = [study.composio.email, study.composio.projectName].filter(Boolean).join(" · ")
  return (
    <Section title="Apps">
      {!!account && (
        <Label numberOfLines={1} style={{ paddingHorizontal: 2 }}>
          Composio: {account}
        </Label>
      )}
      <WaitingBanner />
      {(error || study.connectionsError) && <Body style={{ color: colors.red }}>{error ?? study.connectionsError}</Body>}
      <Group inset={16}>
        {STUDY_APPS.map((app) => {
          const connected = !!study.connections[app.slug]
          const waiting = study.waiting?.kind === "app" && study.waiting.toolkit === app.slug
          return (
            <Row
              key={app.slug}
              leading={<Text style={[styles.dot, { color: app.color }]}>●</Text>}
              title={app.name}
              subtitle={app.blurb}
              meta={connected ? <Tag label="Connected" tone="green" /> : waiting ? <Tag label="Waiting for sign-in" tone="amber" /> : undefined}
              onPress={() =>
                connected
                  ? Alert.alert(`Disconnect ${app.name}?`, "The helper won't be able to use it until you connect it again.", [
                      { text: "Cancel", style: "cancel" },
                      { text: "Disconnect", style: "destructive", onPress: () => run(app.slug, () => study.disconnectApp(app.slug)) },
                    ])
                  : run(app.slug, () => study.connectApp(app.slug))
              }
              accessibilityHint={connected ? "Disconnects this app" : "Opens the app's sign-in"}
            />
          )
        })}
      </Group>
      <Label>Tap a connected app to disconnect it. The helper can also ask you to connect other apps when it needs them.</Label>
      <Button
        label="Sign out of Composio"
        variant="quiet"
        onPress={() =>
          Alert.alert("Sign out of Composio?", "Your app connections stay in your Composio account.", [
            { text: "Cancel", style: "cancel" },
            { text: "Sign out", style: "destructive", onPress: () => study.setComposio(null) },
          ])
        }
      />
    </Section>
  )
}

const styles = StyleSheet.create({
  dot: { fontFamily: fonts.bold, fontSize: 18, width: 18, textAlign: "center" },
})
