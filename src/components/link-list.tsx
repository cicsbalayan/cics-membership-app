import * as WebBrowser from "expo-web-browser"
import { useState } from "react"
import { StyleSheet, TextInput, View } from "react-native"

import { Group, Row, Section } from "@/components/list"
import { Body, Label } from "@/components/text"
import type { ServiceLink } from "@/lib/services"
import { colors, fonts, radius, shadows } from "@/theme"

/** Long lists, like every capstone, get a search box. */
const SEARCH_FROM = 8

/** A service's list of links, e.g. each capstone and its Drive folder. */
export function LinkList({ links }: { links: ServiceLink[] }) {
  const [query, setQuery] = useState("")
  const q = query.trim().toLowerCase()
  const shown = q ? links.filter((l) => `${l.title} ${l.note}`.toLowerCase().includes(q)) : links

  return (
    <Section
      title="Links"
      aside={<Label>{links.length === 1 ? "1 link" : `${links.length} links`}</Label>}
    >
      {links.length >= SEARCH_FROM && (
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search titles and notes"
          placeholderTextColor={colors.faint}
          selectionColor={colors.navy}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search links"
          style={styles.search}
        />
      )}
      {shown.length > 0 ? (
        <Group inset={16}>
          {shown.map((l, i) => (
            <Row
              key={`${i}-${l.url}`}
              title={l.title}
              subtitle={l.note || undefined}
              accessibilityHint="Opens in the browser"
              onPress={() => WebBrowser.openBrowserAsync(l.url).catch(() => undefined)}
            />
          ))}
        </Group>
      ) : (
        <View style={styles.none}>
          <Body style={{ fontSize: 14 }}>Nothing matches “{query.trim()}”.</Body>
        </View>
      )}
    </Section>
  )
}

const styles = StyleSheet.create({
  search: {
    height: 44,
    borderRadius: radius.md - 2,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.surface,
    boxShadow: shadows.well,
    paddingHorizontal: 14,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  none: { paddingVertical: 12, paddingHorizontal: 2 },
})
