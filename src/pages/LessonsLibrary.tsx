import { BookOpen, Cloud, Download, FilePenLine, Gamepad2, LayoutGrid, List, ListChecks, Plus, Search, Trash2, Upload } from 'lucide-react'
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
import { EmptyState, PageHeader, SubjectTile } from '../ui/kit'

export function playableCount(b: LessonBundle) {
  return GAMES.filter((g) => g.available(b.content).ok).length
}

const VIEW_KEY = 'droos:library-view'

function LessonCard({ b, date, onOpen, actions, sample }: { b: LessonBundle; date?: string; onOpen: () => void; actions?: React.ReactNode; sample?: boolean }) {
  const desc = b.lesson.content.replace(/\s+/g, ' ').slice(0, 140)
  return (
    <article className={`lcard ${sample ? 'sample' : ''}`}>
      <div className="lcard-top">
        <SubjectTile subject={b.lesson.subject} large />
        <button type="button" className="lcard-main" onClick={onOpen}>
          <strong>{b.lesson.title}</strong>
          <span className="lcard-meta">
            <span>{b.lesson.subject}</span>·<span>{b.lesson.grade}</span>
            {date && (
              <>
                ·<span>{new Date(date).toLocaleDateString('ar', { day: 'numeric', month: 'short' })}</span>
              </>
            )}
          </span>
        </button>
      </div>
      <p className="lcard-desc">{desc}</p>
      <div className="lcard-foot">
        {sample ? <span className="f-badge amber">درس نموذجي</span> : <span className="f-badge teal">{playableCount(b)} نشاطًا</span>}
        <span className="spacer" />
        {actions}
        <button type="button" className="btn btn-primary btn-sm" onClick={onOpen}>
          <Gamepad2 size={16} /> الألعاب
        </button>
      </div>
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
  const [subject, setSubject] = useState('')
  const [grade, setGrade] = useState('')
  const [view, setView] = useState<'grid' | 'list'>(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
    } catch {
      return 'grid'
    }
  })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const sampleBundles = useMemo<LessonBundle[]>(() => SAMPLE_LESSONS.map((l) => ({ lesson: l, ...buildLocal(l) })), [])

  useEffect(() => {
    if (!cloudEnabled) return
    fetchLessons()
      .then((l) => {
        setCloud(l)
        setStatus('online')
      })
      .catch(() => setStatus('offline'))
  }, [])

  const setViewSaved = (v: 'grid' | 'list') => {
    setView(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      /* ignore */
    }
  }

  const go = (b: LessonBundle, to = '/games') => {
    sound.play('whoosh')
    setBundle(b)
    nav(to)
  }

  const all = [...local.map((l) => l.bundle.lesson), ...SAMPLE_LESSONS]
  const subjects = [...new Set(all.map((l) => l.subject).filter(Boolean))]
  const grades = [...new Set(all.map((l) => l.grade).filter(Boolean))]

  const match = useMemo(() => {
    const n = normalize(q)
    return (b: { lesson: { title: string; subject: string; grade: string; content: string } }) =>
      (!n || normalize(`${b.lesson.title} ${b.lesson.subject} ${b.lesson.grade} ${b.lesson.content.slice(0, 300)}`).includes(n)) &&
      (!subject || b.lesson.subject === subject) &&
      (!grade || b.lesson.grade === grade)
  }, [q, subject, grade])

  const localShown = local.filter((l) => match(l.bundle))
  const cloudShown = cloud.map((c) => ({ c, b: toBundle(c) })).filter(({ b }) => match(b))
  const samplesShown = sampleBundles.filter((b) => match(b))
  const filtered = Boolean(q || subject || grade)

  const onImport = async (file?: File) => {
    if (!file) return
    try {
      const n = importLessons(await file.text())
      setLocal(localLessons())
      setMsg({ ok: true, text: `تم استيراد ${n} درس إلى هذا الجهاز.` })
      sound.play('stage')
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
    }
  }

  const gridClass = view === 'grid' ? 'lgrid' : 'llist'

  return (
    <div className="page">
      <PageHeader
        eyebrow="مكتبتي التعليمية"
        title="الدروس"
        lead="كل دروسك المحفوظة على هذا الجهاز، جاهزة للعب في الفصل. انقلها بين الأجهزة بالتصدير والاستيراد."
        actions={
          <>
            <label className="btn btn-soft file-btn">
              <Upload size={18} /> استيراد
              <input type="file" accept=".json,application/json" onChange={(e) => (void onImport(e.target.files?.[0]), (e.target.value = ''))} />
            </label>
            {local.length > 0 && (
              <button type="button" className="btn btn-soft" onClick={() => downloadLessons(local.map((l) => l.bundle))}>
                <Download size={18} /> تصدير الكل
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={() => (setBundle(null), nav('/create'))}>
              <Plus size={18} /> درس جديد
            </button>
          </>
        }
      />

      <div className="toolbar">
        <div className="search-f">
          <Search size={18} />
          <input type="search" placeholder="ابحث بعنوان الدرس أو محتواه…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="البحث في الدروس" />
        </div>
        <select value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="الصف">
          <option value="">كل الصفوف</option>
          {grades.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <div className="view-toggle" role="group" aria-label="طريقة العرض">
          <button type="button" className={view === 'grid' ? 'on' : ''} aria-pressed={view === 'grid'} onClick={() => setViewSaved('grid')} aria-label="عرض شبكي">
            <LayoutGrid size={18} />
          </button>
          <button type="button" className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setViewSaved('list')} aria-label="عرض قائمة">
            <List size={18} />
          </button>
        </div>
      </div>
      <div className="chips" role="group" aria-label="المادة">
        <button type="button" className={!subject ? 'on' : ''} onClick={() => setSubject('')}>
          كل المواد
        </button>
        {subjects.map((s) => (
          <button key={s} type="button" className={subject === s ? 'on' : ''} onClick={() => setSubject(subject === s ? '' : s)}>
            {s}
          </button>
        ))}
      </div>

      {msg && (
        <p className={msg.ok ? 'note ok' : 'error'} role={msg.ok ? 'status' : 'alert'} style={{ marginTop: '1rem' }}>
          {msg.text}
        </p>
      )}

      <section className="sec">
        <div className="sec-h">
          <h2>
            دروسي <span className="count">{local.length}</span>
          </h2>
        </div>
        {localShown.length === 0 ? (
          filtered && local.length > 0 ? (
            <EmptyState icon={Search} title="لا توجد نتائج" text="جرّب كلمة بحث أخرى أو أزل عوامل التصفية." />
          ) : (
            <EmptyState icon={BookOpen} title="مكتبتك فارغة" text="أنشئ درسك الأول واحفظه، أو استورد ملف دروس صدّرته من جهاز آخر.">
              <button type="button" className="btn btn-primary" onClick={() => (setBundle(null), nav('/create'))}>
                <Plus size={18} /> إنشاء درس
              </button>
            </EmptyState>
          )
        ) : (
          <div className={gridClass}>
            {localShown.map((l) => (
              <LessonCard
                key={l.bundle.lesson.id}
                b={l.bundle}
                date={l.savedAt}
                onOpen={() => go(l.bundle)}
                actions={
                  <>
                    <button type="button" className="icon-btn" title="تعديل نص الدرس" aria-label={`تعديل نص ${l.bundle.lesson.title}`} onClick={() => go(l.bundle, '/create')}>
                      <FilePenLine size={18} />
                    </button>
                    <button type="button" className="icon-btn" title="تعديل الأسئلة" aria-label={`تعديل أسئلة ${l.bundle.lesson.title}`} onClick={() => go(l.bundle, '/review')}>
                      <ListChecks size={18} />
                    </button>
                    <button type="button" className="icon-btn" title="تصدير" aria-label={`تصدير ${l.bundle.lesson.title}`} onClick={() => downloadLessons([l.bundle])}>
                      <Download size={18} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      title="حذف"
                      aria-label={`حذف ${l.bundle.lesson.title}`}
                      onClick={() => {
                        if (!window.confirm(`حذف «${l.bundle.lesson.title}» من هذا الجهاز؟`)) return
                        deleteLocal(l.bundle.lesson.id)
                        setLocal(localLessons())
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </>
                }
              />
            ))}
          </div>
        )}
      </section>

      {cloudEnabled && (
        <section className="sec">
          <div className="sec-h">
            <h2>
              <Cloud size={20} /> المكتبة السحابية <span className="count">{cloud.length}</span>
            </h2>
            <span className="muted small">
              {status === 'loading' ? 'جارٍ التحديث…' : status === 'online' ? 'محدّثة' : 'غير متصل — نعرض آخر نسخة'}
            </span>
          </div>
          {cloudShown.length > 0 && (
            <div className={gridClass}>
              {cloudShown.map(({ c, b }) => (
                <LessonCard key={c.id} b={b} date={c.updated_at} onOpen={() => go(b)} />
              ))}
            </div>
          )}
        </section>
      )}

      {samplesShown.length > 0 && (
        <section className="sec">
          <div className="sec-h">
            <h2>
              دروس نموذجية <span className="count">{samplesShown.length}</span>
            </h2>
            <span className="muted small">جرّبها لترى كيف تعمل الألعاب — احفظ نسخة لتعدّلها</span>
          </div>
          <div className={gridClass}>
            {samplesShown.map((b) => (
              <LessonCard key={b.lesson.id} sample b={b} onOpen={() => go(b)} />
            ))}
          </div>
        </section>
      )}
      {cloudEnabled && (
        <p className="muted small center sec">
          <Link to="/teacher">إدارة المزامنة السحابية</Link>
        </p>
      )}
    </div>
  )
}
