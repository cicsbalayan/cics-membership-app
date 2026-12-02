import { execute, type ComposioAuth } from "@/lib/study/composio"

/**
 * Google Classroom through Composio, as in Tadone: one call for the class
 * list, then two per class (coursework, and all of the student's own
 * submissions via courseWorkId "-"), merged into one list of assignments.
 */
export type Material = { title: string; url: string; kind: "drive" | "video" | "link" | "form"; driveId?: string }

export type Assignment = {
  /** `${courseId}:${workId}` */
  id: string
  courseId: string
  workId: string
  course: string
  title: string
  description: string
  dueAt: number | null
  points: number | null
  workType: string
  link: string | null
  materials: Material[]
  submissionId: string | null
  /** NEW, CREATED, TURNED_IN, RETURNED or RECLAIMED_BY_STUDENT; null when Classroom sent none. */
  state: string | null
  late: boolean
  grade: number | null
}

export type ClassroomData = { assignments: Assignment[]; courses: { id: string; name: string }[]; syncedAt: string }

type Json = Record<string, unknown>

const str = (o: Json, k: string) => (typeof o[k] === "string" ? (o[k] as string) : null)
const num = (o: Json, k: string) => (typeof o[k] === "number" ? (o[k] as number) : null)

/** Tool output wrappers vary, so look for the list anywhere in the data. */
function findArray(e: unknown, key: string): Json[] | null {
  if (!e || typeof e !== "object" || Array.isArray(e)) return null
  const o = e as Json
  if (Array.isArray(o[key])) return o[key] as Json[]
  for (const v of Object.values(o)) {
    const found = findArray(v, key)
    if (found) return found
  }
  return null
}

function findString(e: unknown, key: string): string | null {
  if (!e || typeof e !== "object" || Array.isArray(e)) return null
  const o = e as Json
  if (typeof o[key] === "string") return o[key] as string
  for (const v of Object.values(o)) {
    const found = findString(v, key)
    if (found) return found
  }
  return null
}

async function paged(auth: ComposioAuth, slug: string, args: Json, field: string) {
  const all: Json[] = []
  let token: string | null = null
  for (let guard = 0; guard < 10; guard++) {
    const data = await execute(auth, slug, token ? { ...args, pageToken: token } : args)
    all.push(...(findArray(data, field) ?? []))
    token = findString(data, "nextPageToken")
    if (!token) break
  }
  return all
}

/** Classroom due dates are in UTC; a missing time means the end of that day. */
function dueAt(w: Json): number | null {
  const d = w.dueDate as Json | undefined
  if (!d || typeof d.year !== "number" || typeof d.month !== "number" || typeof d.day !== "number") return null
  const t = (w.dueTime as Json | undefined) ?? {}
  const h = typeof t.hours === "number" ? t.hours : 23
  const m = typeof t.minutes === "number" ? t.minutes : 59
  return Date.UTC(d.year, d.month - 1, d.day, h, m)
}

/** Drive files, YouTube videos, links and forms, flattened to title + URL. */
function materials(o: Json): Material[] {
  const list = Array.isArray(o.materials) ? (o.materials as Json[]) : []
  return list.flatMap((m): Material[] => {
    const drive = m.driveFile as Json | undefined
    if (drive) {
      const f = (drive.driveFile as Json | undefined) ?? drive
      return [{ title: str(f, "title") ?? "Drive file", url: str(f, "alternateLink") ?? "", kind: "drive", driveId: str(f, "id") ?? undefined }]
    }
    const video = m.youtubeVideo as Json | undefined
    if (video) return [{ title: str(video, "title") ?? "YouTube video", url: str(video, "alternateLink") ?? "", kind: "video" }]
    const link = m.link as Json | undefined
    if (link) return [{ title: str(link, "title") ?? str(link, "url") ?? "Link", url: str(link, "url") ?? "", kind: "link" }]
    const form = m.form as Json | undefined
    if (form) return [{ title: str(form, "title") ?? "Form", url: str(form, "formUrl") ?? "", kind: "form" }]
    return []
  })
}

async function courseAssignments(auth: ComposioAuth, course: { id: string; name: string }) {
  const [works, subs] = await Promise.all([
    paged(auth, "GOOGLE_CLASSROOM_COURSE_WORK_LIST", { courseId: course.id, pageSize: 100 }, "courseWork"),
    paged(
      auth,
      "GOOGLE_CLASSROOM_COURSE_WORK_STUDENT_SUBMISSIONS_LIST",
      { courseId: course.id, courseWorkId: "-", userId: "me", pageSize: 100 },
      "studentSubmissions"
    ).catch(() => [] as Json[]),
  ])
  const byWork = new Map(subs.map((s) => [str(s, "courseWorkId"), s]))
  return works.flatMap((w): Assignment[] => {
    const workId = str(w, "id")
    if (!workId) return []
    const sub = byWork.get(workId)
    return [
      {
        id: `${course.id}:${workId}`,
        courseId: course.id,
        workId,
        course: course.name,
        title: str(w, "title") ?? "Untitled",
        description: str(w, "description") ?? "",
        dueAt: dueAt(w),
        points: num(w, "maxPoints"),
        workType: str(w, "workType") ?? "ASSIGNMENT",
        link: str(w, "alternateLink"),
        materials: materials(w),
        submissionId: sub ? str(sub, "id") : null,
        state: sub ? str(sub, "state") : null,
        late: sub?.late === true,
        grade: sub ? (num(sub, "assignedGrade") ?? num(sub, "draftGrade")) : null,
      },
    ]
  })
}

/** Every assignment in the student's active classes. A class that fails is skipped, not fatal. */
export async function syncClassroom(auth: ComposioAuth, onProgress?: (label: string) => void): Promise<ClassroomData> {
  onProgress?.("Reading your classes")
  const raw = await paged(
    auth,
    "GOOGLE_CLASSROOM_COURSES_LIST",
    { studentId: "me", courseStates: ["ACTIVE"], pageSize: 50 },
    "courses"
  )
  const courses = raw.flatMap((c) => {
    const id = str(c, "id")
    return id ? [{ id, name: str(c, "name") ?? "Class" }] : []
  })
  let done = 0
  const results = await Promise.all(
    courses.map(async (c) => {
      const items = await courseAssignments(auth, c).catch(() => [] as Assignment[])
      onProgress?.(`Read ${++done} of ${courses.length} classes`)
      return items
    })
  )
  return { assignments: results.flat(), courses, syncedAt: new Date().toISOString() }
}

export function isDone(a: Assignment) {
  return a.state === "TURNED_IN" || a.state === "RETURNED"
}

export type AssignmentGroups = { overdue: Assignment[]; upcoming: Assignment[]; undated: Assignment[]; done: Assignment[] }

export function groupAssignments(list: Assignment[], now = Date.now()): AssignmentGroups {
  const open = list.filter((a) => !isDone(a))
  const byDue = (a: Assignment, b: Assignment) => (a.dueAt ?? 0) - (b.dueAt ?? 0)
  return {
    overdue: open.filter((a) => a.dueAt !== null && a.dueAt < now).sort(byDue).reverse(),
    upcoming: open.filter((a) => a.dueAt !== null && a.dueAt >= now).sort(byDue),
    undated: open.filter((a) => a.dueAt === null),
    done: list.filter(isDone).sort(byDue).reverse(),
  }
}

const DAY = 86_400_000

/** Open assignments due in the next `days` days. */
export function dueWithin(groups: AssignmentGroups, days: number, now = Date.now()) {
  return groups.upcoming.filter((a) => (a.dueAt ?? 0) - now < days * DAY).length
}

/** "Due today, 11:59 PM", "Due tomorrow", "Due Fri, Dec 5", "2 days late". */
export function dueLabel(a: Assignment, now = Date.now()) {
  if (a.dueAt === null) return "No due date"
  const due = new Date(a.dueAt)
  const time = due.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" })
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOf(due) - startOf(new Date(now))) / DAY)
  if (isDone(a)) return `Was due ${due.toLocaleDateString("en-PH", { month: "short", day: "numeric" })}`
  if (a.dueAt < now) {
    const late = Math.max(1, Math.round((now - a.dueAt) / DAY))
    return late <= 1 && days === 0 ? `Was due today, ${time}` : `${late} day${late === 1 ? "" : "s"} late`
  }
  if (days === 0) return `Due today, ${time}`
  if (days === 1) return `Due tomorrow, ${time}`
  if (days < 7) return `Due ${due.toLocaleDateString("en-PH", { weekday: "long" })}, ${time}`
  return `Due ${due.toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" })}`
}

export function stateLabel(a: Assignment, now = Date.now()) {
  if (a.state === "RETURNED") return a.grade !== null && a.points ? `Graded ${a.grade}/${a.points}` : "Returned"
  if (a.state === "TURNED_IN") return "Turned in"
  if (a.dueAt !== null && a.dueAt < now) return "Missing"
  return "Assigned"
}
