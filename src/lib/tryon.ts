import { File, Paths } from "expo-file-system"
import { ImageManipulator, SaveFormat } from "expo-image-manipulator"
import * as ImagePicker from "expo-image-picker"
import { Asset, requestPermissionsAsync } from "expo-media-library"
import { Platform } from "react-native"

import { ApiError, api, reportFlagBlock } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { API_URL } from "@/lib/config"

/*
 * Virtual try-on: a photo of the member and one of the clothes go to the
 * admin server, which asks the council's own try-on model (vfit) for the
 * picture. Members only, behind the council's "Virtual try-on" switch, with
 * a daily limit. Photos are shrunk on the phone first and never stored.
 */

export type TryOnCategory = "tops" | "bottoms" | "one-pieces"
export type GarmentPhotoType = "model" | "flat-lay"
export type Photo = { uri: string; width: number; height: number }

export type TryOnStatus = {
  ready: boolean
  dailyLimit: number
  used: number
  /** null means no daily limit. */
  remaining: number | null
}

export type TryOnResult = { image: string; remaining: number | null }

/** The model works at 864px; a bit more keeps detail without a heavy upload. */
const MAX_SIDE = 1280
/** The server waits up to ~5 minutes for a cold GPU; give up just after it. */
const RENDER_TIMEOUT_MS = 300_000

export function tryOnStatus() {
  return api<TryOnStatus>("/api/v1/tryon")
}

/** Opens the camera or gallery. Returns the photo as a small JPEG, or null if cancelled. */
export async function pickPhoto(source: "camera" | "library"): Promise<Photo | null> {
  if (source === "camera") {
    const permission = await ImagePicker.requestCameraPermissionsAsync()
    if (!permission.granted) throw new Error("Allow camera access in Settings to take a photo.")
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 }
  const result =
    source === "camera"
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options)
  const asset = result.canceled ? null : result.assets[0]
  return asset ? shrink(asset) : null
}

async function shrink(asset: { uri: string; width: number; height: number }): Promise<Photo> {
  const context = ImageManipulator.manipulate(asset.uri)
  if (Math.max(asset.width, asset.height) > MAX_SIDE) {
    context.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE })
  }
  const image = await context.renderAsync()
  const saved = await image.saveAsync({ compress: 0.85, format: SaveFormat.JPEG })
  return { uri: saved.uri, width: saved.width, height: saved.height }
}

async function attach(form: FormData, field: string, photo: Photo) {
  const name = `${field}.jpg`
  if (Platform.OS === "web") {
    form.append(field, await (await fetch(photo.uri)).blob(), name)
  } else {
    // React Native's FormData uploads a local file from { uri, name, type }.
    form.append(field, { uri: photo.uri, name, type: "image/jpeg" } as unknown as Blob)
  }
}

/** Sends both photos and waits for the picture (up to a few minutes on a cold start). */
export async function renderTryOn(input: {
  person: Photo
  garment: Photo
  category: TryOnCategory
  garmentPhotoType: GarmentPhotoType
}): Promise<TryOnResult> {
  const form = new FormData()
  await attach(form, "person", input.person)
  await attach(form, "garment", input.garment)
  form.append("category", input.category)
  form.append("garmentPhotoType", input.garmentPhotoType)

  const cookie = await authClient.getCookie()
  const headers: Record<string, string> = { Accept: "application/json" }
  if (cookie) headers.Cookie = cookie

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), RENDER_TIMEOUT_MS)
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/v1/tryon`, {
      method: "POST",
      body: form,
      headers,
      credentials: "omit",
      signal: controller.signal,
    })
  } catch {
    throw new ApiError(
      0,
      controller.signal.aborted
        ? "The try-on server took too long. Try again in a minute."
        : "Can't reach the CICS server. Check your connection."
    )
  } finally {
    clearTimeout(timer)
  }

  const body = (await res.json().catch(() => ({}))) as Partial<TryOnResult> & { error?: string; flag?: string }
  reportFlagBlock(res.status, body)
  if (!res.ok || typeof body.image !== "string") {
    throw new ApiError(res.status, body.error ?? "Couldn't make the picture. Try again.")
  }
  return { image: body.image, remaining: body.remaining ?? null }
}

/** Saves a try-on picture (a data URL) to the phone's gallery. */
export async function saveToPhotos(dataUrl: string) {
  // Write-only: saving needs no access to the member's other photos.
  // Only "photo": app.json limits the media library plugin to images.
  const permission = await requestPermissionsAsync(true, ["photo"])
  if (!permission.granted) throw new Error("Allow access to your photos in Settings to save pictures.")
  const file = new File(Paths.cache, `cics-tryon-${Date.now()}.jpg`)
  await file.write(dataUrl.slice(dataUrl.indexOf(",") + 1), { encoding: "base64" })
  try {
    await Asset.create(file.uri)
  } finally {
    file.delete()
  }
}
