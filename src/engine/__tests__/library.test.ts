import { beforeEach, describe, expect, it } from 'vitest'
import { buildLocal } from '../../ai/client'
import { deleteLocal, exportFile, importLessons, isSavedLocally, localLessons, parseLessonFile, saveLocal } from '../../lib/lessons'
import { arabicError, cloudEnabled, supabase } from '../../lib/supabase'
import type { LessonBundle } from '../../state/store'
import { SAMPLE_LESSONS } from '../samples'

// Minimal in-memory localStorage for the Node test environment.
const mem = new Map<string, string>()
;(globalThis as { localStorage?: Storage }).localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => void mem.set(k, String(v)),
  removeItem: (k) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
} as Storage

const bundleOf = (i: number, id = `lesson-${i}`): LessonBundle => {
  const lesson = { ...SAMPLE_LESSONS[i], id }
  return { lesson, ...buildLocal(lesson) }
}

describe('local lesson library', () => {
  beforeEach(() => mem.clear())

  it('saves, lists newest first, replaces by id and deletes', () => {
    saveLocal(bundleOf(0))
    saveLocal(bundleOf(1))
    expect(localLessons().map((l) => l.bundle.lesson.id)).toEqual(['lesson-1', 'lesson-0'])
    const edited = bundleOf(0)
    edited.lesson.title = 'عنوان معدّل'
    saveLocal(edited)
    expect(localLessons()).toHaveLength(2)
    expect(localLessons()[0].bundle.lesson.title).toBe('عنوان معدّل')
    deleteLocal('lesson-0')
    expect(isSavedLocally('lesson-0')).toBe(false)
    expect(localLessons()).toHaveLength(1)
  })

  it('saving a sample lesson creates the teacher’s own copy with a new id', () => {
    const sample = bundleOf(0, 'sample-digestive')
    const saved = saveLocal(sample)
    expect(saved.lesson.id).not.toBe('sample-digestive')
    expect(isSavedLocally(saved.lesson.id)).toBe(true)
  })

  it('survives a corrupted storage entry', () => {
    mem.set('droos:my-lessons', '{not json')
    expect(localLessons()).toEqual([])
  })
})

describe('export / import', () => {
  beforeEach(() => mem.clear())

  it('round-trips lessons through a file and replaces duplicates instead of doubling them', () => {
    const { text, name } = exportFile([bundleOf(0), bundleOf(2)])
    expect(name.endsWith('.droos.json')).toBe(true)
    expect(importLessons(text)).toBe(2)
    expect(importLessons(text)).toBe(2)
    expect(localLessons()).toHaveLength(2)
    const back = localLessons().find((l) => l.bundle.lesson.id === 'lesson-0')!.bundle
    expect(back.content.mcq.length).toBe(bundleOf(0).content.mcq.length)
  })

  it('does not export the cloud id', () => {
    const { text } = exportFile([{ ...bundleOf(0), remoteId: 'abc' }])
    expect(text).not.toContain('remoteId')
  })

  it('rejects files that are not lesson exports, with an Arabic message', () => {
    expect(() => parseLessonFile('hello')).toThrow(/ليس ملف دروس/)
    expect(() => parseLessonFile(JSON.stringify({ format: 'other', lessons: [] }))).toThrow(/ليس من تصدير/)
    expect(() => parseLessonFile(JSON.stringify({ format: 'droos-lessons', lessons: [{ foo: 1 }] }))).toThrow(/لا توجد دروس صالحة/)
  })

  it('upgrades lessons exported before the newer games existed', () => {
    const old = bundleOf(1) as unknown as { content: Record<string, unknown> }
    delete old.content.words
    delete old.content.patterns
    const text = JSON.stringify({ format: 'droos-lessons', version: 1, lessons: [old] })
    expect(parseLessonFile(text)[0].content.words.length).toBeGreaterThan(0)
  })
})

describe('optional cloud sync', () => {
  it('is disabled without configuration and reports network errors in Arabic', () => {
    expect(cloudEnabled).toBe(false)
    expect(supabase).toBeNull()
    expect(arabicError(new TypeError('Failed to fetch'))).toMatch(/تعذّر الاتصال/)
  })
})
