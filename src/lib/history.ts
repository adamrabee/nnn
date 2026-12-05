// Classroom session history for "النتائج والتقارير".
// Stored on this device only, at TEAM level (team names + scores) — no per-student records.

export interface SessionRecord {
  id: string
  date: string
  lessonId: string
  lessonTitle: string
  subject: string
  gameId: string
  gameName: string
  mode: string
  teams: { name: string; color: string; score: number; stars: number }[]
  correct: number
  total: number
}

const KEY = 'droos:history'
const MAX = 200

export function listSessions(): SessionRecord[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function recordSession(r: Omit<SessionRecord, 'id' | 'date'>) {
  const rec: SessionRecord = { ...r, id: `s-${Date.now().toString(36)}`, date: new Date().toISOString() }
  try {
    localStorage.setItem(KEY, JSON.stringify([rec, ...listSessions()].slice(0, MAX)))
  } catch {
    /* storage full: results still show on the end screen */
  }
  return rec
}

export function clearSessions() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}
