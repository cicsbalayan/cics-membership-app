import { router, useLocalSearchParams } from "expo-router"
import { useEffect, useRef, useState } from "react"
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { Button } from "@/components/button"
import { ChevronLeft } from "@/components/icons"
import { Panel } from "@/components/panel"
import { ActivityList, Bubble, PendingCard, Suggestions } from "@/components/study/chat-parts"
import { SendIcon, StopIcon } from "@/components/study/icons"
import { WaitingBanner } from "@/components/study/waiting-banner"
import { withStudyFlag } from "@/components/study/study-gate"
import { Body, Heading, Label } from "@/components/text"
import { useStudyChat } from "@/lib/study/chat"
import { provider } from "@/lib/study/providers"
import { useStudy } from "@/lib/study/store"
import { colors, fonts, radius, shadows, space } from "@/theme"

const ANSWER = "Answer this assignment for me. Read any attached files you can open first."

export default withStudyFlag(StudyChatScreen)

function StudyChatScreen() {
  const params = useLocalSearchParams<{ assignment?: string; ask?: string }>()
  const study = useStudy()
  const focus = study.classroom?.assignments.find((a) => a.id === params.assignment) ?? null
  const chat = useStudyChat(params.assignment ?? "general", focus)
  const [draft, setDraft] = useState("")
  const scroll = useRef<ScrollViewInstance>(null)
  const asked = useRef(false)

  // "Answer with AI" on an assignment starts the chat by itself, once.
  const { send, items } = chat
  useEffect(() => {
    if (params.ask === "1" && !asked.current && study.ai && focus && items.length === 0) {
      asked.current = true
      send(ANSWER)
    }
  }, [params.ask, study.ai, focus, items.length, send])

  const suggestions = focus
    ? [ANSWER, "Explain what this assignment is asking, simply.", "Make me a step-by-step plan to finish it."]
    : [
        "What's due this week, and what should I do first?",
        "Make me a study plan for the next 7 days.",
        "Summarise the newest announcements from my classes.",
      ]

  function submit(text: string) {
    if (!text.trim() || chat.busy) return
    chat.send(text)
    setDraft("")
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "left", "right", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={12}
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/study"))}
            style={styles.back}
          >
            <ChevronLeft size={20} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Heading numberOfLines={1}>{focus ? focus.title : "Study helper"}</Heading>
            <Label numberOfLines={1}>
              {study.ai ? `${provider(study.ai.provider).name} · ${study.ai.model}` : "No AI model yet"}
            </Label>
          </View>
          {items.length > 0 && (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={chat.clear}>
              <Label style={{ color: colors.navy }}>New chat</Label>
            </Pressable>
          )}
        </View>

        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
        >
          {!study.ai ? (
            <Panel tone="brand">
              <Heading>Pick an AI model first</Heading>
              <Body style={{ color: colors.text }}>
                Paste a key from Gemini, Groq, OpenCode, OpenRouter or another provider. Most have a free tier.
              </Body>
              <Button label="Open Study settings" onPress={() => router.push("/study/settings")} />
            </Panel>
          ) : items.length === 0 && !chat.busy ? (
            <View style={{ gap: space.md }}>
              <Body>
                {focus
                  ? "Ask about this assignment, or have the helper answer it. It can open your Classroom and Drive files."
                  : study.composio
                    ? "Ask anything about your classes. The helper can read Classroom, Drive, Docs, Gmail and more on its own."
                    : "Ask anything about your schoolwork. Sign in to Composio in Study settings so the helper can read your Classroom."}
              </Body>
              <Suggestions items={suggestions} onPick={submit} />
            </View>
          ) : null}
          {items.map((item) => (
            <Bubble key={item.id} item={item} focus={focus} />
          ))}
          <ActivityList items={chat.activity} busy={chat.busy} />
          <WaitingBanner />
          {chat.pending && <PendingCard pending={chat.pending} />}
        </ScrollView>

        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={focus ? "Ask about this assignment" : "Ask the study helper"}
            placeholderTextColor={colors.faint}
            multiline
            editable={!!study.ai}
            style={styles.input}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={chat.busy ? "Stop" : "Send"}
            disabled={!study.ai || (!chat.busy && !draft.trim())}
            onPress={() => (chat.busy ? chat.stop() : submit(draft))}
            style={({ pressed }) => [
              styles.send,
              { boxShadow: pressed ? shadows.primaryPressed : shadows.primary },
              (!study.ai || (!chat.busy && !draft.trim())) && { opacity: 0.45 },
            ]}
          >
            {chat.busy ? <StopIcon /> : <SendIcon />}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    boxShadow: shadows.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  list: { padding: space.lg, gap: space.md, paddingBottom: space.xl },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.lineStrong,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.sunken,
    paddingHorizontal: 12,
    paddingTop: 11,
    paddingBottom: 11,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15.5,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.navy,
    borderWidth: 1,
    borderColor: colors.navyLo,
    alignItems: "center",
    justifyContent: "center",
  },
})
