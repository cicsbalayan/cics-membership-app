import { Image } from "expo-image"
import type { ReactNode } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { CameraIcon, GalleryIcon } from "@/components/tryon/icons"
import { Label } from "@/components/text"
import type { Photo } from "@/lib/tryon"
import { colors, fonts, radius, shadows } from "@/theme"

/** One of the two photos: a preview (or placeholder) with camera and gallery buttons. */
export function PhotoSlot({
  title,
  hint,
  placeholder,
  photo,
  disabled,
  onPick,
}: {
  title: string
  hint: string
  placeholder: ReactNode
  photo: Photo | null
  disabled?: boolean
  onPick: (source: "camera" | "library") => void
}) {
  return (
    <View style={styles.slot}>
      <Label style={styles.title}>{title}</Label>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={photo ? `Change the photo of ${hint}` : `Choose a photo of ${hint}`}
        disabled={disabled}
        onPress={() => onPick("library")}
        style={[styles.frame, !photo && styles.empty]}
      >
        {photo ? (
          <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <View style={styles.placeholder}>
            {placeholder}
            <Text style={styles.placeholderText}>{hint}</Text>
          </View>
        )}
      </Pressable>
      <View style={styles.actions}>
        <SmallButton label="Camera" icon={<CameraIcon size={17} color={colors.navy} />} disabled={disabled} onPress={() => onPick("camera")} />
        <SmallButton label="Gallery" icon={<GalleryIcon size={17} color={colors.navy} />} disabled={disabled} onPress={() => onPick("library")} />
      </View>
    </View>
  )
}

function SmallButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string
  icon: ReactNode
  disabled?: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.small,
        { boxShadow: pressed ? shadows.secondaryPressed : shadows.secondary },
        pressed && { backgroundColor: colors.sunken },
        disabled && { opacity: 0.5 },
      ]}
    >
      {icon}
      <Text style={styles.smallLabel}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  slot: { flex: 1, gap: 8 },
  title: { color: colors.muted },
  frame: {
    aspectRatio: 3 / 4,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.sunken,
  },
  empty: { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.lineStrong },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 12 },
  placeholderText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    textAlign: "center",
  },
  actions: { flexDirection: "row", gap: 6 },
  small: {
    flex: 1,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  smallLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.navy },
})
