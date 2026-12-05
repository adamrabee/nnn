import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { buildLocal } from '../ai/client'
import { sound } from '../audio/sound'
import { normalize } from '../engine/arabic'
import { GAMES } from '../engine/catalog'
import { SAMPLE_LESSONS } from '../engine/samples'
import { cachedLessons, deleteLocal, downloadLessons, fetchLessons, importLessons, localLessons, toBundle, type LocalLesson, type SavedLesson } from '../lib/lessons'
import { cloudEnabled } from '../lib/supabase'
import { useStore, type LessonBundle } from '../state/store'

const SUBJECT_ICON: Record<string, string> = {
  العلوم: '🔬',
  الرياضيات: '➗',
  'اللغة العربية': '📖',
  'الدراسات الاجتماعية': '🌍',
  'اللغة الإنجليزية': '🔤',
  'التربية الإسلامية': '🕌',
  'الحاسب والتقنية': '💻',
}

export function playableCount(b: LessonBundle) {
  return GAMES.filter((g) => g.available(b.content).ok).length
}

function LessonCard({ b, date, onOpen, actions, sample }: { b: LessonBundle; date?: string; onOpen: () => void; actions?: React.ReactNode; sample?: boolean }) {
  return (
    <article className={`lesson-card ${sample ? 'sample' : ''}`}>
      <button type="button" className="lesson-card-open" onClick={onOpen}>
        <span className="lesson-icon" aria-hidden>
          {SUBJECT_ICON[b.lesson.subject] ?? '📘'}
        </span>
        <span className="lesson-subject">
          {b.lesson.subject} · {b.lesson.grade}
        </span>
        <strong className="lesson-title">{b.lesson.title}</strong>
        {!sample && (
          <span className="lesson-meta">
            🎮 {playableCount(b)} لعبة جاهزة{date ? ` · ${new Date(date).toLocaleDateString('ar', { day: 'numeric', month: 'short' })}` : ''}
          </span>
        )}
        <span className="lesson-go">{sample ? 'جرّب ←' : 'ابدأ ←'}</span>
      </button>
      {actions && <div className="lesson-card-actions">{actions}</div>}
    </article>
  )
}

export function LessonsLibrary() {
  const nav = useNavigate()
  const { setBundle } = useStore()
  const [local, setLocal] = useState<LocalLesson[]>(localLessons)
  const [cloud, setCloud] = useState<SavedLesson[]>(cachedLessons)
  const [status, setStatus] = useState<'loading' | 'online' | 'offline'>('loading')
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    if (!cloudEnabled) return
    fetchLessons()
      .then((l) => {
        setCloud(l)
        setStatus('online')
      })
      .catch(() => setStatus('offline'))
  }, [])

  const open = (b: LessonBundle) => {
    sound.play('whoosh')
    setBundle(b)
    nav('/games')
  }

  const match = useMemo(() => {
    const n = normalize(q)
    return (b: LessonBundle) => !n || normalize(`${b.lesson.title} ${b.lesson.subject} ${b.lesson.grade}`).includes(n)
  }, [q])

  const localShown = local.filter((l) => match(l.bundle))
  const cloudShown = cloud.map((c) => ({ c, b: toBundle(c) })).filter(({ b }) => match(b))

  const onImport = async (file?: File) => {
    if (!file) return
    try {
      const n = importLessons(await file.text())
      setLocal(localLessons())
      setMsg({ ok: true, text: `✔ تم استيراد ${n} درس إلى هذا الجهاز.` })
      sound.play('stage')
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    }
  }

  return (
    <div className="page library-home">
      <section className="lib-hero">
        <div>
          <img src="/droos-logo.png" alt="Droos" className="lib-hero-logo" />
          <h1>مكتبة الدروس</h1>
          <p className="lead">اختر درسًا لتبدأ ألعابه مع الفصل فورًا.</p>
        </div>
        <div className="lib-hero-actions">
          <input className="search" type="search" placeholder="🔎 ابحث عن درس أو مادة…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="البحث في الدروس" />
          <Link to="/teacher" className="btn btn-primary">
            ✍️ تحضير درس جديد
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>دروسي على هذا الجهاز ({local.length})</h2>
          <div className="row">
            <label className="btn btn-soft btn-sm file-btn">
              ⬆ استيراد ملف دروس
              <input type="file" accept=".json,application/json" onChange={(e) => (void onImport(e.target.files?.[0]), (e.target.value = ''))} />
            </label>
            {local.length > 0 && (
              <button type="button" className="btn btn-soft btn-sm" onClick={() => downloadLessons(local.map((l) => l.bundle))}>
                ⬇ تصدير كل الدروس
              </button>
            )}
          </div>
        </div>
        {msg && (
          <p className={msg.ok ? 'note ok' : 'error'} role={msg.ok ? 'status' : 'alert'}>
            {msg.text}
          </p>
        )}
        {localShown.length === 0 ? (
          <div className="empty">
            {q ? (
              <p>لا توجد نتائج لـ «{q}».</p>
            ) : (
              <>
                <p>لا توجد دروس محفوظة على هذا الجهاز بعد.</p>
                <p className="muted small">حضّر درسًا واضغط «حفظ على هذا الجهاز»، أو استورد ملف دروس صدّرته من جهاز آخر.</p>
              </>
            )}
          </div>
        ) : (
          <div className="lesson-grid">
            {localShown.map((l) => (
              <LessonCard
                key={l.bundle.lesson.id}
                b={l.bundle}
                date={l.savedAt}
                onOpen={() => open(l.bundle)}
                actions={
                  <>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadLessons([l.bundle])} aria-label={`تصدير ${l.bundle.lesson.title}`}>
                      ⬇ تصدير
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm danger"
                      aria-label={`حذف ${l.bundle.lesson.title}`}
                      onClick={() => {
                        if (!window.confirm(`حذف «${l.bundle.lesson.title}» من هذا الجهاز؟`)) return
                        deleteLocal(l.bundle.lesson.id)
                        setLocal(localLessons())
                      }}
                    >
                      🗑 حذف
                    </button>
                  </>
                }
              />
            ))}
          </div>
        )}
      </section>

      {cloudEnabled && (
        <section className="section">
          <h2>المكتبة السحابية</h2>
          <div className={`sync-line ${status}`} role="status">
            {status === 'loading' && '↻ جارٍ التحديث…'}
            {status === 'online' && `● محدّثة — ${cloud.length} درس`}
            {status === 'offline' && `● لا يوجد اتصال — نعرض آخر نسخة محفوظة (${cloud.length} درس)`}
          </div>
          {cloudShown.length > 0 && (
            <div className="lesson-grid">
              {cloudShown.map(({ c, b }) => (
                <LessonCard key={c.id} b={b} date={c.updated_at} onOpen={() => open(b)} />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="section">
        <h2>دروس نموذجية</h2>
        <div className="lesson-grid">
          {SAMPLE_LESSONS.filter((l) => match({ lesson: l } as LessonBundle)).map((l) => (
            <LessonCard key={l.id} sample b={{ lesson: l } as LessonBundle} onOpen={() => open({ lesson: l, ...buildLocal(l) })} />
          ))}
        </div>
      </section>
    </div>
  )
}
