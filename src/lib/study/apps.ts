/** Apps worth connecting for school, from Tadone's Apps screen. The helper can still find any other Composio app. */
export type StudyApp = { slug: string; name: string; blurb: string; color: string }

export const STUDY_APPS: StudyApp[] = [
  { slug: "google_classroom", name: "Google Classroom", blurb: "Your classes, coursework and due dates", color: "#1E8E3E" },
  { slug: "googledrive", name: "Google Drive", blurb: "Read handouts and attached files", color: "#1A73E8" },
  { slug: "googledocs", name: "Google Docs", blurb: "Save answers as documents", color: "#4285F4" },
  { slug: "gmail", name: "Gmail", blurb: "Class announcements and emails to teachers", color: "#EA4335" },
  { slug: "googlecalendar", name: "Google Calendar", blurb: "Deadlines and study blocks", color: "#4285F4" },
  { slug: "googlesheets", name: "Google Sheets", blurb: "Data tables and lab results", color: "#0F9D58" },
  { slug: "googleslides", name: "Google Slides", blurb: "Presentations for reports", color: "#F4B400" },
  { slug: "googleforms", name: "Google Forms", blurb: "Read quizzes and surveys", color: "#7248B9" },
  { slug: "notion", name: "Notion", blurb: "Notes and study wikis", color: "#2F2F2F" },
  { slug: "canvas", name: "Canvas LMS", blurb: "Courses and assignments from Canvas", color: "#E13F2B" },
  { slug: "microsoft_teams", name: "Microsoft Teams", blurb: "Class teams and assignments", color: "#5059C9" },
  { slug: "github", name: "GitHub", blurb: "Code assignments and repos", color: "#24292F" },
]

export function appName(slug: string) {
  return STUDY_APPS.find((a) => a.slug === slug)?.name ?? slug.replace(/_/g, " ")
}
