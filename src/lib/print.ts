import * as DocumentPicker from "expo-document-picker"
import { fetch as expoFetch } from "expo/fetch"
import { File, FileMode } from "expo-file-system"
import { Platform } from "react-native"

import { ApiError, api } from "@/lib/api"
import { authClient } from "@/lib/auth-client"
import { API_URL } from "@/lib/config"

/*
 * Print desk: pick a file, upload it in 1 MB pieces (the server's request
 * limit), and send it with the print options. The server counts the pages
 * and works out the price the same way as print-pricing.ts.
 */

export const PRINT_MAX_BYTES = 20 * 1024 * 1024
const TYPES: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" }
const ACCEPTED = ["application/pdf", "image/jpeg", "image/png"]

export type PrintJobStatus = "sent" | "printing" | "ready" | "claimed" | "declined" | "expired"

export type PrintJob = {
  id: string
  fileName: string
  filePages: number
  pageRange: string
  pages: number
  copies: number
  option: string
  unitPrice: number
  unitDiscount: number
  total: number
  member: boolean
  note: string
  status: PrintJobStatus
  reply: string | null
  fileExpiresAt: string
  fileAvailable: boolean
  createdAt: string
  updatedAt: string
}

export const printStatusLabels: Record<PrintJobStatus, string> = {
  sent: "Waiting",
  printing: "Printing",
  ready: "Ready for pickup",
  claimed: "Picked up",
  declined: "Declined",
  expired: "Expired",
}

export type PickedFile = {
  uri: string
  name: string
  size: number
  mime: string
  /** The browser's File, on web only. */
  webFile?: Blob
}

export type UploadedFile = { id: string; name: string; size: number; pages: number; expiresAt: string }

/** Opens the system picker for a PDF or image. Null when cancelled; throws with a message for files we can't print. */
export async function pickPrintFile(): Promise<PickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ACCEPTED, copyToCacheDirectory: true, multiple: false })
  if (result.canceled || !result.assets[0]) return null
  const asset = result.assets[0]
  const ext = asset.name.split(".").pop()?.toLowerCase() ?? ""
  const mime = ACCEPTED.includes(asset.mimeType ?? "") ? asset.mimeType! : TYPES[ext]
  if (!mime) throw new Error("Send a PDF, JPG or PNG. Save Word files as PDF first.")
  const size = asset.size ?? (Platform.OS === "web" ? 0 : (new File(asset.uri).size ?? 0))
  if (size <= 0) throw new Error("That file is empty.")
  if (size > PRINT_MAX_BYTES) throw new Error("Keep files under 20 MB.")
  return { uri: asset.uri, name: asset.name, size, mime, webFile: asset.file }
}

/** Reads byte ranges of the picked file, from disk on phones or from the browser's File on web. */
function openReader(file: PickedFile) {
  if (file.webFile) {
    const blob = file.webFile
    return {
      read: async (start: number, length: number) => new Uint8Array(await blob.slice(start, start + length).arrayBuffer()),
      close: () => undefined,
    }
  }
  const handle = new File(file.uri).open(FileMode.ReadOnly)
  return {
    read: async (start: number, length: number) => {
      handle.offset = start
      return handle.readBytes(length)
    },
    close: () => handle.close(),
  }
}

async function putChunk(fileId: string, idx: number, bytes: Uint8Array<ArrayBuffer>) {
  const cookie = await authClient.getCookie()
  const headers: Record<string, string> = { "Content-Type": "application/octet-stream" }
  if (cookie) headers.Cookie = cookie
  let lastError: unknown
  // Phones drop connections; each piece gets a few tries before giving up.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await expoFetch(`${API_URL}/api/v1/print/files/${fileId}/chunks/${idx}`, {
        method: "PUT",
        headers,
        body: bytes,
        credentials: "omit",
      })
      if (res.ok) return
      const body = (await res.json().catch(() => ({}))) as { error?: string }
      // Retrying won't fix a refused piece (expired upload, wrong size).
      if (res.status < 500) throw new ApiError(res.status, body.error ?? "Upload refused.")
      lastError = new ApiError(res.status, body.error ?? "Upload failed.")
    } catch (e) {
      if (e instanceof ApiError && e.status < 500 && e.status > 0) throw e
      lastError = e
    }
  }
  throw lastError instanceof ApiError
    ? lastError
    : new ApiError(0, "The upload stopped. Check your connection and try again.")
}

/**
 * Uploads a picked file and returns it with its page count. `onProgress`
 * gets 0–1. Set `cancel.current` to stop between pieces.
 */
export async function uploadPrintFile(
  file: PickedFile,
  onProgress: (fraction: number) => void,
  cancel: { current: boolean }
): Promise<UploadedFile | null> {
  const { file: started } = await api<{ file: { id: string; chunkSize: number; chunks: number } }>(
    "/api/v1/print/files",
    { method: "POST", body: JSON.stringify({ name: file.name, mime: file.mime, size: file.size }) }
  )
  const reader = openReader(file)
  try {
    for (let i = 0; i < started.chunks; i++) {
      if (cancel.current) return null
      const start = i * started.chunkSize
      const bytes = await reader.read(start, Math.min(started.chunkSize, file.size - start))
      await putChunk(started.id, i, bytes)
      onProgress((i + 1) / started.chunks)
    }
  } finally {
    reader.close()
  }
  if (cancel.current) return null
  const { file: done } = await api<{ file: UploadedFile }>(`/api/v1/print/files/${started.id}/complete`, {
    method: "POST",
  })
  return done
}

/** "3.4 MB" */
export function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** "3:45 PM" */
export function clockTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })
}
