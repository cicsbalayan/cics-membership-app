import * as Haptics from "expo-haptics"
import { useState } from "react"
import { StyleSheet, TextInput, View } from "react-native"

import { HudPanel } from "@/components/hud-panel"
import { NeonButton } from "@/components/neon-button"
import { Body, Readout } from "@/components/text"
import { timeAgo } from "@/lib/membership"
import { requestStatusLabels, type ServiceRequest } from "@/lib/services"
import { colors, fonts, radius } from "@/theme"

const MAX = 1000

/** Write a request to the council. Their reply arrives in the inbox. */
export function RequestForm({ onSend }: { onSend: (message: string) => Promise<unknown> }) {
  const [message, setMessage] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const [focused, setFocused] = useState(false)

  async function send() {
    setError(null)
    if (message.trim().length < 5) return setError("Tell the council what you need.")
    setSending(true)
    try {
      await onSend(message.trim())
      setMessage("")
      setSent(true)
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send your request. Try again.")
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    } finally {
      setSending(false)
    }
  }

  return (
    <HudPanel>
      <Readout style={focused ? { color: colors.cyan } : undefined}>Your request</Readout>
      <TextInput
        value={message}
        onChangeText={(t) => {
          setMessage(t)
          setSent(false)
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        multiline
        maxLength={MAX}
        placeholder="What do you need? Include dates, quantities or anything the council should know."
        placeholderTextColor={colors.faint}
        selectionColor={colors.cyan}
        textAlignVertical="top"
        style={[styles.input, focused && styles.focused, !!error && { borderColor: colors.rose }]}
      />
      {error ? (
        <Body style={{ color: colors.rose, fontSize: 13 }}>{error}</Body>
      ) : sent ? (
        <Body style={{ color: colors.mint, fontSize: 13 }}>
          Sent. The council&apos;s reply will show up in your inbox.
        </Body>
      ) : (
        <Body style={{ fontSize: 12 }}>
          {message.length}/{MAX}
        </Body>
      )}
      <NeonButton label="Send request" onPress={send} loading={sending} />
    </HudPanel>
  )
}

const tone: Record<ServiceRequest["status"], string> = {
  open: colors.cyan,
  done: colors.mint,
  declined: colors.rose,
}

export function RequestHistory({ requests }: { requests: ServiceRequest[] }) {
  if (requests.length === 0) return null
  return (
    <View style={{ gap: 10 }}>
      <Readout>Your requests</Readout>
      {requests.map((r) => (
        <View key={r.id} style={styles.item}>
          <View style={styles.itemHead}>
            <View style={[styles.status, { borderColor: tone[r.status] + "66" }]}>
              <Readout style={{ color: tone[r.status], fontSize: 9.5, letterSpacing: 1.2 }}>
                {requestStatusLabels[r.status]}
              </Readout>
            </View>
            <Readout style={{ fontSize: 10, letterSpacing: 1 }}>{timeAgo(r.createdAt)}</Readout>
          </View>
          <Body style={{ color: colors.text, fontSize: 14 }}>{r.message}</Body>
          {r.reply && (
            <View style={styles.reply}>
              <Readout style={{ fontSize: 10, color: tone[r.status] }}>Council reply</Readout>
              <Body style={{ fontSize: 14 }}>{r.reply}</Body>
            </View>
          )}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  input: {
    minHeight: 120,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: "rgba(6, 10, 24, 0.7)",
    padding: 14,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  focused: { borderColor: colors.cyan, backgroundColor: "rgba(92, 225, 255, 0.05)" },
  item: {
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    padding: 14,
  },
  itemHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  status: { borderWidth: 1, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  reply: { gap: 4, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
})
