import * as WebBrowser from "expo-web-browser"
import { useState } from "react"
import { ActivityIndicator, Pressable, Share, StyleSheet, Text, View } from "react-native"

import { Button } from "@/components/button"
import { Markdown } from "@/components/study/markdown"
import { Body, Label } from "@/components/text"
import type { Activity } from "@/lib/study/agent"
import { appName } from "@/lib/study/apps"
import type { ChatItem, Pending } from "@/lib/study/chat"
import type { Assignment } from "@/lib/study/classroom"
import { saveAsGoogleDoc } from "@/lib/study/docs"
import { useStudy } from "@/lib/study/store"
import { colors, fonts, radius, shadows } from "@/theme"

export function Bubble({ item, focus }: { item: ChatItem; focus: Assignment | null }) {
  if (item.role === "user") {
    return (
      <View style={styles.user}>
        <Text selectable style={styles.userText}>
          {item.text}
        </Text>
      </View>
    )
  }
  if (item.role === "error") {
    return (
      <View style={styles.error}>
        <Body style={{ color: colors.red, fontSize: 14.5 }}>{item.text}</Body>
      </View>
    )
  }
  return (
    <View style={styles.answer}>
      <Markdown text={item.text} />
      <AnswerActions text={item.text} model={item.model} focus={focus} />
    </View>
  )
}

/** Share, or save as a Google Doc to attach in Classroom. */
function AnswerActions({ text, model, focus }: { text: string; model?: string; focus: Assignment | null }) {
  const { composio } = useStudy()
  const [saving, setSaving] = useState(false)
  const [doc, setDoc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (!composio) return
    setSaving(true)
    setError(null)
    try {
      setDoc(await saveAsGoogleDoc(composio, focus ? focus.title : "Study helper answer", text))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the doc.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <View style={styles.actions}>
      <View style={styles.actionRow}>
        <Action label="Share" onPress={() => Share.share({ message: text }).catch(() => undefined)} />
        {composio &&
          (doc ? (
            <Action label="Open Google Doc" onPress={() => WebBrowser.openBrowserAsync(doc).catch(() => undefined)} />
          ) : (
            <Action label={saving ? "Saving…" : "Save as Google Doc"} onPress={saving ? undefined : save} />
          ))}
        {doc && focus?.link && (
          <Action label="Turn in on Classroom" onPress={() => WebBrowser.openBrowserAsync(focus.link!).catch(() => undefined)} />
        )}
      </View>
      {doc && focus && <Label>Saved to your Drive. In Classroom, tap Add or create, then Google Drive, pick the doc and turn it in.</Label>}
      {error && <Label style={{ color: colors.red }}>{error}</Label>}
      {model && <Label style={styles.model}>{model}</Label>}
    </View>
  )
}

function Action({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.action, pressed && { backgroundColor: colors.sunken }]}
    >
      <Label style={{ color: colors.navy, fontFamily: fonts.semibold }}>{label}</Label>
    </Pressable>
  )
}

/** What the helper is doing right now: searching, running a tool, waiting. */
export function ActivityList({ items, busy }: { items: Activity[]; busy: boolean }) {
  if (!busy) return null
  return (
    <View style={styles.activity}>
      <View style={styles.activityRow}>
        <ActivityIndicator size="small" color={colors.navy} />
        <Label style={{ color: colors.text }}>Working on it…</Label>
      </View>
      {items.map((a, i) => (
        <Label
          key={i}
          numberOfLines={2}
          style={{ color: a.tone === "error" ? colors.red : a.tone === "done" ? colors.green : colors.muted }}
        >
          {a.tone === "done" ? "Done: " : a.tone === "error" ? "" : "· "}
          {a.label}
        </Label>
      ))}
    </View>
  )
}

/** The helper is waiting for the student: an OK for a change, or an app to connect. */
export function PendingCard({ pending }: { pending: Pending }) {
  if (pending.kind === "connect") {
    return (
      <View style={styles.pending}>
        <Text style={styles.pendingTitle}>Connect {appName(pending.toolkit)}?</Text>
        {!!pending.reason && <Body style={{ fontSize: 14, color: colors.text }}>{pending.reason}</Body>}
        <View style={styles.pendingRow}>
          <View style={{ flex: 1 }}>
            <Button label="Not now" variant="secondary" onPress={() => pending.answer(false)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button label="Connect" onPress={() => pending.answer(true)} />
          </View>
        </View>
      </View>
    )
  }
  const args = JSON.stringify(pending.args, null, 1)
  return (
    <View style={styles.pending}>
      <Text style={styles.pendingTitle}>Allow this change?</Text>
      <Body style={{ fontSize: 14, color: colors.text }}>{pending.label}</Body>
      <Text style={styles.args} numberOfLines={8}>
        {args.length > 600 ? `${args.slice(0, 600)}…` : args}
      </Text>
      <View style={styles.pendingRow}>
        <View style={{ flex: 1 }}>
          <Button label="Don't allow" variant="secondary" onPress={() => pending.answer(false)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Allow" onPress={() => pending.answer(true)} />
        </View>
      </View>
    </View>
  )
}

export function Suggestions({ items, onPick }: { items: string[]; onPick: (text: string) => void }) {
  return (
    <View style={styles.suggestions}>
      {items.map((s) => (
        <Pressable
          key={s}
          accessibilityRole="button"
          onPress={() => onPick(s)}
          style={({ pressed }) => [styles.suggestion, pressed && { backgroundColor: colors.sunken }]}
        >
          <Body style={{ fontSize: 14.5, color: colors.text }}>{s}</Body>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  user: {
    alignSelf: "flex-end",
    maxWidth: "86%",
    backgroundColor: colors.navy,
    borderRadius: radius.lg,
    borderBottomRightRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.onNavy },
  answer: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    boxShadow: shadows.surface,
    padding: 14,
    gap: 10,
  },
  error: { backgroundColor: colors.redTint, borderRadius: radius.md, borderWidth: 1, borderColor: "#F2C8CF", padding: 12 },
  actions: { gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong, paddingTop: 8 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  action: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm },
  model: { fontSize: 11.5, color: colors.faint, fontFamily: fonts.mono },
  activity: { gap: 4, paddingHorizontal: 4 },
  activityRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  pending: {
    gap: 8,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: "#EEDDB0",
  },
  pendingTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  pendingRow: { flexDirection: "row", gap: 8 },
  args: { fontFamily: fonts.mono, fontSize: 12, color: colors.muted },
  suggestions: { gap: 8 },
  suggestion: {
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
})
