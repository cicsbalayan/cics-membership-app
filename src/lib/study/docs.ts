import { execute, type ComposioAuth } from "@/lib/study/composio"

/** Saves an answer to the student's Google Drive as a formatted Google Doc and returns its link. */
export async function saveAsGoogleDoc(auth: ComposioAuth, title: string, markdown: string) {
  const data = await execute(auth, "GOOGLEDOCS_CREATE_DOCUMENT_MARKDOWN", {
    title: title.slice(0, 120) || "Study helper answer",
    markdown_text: markdown,
  })
  const id =
    (typeof data.document_id === "string" && data.document_id) ||
    (typeof (data.response_data as { documentId?: unknown } | undefined)?.documentId === "string" &&
      (data.response_data as { documentId: string }).documentId)
  if (!id) throw new Error("Google Docs didn't return the new document.")
  return `https://docs.google.com/document/d/${id}/edit`
}
