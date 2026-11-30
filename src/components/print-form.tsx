import * as Haptics from "expo-haptics"
import { useEffect, useState } from "react"
import { StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { Field } from "@/components/field"
import { Panel } from "@/components/panel"
import { OptionPicker, Stepper } from "@/components/print-controls"
import { QuoteCard } from "@/components/print-quote"
import { Body, Heading, Label } from "@/components/text"
import {
  clockTime,
  fileSize,
  pickPrintFile,
  uploadPrintFile,
  type PickedFile,
  type UploadedFile,
} from "@/lib/print"
import { PAGE_RANGE_MAX, PRINT_MAX_COPIES, countRange, quotePrint } from "@/lib/print-pricing"
import { peso, type PrintOrder, type ServicePricing } from "@/lib/services"
import { colors, radius } from "@/theme"

type Upload =
  | { state: "idle" }
  | { state: "uploading"; file: PickedFile; progress: number }
  | { state: "done"; file: PickedFile; uploaded: UploadedFile }
  | { state: "failed"; file: PickedFile | null; error: string }

/** Pick a file, choose how to print it, see the total, send it to the council. */
export function PrintForm({
  pricing,
  member,
  intro,
  onSend,
}: {
  pricing: ServicePricing
  member: boolean
  intro?: string
  onSend: (order: PrintOrder) => Promise<unknown>
}) {
  const [upload, setUpload] = useState<Upload>({ state: "idle" })
  const [option, setOption] = useState(0)
  const [copies, setCopies] = useState(1)
  const [pageRange, setPageRange] = useState("")
  const [note, setNote] = useState("")
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(null)
  // One token per upload; setting it stops that upload between pieces.
  const [uploads] = useState(() => new Set<{ current: boolean }>())

  // Stop uploading if the student leaves the screen.
  useEffect(
    () => () => {
      uploads.forEach((t) => (t.current = true))
    },
    [uploads]
  )

  async function start(file: PickedFile) {
    uploads.forEach((t) => (t.current = true))
    uploads.clear()
    const token = { current: false }
    uploads.add(token)
    setMessage(null)
    setUpload({ state: "uploading", file, progress: 0 })
    try {
      const uploaded = await uploadPrintFile(file, (p) => setUpload({ state: "uploading", file, progress: p }), token)
      if (uploaded && !token.current) {
        setUpload({ state: "done", file, uploaded })
        setPageRange("")
      }
    } catch (e) {
      if (!token.current) {
        setUpload({ state: "failed", file, error: e instanceof Error ? e.message : "Couldn't upload the file." })
      }
    }
  }

  async function choose() {
    try {
      const file = await pickPrintFile()
      if (file) await start(file)
    } catch (e) {
      setUpload({ state: "failed", file: null, error: e instanceof Error ? e.message : "Couldn't open that file." })
    }
  }

  const rate = pricing.rates[Math.min(option, pricing.rates.length - 1)]
  const uploaded = upload.state === "done" ? upload.uploaded : null
  const range = uploaded ? countRange(pageRange, uploaded.pages) : null
  const quote = uploaded && range?.ok ? quotePrint({ rate, pages: range.pages, copies, member }) : null
  const memberQuote = quote && !member ? quotePrint({ rate, pages: quote.pages, copies, member: true }) : null

  async function send() {
    if (!uploaded || !quote) return
    setSending(true)
    setMessage(null)
    try {
      await onSend({ fileId: uploaded.id, option: rate.label, copies, pageRange: pageRange.trim(), note: note.trim() })
      setUpload({ state: "idle" })
      setCopies(1)
      setPageRange("")
      setNote("")
      setMessage({ tone: "ok", text: "Sent. You'll get a notification when it's ready for pickup." })
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof Error ? e.message : "Couldn't send it. Try again." })
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    } finally {
      setSending(false)
    }
  }

  return (
    <Panel>
      <Heading>Send a file to print</Heading>
      {!!intro && <Body style={{ fontSize: 14.5, lineHeight: 21 }}>{intro}</Body>}

      {upload.state === "idle" || (upload.state === "failed" && !upload.file) ? (
        <>
          <Button label="Choose a PDF or photo" variant="secondary" onPress={choose} />
          <Label style={{ fontSize: 12.5 }}>
            PDF, JPG or PNG up to 20 MB. Save Word files as PDF first. Files are deleted after an hour.
          </Label>
        </>
      ) : (
        <View style={styles.file}>
          <Body style={{ color: colors.text, fontSize: 15 }} numberOfLines={2}>
            {upload.file?.name}
          </Body>
          {upload.state === "uploading" && (
            <>
              <View style={styles.track}>
                <View style={[styles.bar, { width: `${Math.round(upload.progress * 100)}%` }]} />
              </View>
              <Label style={{ fontSize: 12.5 }}>
                Uploading {fileSize(upload.file.size)} · {Math.round(upload.progress * 100)}%
              </Label>
            </>
          )}
          {upload.state === "done" && (
            <Label style={{ fontSize: 12.5 }}>
              {upload.uploaded.pages} {upload.uploaded.pages === 1 ? "page" : "pages"} · {fileSize(upload.file.size)} · kept
              until {clockTime(upload.uploaded.expiresAt)}
            </Label>
          )}
          {upload.state === "failed" && <Body style={{ color: colors.red, fontSize: 13.5 }}>{upload.error}</Body>}
          <View style={styles.fileActions}>
            {upload.state === "failed" && upload.file && (
              <Button label="Try again" variant="secondary" onPress={() => start(upload.file!)} />
            )}
            <Button label="Choose another file" variant="quiet" onPress={choose} />
          </View>
        </View>
      )}

      {upload.state !== "idle" && (
        <>
          <OptionPicker rates={pricing.rates} unit={pricing.unit} member={member} value={option} onChange={setOption} />
          <Stepper label="Copies" value={copies} min={1} max={PRINT_MAX_COPIES} onChange={setCopies} />
          <Field
            label="Pages to print"
            value={pageRange}
            onChangeText={setPageRange}
            maxLength={PAGE_RANGE_MAX}
            placeholder={uploaded ? `All ${uploaded.pages} pages` : "All pages"}
            hint="Leave empty for every page, or write a range like 1-3, 5."
            error={range && !range.ok ? range.error : undefined}
            keyboardType="numbers-and-punctuation"
            autoCorrect={false}
          />
          <Field
            label="Note for the council (optional)"
            value={note}
            onChangeText={setNote}
            maxLength={300}
            placeholder="e.g. Staple each copy"
          />
          {quote ? (
            <QuoteCard
              quote={quote}
              unit={pricing.unit}
              member={member}
              memberSaving={memberQuote ? quote.total - memberQuote.total : 0}
            />
          ) : (
            upload.state === "uploading" && <Label>The total shows once the pages are counted.</Label>
          )}
          <Button
            label={quote ? `Send to print · ${peso(quote.total)}` : "Send to print"}
            onPress={send}
            loading={sending}
            disabled={!quote}
          />
        </>
      )}

      {message && (
        <Body style={{ color: message.tone === "ok" ? colors.green : colors.red, fontSize: 13.5 }}>{message.text}</Body>
      )}
    </Panel>
  )
}

const styles = StyleSheet.create({
  file: {
    gap: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.sunken,
    padding: 12,
  },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: "hidden" },
  bar: { height: 6, borderRadius: 3, backgroundColor: colors.navy },
  fileActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
})
