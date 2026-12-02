import * as WebBrowser from "expo-web-browser"
import { useState } from "react"
import { Pressable, StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { Field } from "@/components/field"
import { Panel } from "@/components/panel"
import { ModelPicker } from "@/components/study/model-picker"
import { Body, Heading, Label } from "@/components/text"
import {
  detectProvider,
  listModels,
  makeConfig,
  maskKey,
  provider,
  PROVIDERS,
  type ModelInfo,
  type ProviderId,
} from "@/lib/study/providers"
import { useStudy } from "@/lib/study/store"
import { colors, fonts, radius } from "@/theme"

type Choice = ProviderId | "auto"

/** Paste any key: the provider is detected, the key checked and a model picked automatically. */
export function AiSetup() {
  const { ai, setAi } = useStudy()
  const [editing, setEditing] = useState(!ai)
  const [key, setKey] = useState("")
  const [choice, setChoice] = useState<Choice>("auto")
  const [baseUrl, setBaseUrl] = useState("")
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [models, setModels] = useState<ModelInfo[] | null>(null)

  async function check() {
    setBusy(true)
    setError(null)
    try {
      let id: ProviderId
      let found: ModelInfo[]
      if (choice === "auto") {
        const hit = await detectProvider(key)
        id = hit.id
        found = hit.models
      } else {
        id = choice
        found = await listModels(id, key.trim(), id === "custom" ? baseUrl : undefined)
      }
      const cfg = makeConfig(id, key, found, { baseUrl: id === "custom" ? baseUrl : undefined })
      if (!cfg) throw new Error("That key works, but it has no chat models.")
      await setAi(cfg)
      setModels(found)
      setEditing(false)
      setKey("")
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't check that key.")
    } finally {
      setBusy(false)
    }
  }

  async function loadModels() {
    if (!ai) return
    setBusy(true)
    setError(null)
    try {
      setModels(await listModels(ai.provider, ai.apiKey, ai.baseUrl))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the models.")
    } finally {
      setBusy(false)
    }
  }

  async function pick(id: string) {
    if (!ai || !models) return
    const cfg = makeConfig(ai.provider, ai.apiKey, models, { baseUrl: ai.baseUrl, model: id })
    if (cfg) await setAi(cfg)
  }

  if (ai && !editing) {
    return (
      <Panel>
        <Label>AI model</Label>
        <Heading>{provider(ai.provider).name}</Heading>
        <Body style={styles.mono}>{ai.model}</Body>
        <Label>
          Key {maskKey(ai.apiKey)}
          {ai.fallbacks.length ? ` · if busy: ${ai.fallbacks.join(", ")}` : ""}
        </Label>
        {error && <Body style={{ color: colors.red }}>{error}</Body>}
        {models ? (
          <ModelPicker models={models} current={ai.model} onPick={pick} />
        ) : (
          <Button label="Change model" variant="secondary" loading={busy} onPress={loadModels} />
        )}
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Button label="Change key" variant="quiet" onPress={() => setEditing(true)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Remove" variant="quiet" onPress={() => setAi(null)} />
          </View>
        </View>
      </Panel>
    )
  }

  const shown = PROVIDERS.filter((p) => p.featured || more)
  return (
    <Panel>
      <Heading>Connect an AI model</Heading>
      <Body>
        Paste an API key from any provider. The app works out which one it is, checks the key and picks a model that can
        use your apps.
      </Body>
      <Field
        label={choice === "custom" ? "API key (optional)" : "API key"}
        value={key}
        onChangeText={setKey}
        placeholder="AIza…, gsk_…, sk-or-…"
        autoCapitalize="none"
        autoCorrect={false}
        mono
        error={error ?? undefined}
      />
      <View style={styles.chips}>
        <Chip label="Detect automatically" on={choice === "auto"} onPress={() => setChoice("auto")} />
        {shown.map((p) => (
          <Chip key={p.id} label={p.name} on={choice === p.id} onPress={() => setChoice(p.id)} />
        ))}
        {!more && <Chip label="More…" on={false} onPress={() => setMore(true)} />}
      </View>
      {choice === "custom" && (
        <Field
          label="Base URL"
          value={baseUrl}
          onChangeText={setBaseUrl}
          placeholder="https://example.com/v1"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          hint="An OpenAI-compatible endpoint, such as a router on your own computer."
        />
      )}
      <Button
        label="Check and save"
        loading={busy}
        disabled={choice === "custom" ? !baseUrl.trim() : !key.trim()}
        onPress={check}
      />
      {ai && <Button label="Cancel" variant="quiet" onPress={() => setEditing(false)} />}
      <View style={{ gap: 6 }}>
        <Label style={{ color: colors.text }}>No key yet? These have free tiers:</Label>
        {PROVIDERS.filter((p) => p.featured).map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="link"
            onPress={() => WebBrowser.openBrowserAsync(p.keyPage).catch(() => undefined)}
            style={({ pressed }) => [styles.keyLink, pressed && { backgroundColor: colors.sunken }]}
          >
            <Body style={styles.keyName}>{p.name}</Body>
            <Label style={{ flex: 1 }}>{p.blurb}</Label>
            <Label style={{ color: colors.navy }}>Get key</Label>
          </Pressable>
        ))}
      </View>
    </Panel>
  )
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[styles.chip, on && styles.chipOn]}
    >
      <Label style={{ color: on ? colors.onNavy : colors.text }}>{label}</Label>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  mono: { fontFamily: fonts.mono, fontSize: 14, color: colors.text },
  row: { flexDirection: "row", gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navyLo },
  keyLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
  },
  keyName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
})
