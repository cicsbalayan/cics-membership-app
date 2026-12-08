import { Image } from "expo-image"
import * as Haptics from "expo-haptics"
import { useEffect, useState } from "react"
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native"

import { Button } from "@/components/button"
import { UserIcon } from "@/components/icons"
import { MembersOnly } from "@/components/members-only"
import { Panel } from "@/components/panel"
import { Screen } from "@/components/screen"
import { ScreenHeader } from "@/components/screen-header"
import { Body, Heading, Label } from "@/components/text"
import { Choice } from "@/components/tryon/choice"
import { ShirtIcon } from "@/components/tryon/icons"
import { PhotoSlot } from "@/components/tryon/photo-slot"
import { ApiError } from "@/lib/api"
import { useFlags } from "@/lib/flags"
import { useMembership } from "@/lib/membership"
import {
  pickPhoto,
  renderTryOn,
  saveToPhotos,
  tryOnStatus,
  type GarmentPhotoType,
  type Photo,
  type TryOnCategory,
} from "@/lib/tryon"
import { colors } from "@/theme"

const CATEGORIES: { value: TryOnCategory; label: string }[] = [
  { value: "tops", label: "Top" },
  { value: "bottoms", label: "Bottom" },
  { value: "one-pieces", label: "Dress / full" },
]

const PHOTO_TYPES: { value: GarmentPhotoType; label: string }[] = [
  { value: "model", label: "Someone wearing it" },
  { value: "flat-lay", label: "Laid flat / hanger" },
]

const TITLE = "Virtual try-on"

/** Follows the council's switch, then the member check, like the server does. */
export default function TryOnRoute() {
  const { flags } = useFlags()
  const { membership, loading } = useMembership()

  if (!flags.tryon.enabled) {
    return (
      <Screen>
        <ScreenHeader title={TITLE} />
        <Panel tone="warning">
          <Heading style={{ color: colors.amber }}>Paused by the council</Heading>
          <Body style={{ color: colors.text }}>{flags.tryon.message}</Body>
        </Panel>
      </Screen>
    )
  }
  if (membership?.status !== "approved") {
    return (
      <Screen>
        <ScreenHeader title={TITLE} />
        {loading && !membership ? <ActivityIndicator color={colors.navy} /> : <MembersOnly feature={TITLE} />}
      </Screen>
    )
  }
  return <TryOnScreen />
}

function TryOnScreen() {
  const [person, setPerson] = useState<Photo | null>(null)
  const [garment, setGarment] = useState<Photo | null>(null)
  const [category, setCategory] = useState<TryOnCategory>("tops")
  const [photoType, setPhotoType] = useState<GarmentPhotoType>("model")
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<string | null>(null)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    tryOnStatus()
      .then((s) => setRemaining(s.remaining))
      .catch(() => undefined)
  }, [])

  async function pick(set: (p: Photo) => void, source: "camera" | "library") {
    setError(null)
    try {
      const photo = await pickPhoto(source)
      if (photo) {
        set(photo)
        setResult(null)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't open the photo.")
    }
  }

  async function run() {
    if (!person || !garment) return
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      const out = await renderTryOn({ person, garment, category, garmentPhotoType: photoType })
      setResult(out.image)
      setRemaining(out.remaining)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Couldn't make the picture. Try again.")
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!result) return
    setError(null)
    try {
      await saveToPhotos(result)
      setSaved(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the picture.")
    }
  }

  const outOfTries = remaining === 0

  return (
    <Screen>
      <ScreenHeader title={TITLE} subtitle="See how clothes look on you before you buy or borrow them." />

      {result && (
        <Panel>
          <Label style={{ color: colors.navy }}>Your try-on</Label>
          <View style={styles.result}>
            <Image source={{ uri: result }} style={StyleSheet.absoluteFill} contentFit="contain" />
          </View>
          {Platform.OS !== "web" && (
            <Button label={saved ? "Saved to your photos" : "Save to photos"} variant="secondary" disabled={saved} onPress={save} />
          )}
          <Button label="Try something else" variant="quiet" onPress={() => { setResult(null); setGarment(null) }} />
        </Panel>
      )}

      <View style={styles.slots}>
        <PhotoSlot
          title="You"
          hint="yourself, facing the camera"
          placeholder={<UserIcon size={30} color={colors.faint} />}
          photo={person}
          disabled={busy}
          onPick={(source) => pick(setPerson, source)}
        />
        <PhotoSlot
          title="The clothes"
          hint="the clothes you want to try"
          placeholder={<ShirtIcon size={30} color={colors.faint} />}
          photo={garment}
          disabled={busy}
          onPick={(source) => pick(setGarment, source)}
        />
      </View>

      <View style={styles.group}>
        <Label style={styles.label}>What is it?</Label>
        <Choice options={CATEGORIES} value={category} onChange={setCategory} disabled={busy} />
      </View>
      <View style={styles.group}>
        <Label style={styles.label}>The clothes photo shows them…</Label>
        <Choice options={PHOTO_TYPES} value={photoType} onChange={setPhotoType} disabled={busy} />
      </View>

      {error && (
        <Panel tone="danger">
          <Body style={{ color: colors.text }}>{error}</Body>
        </Panel>
      )}

      {busy && (
        <Panel tone="brand">
          <Heading style={{ fontSize: 17 }}>Making your picture…</Heading>
          <Body style={{ fontSize: 14, lineHeight: 20 }}>
            Usually under a minute. The first one after a quiet spell takes longer while the server wakes up. Keep the app open.
          </Body>
        </Panel>
      )}

      <Button
        label={outOfTries ? "No try-ons left today" : "Try it on"}
        loading={busy}
        disabled={!person || !garment || outOfTries}
        onPress={run}
      />

      <Body style={styles.note}>
        {remaining !== null && `${remaining} ${remaining === 1 ? "try-on" : "try-ons"} left today. `}
        Best with a well-lit photo of you from the waist up or full body. Your photos are only used to make the picture and aren&apos;t kept.
      </Body>
    </Screen>
  )
}

const styles = StyleSheet.create({
  slots: { flexDirection: "row", gap: 12 },
  group: { gap: 8 },
  label: { color: colors.muted },
  result: { width: "100%", aspectRatio: 2 / 3, borderRadius: 12, overflow: "hidden", backgroundColor: colors.sunken },
  note: { fontSize: 13, lineHeight: 19, color: colors.muted },
})
