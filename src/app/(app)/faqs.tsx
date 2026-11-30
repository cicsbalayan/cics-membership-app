import { useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { Pressable, RefreshControl, StyleSheet, TextInput, View } from "react-native"

import { Button } from "@/components/button"
import { ChevronRight, HelpIcon } from "@/components/icons"
import { Group, Section } from "@/components/list"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading, Label } from "@/components/text"
import { groupFaqs, useFaqs, type Faq } from "@/lib/faqs"
import { timeAgo } from "@/lib/membership"
import { colors, fonts, radius, shadows } from "@/theme"

export default function FaqsScreen() {
  const { faqs, loading, error, savedAt, refresh } = useFaqs()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  useFocusEffect(
    useCallback(() => {
      refresh()
    }, [refresh])
  )

  const q = query.trim().toLowerCase()
  const matches = (faqs ?? []).filter(
    (f) => !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
  )
  const groups = groupFaqs(matches)

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.navy}
          colors={[colors.navy]}
          onRefresh={async () => {
            setRefreshing(true)
            await refresh()
            setRefreshing(false)
          }}
        />
      }
    >
      <ScreenHeader title="Help & FAQs" subtitle="Answers from the CICS Student Council." />

      {loading && !faqs ? (
        <Panel>
          <Label>Loading…</Label>
        </Panel>
      ) : error && !faqs ? (
        <Panel tone="danger">
          <Heading>Can&apos;t load the FAQs</Heading>
          <Body style={{ color: colors.text }}>{error}</Body>
          <Button label="Try again" variant="secondary" onPress={refresh} />
        </Panel>
      ) : (faqs ?? []).length === 0 ? (
        <View style={styles.empty}>
          <HelpIcon size={28} color={colors.faint} />
          <Body style={{ textAlign: "center" }}>
            No questions yet. Ask a council officer, or send a request from the Services tab.
          </Body>
        </View>
      ) : (
        <>
          {savedAt && <Label style={{ color: colors.amber }}>Saved {timeAgo(savedAt)}</Label>}
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search questions"
            placeholderTextColor={colors.faint}
            selectionColor={colors.navy}
            returnKeyType="search"
            accessibilityLabel="Search questions"
            style={styles.search}
          />
          {groups.length === 0 ? (
            <Body>Nothing matches &quot;{query.trim()}&quot;.</Body>
          ) : (
            groups.map((g) => (
              <Section key={g.title} title={g.title}>
                <Group inset={16}>
                  {g.items.map((f) => (
                    <Question
                      key={f.id}
                      faq={f}
                      open={open === f.id || (!!q && matches.length <= 3)}
                      onToggle={() => setOpen((cur) => (cur === f.id ? null : f.id))}
                    />
                  ))}
                </Group>
              </Section>
            ))
          )}
        </>
      )}
    </Screen>
  )
}

function Question({ faq, open, onToggle }: { faq: Faq; open: boolean; onToggle: () => void }) {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => [styles.question, pressed && { backgroundColor: colors.sunken }]}
      >
        <Heading style={styles.questionText}>{faq.question}</Heading>
        <View style={{ transform: [{ rotate: open ? "90deg" : "0deg" }] }}>
          <ChevronRight />
        </View>
      </Pressable>
      {open && (
        <Body selectable style={styles.answer}>
          {faq.answer}
        </Body>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  empty: { alignItems: "center", gap: 12, paddingVertical: 48, paddingHorizontal: 24 },
  search: {
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    boxShadow: shadows.well,
    paddingHorizontal: 14,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  question: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 56,
  },
  questionText: { flex: 1, fontSize: 15.5, lineHeight: 21 },
  answer: { color: colors.text, fontSize: 15, lineHeight: 22, paddingHorizontal: 16, paddingBottom: 16, marginTop: -4 },
})
