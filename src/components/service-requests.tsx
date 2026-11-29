import * as Haptics from "expo-haptics"
import { useState } from "react"
import { StyleSheet, TextInput, View } from "react-native"

import { Button } from "@/components/button"
import { Group, Section, Tag } from "@/components/list"
import { Panel } from "@/components/panel"
import { Body, Heading, Label } from "@/components/text"
import { timeAgo } from "@/lib/membership"
import { requestStatusLabels, type ServiceRequest } from "@/lib/services"
import { colors, fonts, radius, shadows } from "@/theme"

const MAX = 1000

/** Write a request to the council. Their reply arrives in the inbox. */
export function RequestForm({
  intro,
  onSend,
}: {
  /** The council's instructions for this desk. */
  intro?: string
  onSend: (message: string) => Promise<unknown>
}) {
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
    <Panel>
      <Heading>Send a request</Heading>
      {!!intro && <Body style={{ fontSize: 14.5, lineHeight: 21 }}>{intro}</Body>}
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
        accessibilityLabel="Your request"
        placeholder="What do you need? Include dates, quantities or anything the council should know."
        placeholderTextColor={colors.faint}
        selectionColor={colors.navy}
        textAlignVertical="top"
        style={[styles.input, focused && styles.focused, !!error && { borderColor: colors.red }]}
      />
      {error ? (
        <Body style={{ color: colors.red, fontSize: 13 }}>{error}</Body>
      ) : sent ? (
        <Body style={{ color: colors.green, fontSize: 13 }}>
          Sent. The council&apos;s reply will show up in your inbox.
        </Body>
      ) : (
        <Label style={{ fontSize: 12, alignSelf: "flex-end" }}>
          {message.length}/{MAX}
        </Label>
      )}
      <Button label="Send request" onPress={send} loading={sending} />
    </Panel>
  )
}

const tone: Record<ServiceRequest["status"], "navy" | "green" | "amber"> = {
  open: "navy",
  done: "green",
  declined: "amber",
}

export function RequestHistory({ requests }: { requests: ServiceRequest[] }) {
  if (requests.length === 0) return null
  return (
    <Section title="Your requests">
      <Group inset={16}>
        {requests.map((r) => (
          <View key={r.id} style={styles.item}>
            <View style={styles.itemHead}>
              <Tag label={requestStatusLabels[r.status]} tone={tone[r.status]} />
              <Label style={{ fontSize: 12 }}>{timeAgo(r.createdAt)}</Label>
            </View>
            <Body style={{ color: colors.text, fontSize: 15 }}>{r.message}</Body>
            {r.reply && (
              <View style={styles.reply}>
                <Label style={{ color: colors.text }}>Council reply</Label>
                <Body style={{ fontSize: 14.5 }}>{r.reply}</Body>
              </View>
            )}
          </View>
        ))}
      </Group>
    </Section>
  )
}

const styles = StyleSheet.create({
  input: {
    minHeight: 120,
    borderRadius: radius.md - 2,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    boxShadow: shadows.well,
    padding: 14,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
  },
  focused: { borderColor: colors.navy, boxShadow: shadows.focus },
  item: { gap: 8, padding: 16 },
  itemHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reply: {
    gap: 3,
    borderLeftWidth: 2,
    borderLeftColor: colors.lineStrong,
    paddingLeft: 12,
    marginTop: 2,
  },
})
