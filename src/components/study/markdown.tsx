import * as WebBrowser from "expo-web-browser"
import type { ReactNode } from "react"
import { StyleSheet, Text, View } from "react-native"

import { colors, fonts, radius } from "@/theme"

/**
 * A small Markdown renderer for the helper's replies: headings, lists,
 * quotes, code blocks, tables (shown as monospace), bold, italic, inline
 * code and links. Text stays selectable so it can be copied.
 */
type Block =
  | { kind: "h"; level: number; text: string }
  | { kind: "p"; text: string }
  | { kind: "li"; ordered: string | null; depth: number; text: string }
  | { kind: "quote"; text: string }
  | { kind: "code"; text: string }
  | { kind: "table"; rows: string[][] }
  | { kind: "rule" }

function parse(md: string): Block[] {
  const lines = md.replace(/\r/g, "").split("\n")
  const blocks: Block[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") })
    para = []
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^\s*```/.test(line)) {
      flush()
      const code: string[] = []
      while (++i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i])
      blocks.push({ kind: "code", text: code.join("\n") })
      continue
    }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      flush()
      const rows: string[][] = []
      for (; i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i]); i++) {
        if (/^\s*\|[\s:|-]+\|\s*$/.test(lines[i])) continue
        rows.push(lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()))
      }
      i--
      blocks.push({ kind: "table", rows })
      continue
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line)
    const li = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(line)
    if (!line.trim()) flush()
    else if (h) {
      flush()
      blocks.push({ kind: "h", level: h[1].length, text: h[2] })
    } else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flush()
      blocks.push({ kind: "rule" })
    } else if (li) {
      flush()
      const ordered = /\d/.test(li[2]) ? li[2].replace(")", ".") : null
      blocks.push({ kind: "li", ordered, depth: Math.min(3, Math.floor(li[1].length / 2)), text: li[3] })
    } else if (/^\s*>/.test(line)) {
      flush()
      blocks.push({ kind: "quote", text: line.replace(/^\s*>\s?/, "") })
    } else para.push(line.trim())
  }
  flush()
  return blocks
}

/** Inline marks: **bold**, *italic* or _italic_, `code` and [links](url). */
function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*([^*]+)\*\*|__([^_]+)__|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_)/g
  let last = 0
  let m: RegExpExecArray | null
  let n = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const key = `${keyBase}-${n++}`
    if (m[2] || m[3]) out.push(<Text key={key} style={styles.bold}>{m[2] ?? m[3]}</Text>)
    else if (m[4]) out.push(<Text key={key} style={styles.code}>{m[4]}</Text>)
    else if (m[5]) {
      const url = m[6]
      out.push(
        <Text key={key} style={styles.link} onPress={() => WebBrowser.openBrowserAsync(url).catch(() => undefined)}>
          {m[5]}
        </Text>
      )
    } else out.push(<Text key={key} style={styles.italic}>{m[7] ?? m[8]}</Text>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text }: { text: string }) {
  const blocks = parse(text)
  return (
    <View style={styles.wrap}>
      {blocks.map((b, i) => {
        const key = `b${i}`
        switch (b.kind) {
          case "h":
            return (
              <Text key={key} selectable style={[styles.text, b.level <= 2 ? styles.h1 : styles.h3]}>
                {inline(b.text, key)}
              </Text>
            )
          case "li":
            return (
              <View key={key} style={[styles.li, { paddingLeft: b.depth * 16 }]}>
                <Text style={[styles.text, styles.bullet]}>{b.ordered ?? "•"}</Text>
                <Text selectable style={[styles.text, { flex: 1 }]}>
                  {inline(b.text, key)}
                </Text>
              </View>
            )
          case "quote":
            return (
              <View key={key} style={styles.quote}>
                <Text selectable style={[styles.text, { color: colors.muted }]}>
                  {inline(b.text, key)}
                </Text>
              </View>
            )
          case "code":
            return (
              <View key={key} style={styles.pre}>
                <Text selectable style={styles.preText}>
                  {b.text}
                </Text>
              </View>
            )
          case "table":
            return (
              <View key={key} style={styles.table}>
                {b.rows.map((row, r) => (
                  <View key={r} style={[styles.tr, r === 0 && styles.th]}>
                    {row.map((cell, c) => (
                      <Text key={c} selectable style={[styles.td, r === 0 && styles.bold]}>
                        {inline(cell, `${key}-${r}-${c}`)}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            )
          case "rule":
            return <View key={key} style={styles.rule} />
          default:
            return (
              <Text key={key} selectable style={styles.text}>
                {inline(b.text, key)}
              </Text>
            )
        }
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  text: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  h1: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, marginTop: 4 },
  h3: { fontFamily: fonts.semibold, fontSize: 15.5, lineHeight: 22, marginTop: 2 },
  bold: { fontFamily: fonts.semibold },
  italic: { fontStyle: "italic" },
  code: { fontFamily: fonts.mono, fontSize: 13.5, backgroundColor: colors.sunken },
  link: { color: colors.navy, textDecorationLine: "underline" },
  li: { flexDirection: "row", gap: 8 },
  bullet: { minWidth: 14, color: colors.muted },
  quote: { borderLeftWidth: 3, borderLeftColor: colors.lineStrong, paddingLeft: 10 },
  pre: {
    backgroundColor: colors.sunken,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 10,
  },
  preText: { fontFamily: fonts.mono, fontSize: 12.5, lineHeight: 18, color: colors.text },
  table: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, overflow: "hidden" },
  tr: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  th: { backgroundColor: colors.sunken, borderTopWidth: 0 },
  td: { flex: 1, padding: 8, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, color: colors.text },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong, marginVertical: 4 },
})
