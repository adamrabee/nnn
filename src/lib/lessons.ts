import { uid } from '../engine/arabic'
import { ensureContent } from '../engine/generate'
import type { LessonBundle } from '../state/store'
import { arabicError, supabase } from './supabase'

/* =====================================================================
   Local library — the primary store. Works offline, no account needed.
   ===================================================================== */

export interface LocalLesson {
  bundle: LessonBundle
  savedAt: string
}

const LOCAL = 'droos:my-lessons'

function readLocal(): LocalLesson[] {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => x?.bundle?.lesson?.id) : []
  } catch {
    return []
  }
}

function writeLocal(list: LocalLesson[]) {
  try {
    localStorage.setItem(LOCAL, JSON.stringify(list))
  } catch {
    throw new Error('ذاكرة المتصفح ممتلئة. صدّر بعض الدروس إلى ملف ثم احذفها من هذا الجهاز.')
  }
}

/** Saved lessons on this device, newest first, upgraded to the current content format. */
export function localLessons(): LocalLesson[] {
  return readLocal()
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    .map((l) => ({ ...l, bundle: upgrade(l.bundle) }))
}

export function isSample(b: LessonBundle) {
  return b.lesson.id.startsWith('sample-')
}

/** Saves (or replaces) a lesson by its id. Sample lessons get a fresh id so they become the teacher's own copy. */
export function saveLocal(bundle: LessonBundle): LessonBundle {
  const b = isSample(bundle) ? { ...bundle, lesson: { ...bundle.lesson, id: uid('lesson') } } : bundle
  const list = readLocal().filter((l) => l.bundle.lesson.id !== b.lesson.id)
  writeLocal([{ bundle: b, savedAt: new Date().toISOString() }, ...list])
  return b
}

export function deleteLocal(lessonId: string) {
  writeLocal(readLocal().filter((l) => l.bundle.lesson.id !== lessonId))
}

export function isSavedLocally(lessonId: string) {
  return readLocal().some((l) => l.bundle.lesson.id === lessonId)
}

function upgrade(b: LessonBundle): LessonBundle {
  return { ...b, aiNotes: b.aiNotes ?? [], content: ensureContent(b.lesson, b.analysis, b.content) }
}

/* =====================================================================
   File export / import — move lessons between devices without a server.
   ===================================================================== */

const FORMAT = 'droos-lessons'

export function exportFile(bundles: LessonBundle[]): { name: string; text: string } {
  const lessons = bundles.map((b) => {
    const copy = { ...b }
    delete copy.remoteId
    return copy
  })
  const date = new Date().toISOString().slice(0, 10)
  // ASCII file name: some browsers drop non-Latin download names and save a bare "download" file.
  const name = bundles.length === 1 ? `fateen-lesson-${date}.droos.json` : `fateen-${bundles.length}-lessons-${date}.droos.json`
  return { name, text: JSON.stringify({ format: FORMAT, version: 1, exportedAt: new Date().toISOString(), lessons }, null, 1) }
}

/** Triggers a browser download of the given lessons. */
export function downloadLessons(bundles: LessonBundle[]) {
  const { name, text } = exportFile(bundles)
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.style.display = 'none'
  document.body.appendChild(a) // a detached link loses its file name in some browsers
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Validates an export file and returns its lessons (does not save them). */
export function parseLessonFile(text: string): LessonBundle[] {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('الملف ليس ملف دروس صالحًا.')
  }
  const d = data as { format?: string; lessons?: unknown[] }
  if (d?.format !== FORMAT || !Array.isArray(d.lessons)) throw new Error('هذا الملف ليس من تصدير منصة فطين.')
  const ok = d.lessons.filter((x): x is LessonBundle => {
    const b = x as LessonBundle
    return Boolean(b?.lesson?.id && b.lesson.title && typeof b.lesson.content === 'string' && b.analysis && b.content)
  })
  if (ok.length === 0) throw new Error('لا توجد دروس صالحة داخل الملف.')
  return ok.map(upgrade)
}

/** Imports lessons into the local library; an existing lesson with the same id is replaced. */
export function importLessons(text: string): number {
  const lessons = parseLessonFile(text)
  const ids = new Set(lessons.map((b) => b.lesson.id))
  const now = Date.now()
  const added = lessons.map((bundle, i) => ({ bundle, savedAt: new Date(now - i).toISOString() }))
  writeLocal([...added, ...readLocal().filter((l) => !ids.has(l.bundle.lesson.id))])
  return lessons.length
}

/* =====================================================================
   Cloud library (optional Supabase sync)
   ===================================================================== */

export interface SavedLesson {
  id: string
  owner_id: string
  title: string
  subject: string
  grade: string
  lesson_text: string
  bundle: Omit<LessonBundle, 'remoteId'>
  created_at: string
  updated_at: string
}

const CACHE = 'droos:library'

/** Last cloud library fetched — shown instantly, then refreshed. */
export function cachedLessons(): SavedLesson[] {
  if (!supabase) return []
  try {
    return JSON.parse(localStorage.getItem(CACHE) ?? '[]')
  } catch {
    return []
  }
}

function db() {
  if (!supabase) throw new Error('المزامنة السحابية غير مفعّلة.')
  return supabase
}

export async function fetchLessons(): Promise<SavedLesson[]> {
  const { data, error } = await db()
    .from('lessons')
    .select('id, owner_id, title, subject, grade, lesson_text, bundle, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(200)
  if (error) throw new Error(arabicError(error))
  try {
    localStorage.setItem(CACHE, JSON.stringify(data))
  } catch {
    /* storage full: the library still works online */
  }
  return data as SavedLesson[]
}

export function toBundle(s: SavedLesson): LessonBundle {
  return { ...upgrade(s.bundle as LessonBundle), remoteId: s.id }
}

export async function saveLesson(bundle: LessonBundle): Promise<string> {
  const { remoteId, ...rest } = bundle
  const row = {
    title: bundle.lesson.title,
    subject: bundle.lesson.subject,
    grade: bundle.lesson.grade,
    lesson_text: bundle.lesson.content,
    bundle: rest,
  }
  try {
    if (remoteId) {
      const { error } = await db().from('lessons').update(row).eq('id', remoteId)
      if (error) throw error
      return remoteId
    }
    const { data, error } = await db().from('lessons').insert(row).select('id').single()
    if (error) throw error
    return data.id as string
  } catch (e) {
    throw new Error(arabicError(e))
  }
}

export async function deleteLesson(id: string) {
  const { error } = await db().from('lessons').delete().eq('id', id)
  if (error) throw new Error(arabicError(error))
  try {
    localStorage.setItem(CACHE, JSON.stringify(cachedLessons().filter((l) => l.id !== id)))
  } catch {
    /* ignore */
  }
}
