import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Cpu,
  Gamepad2,
  Info,
  Lightbulb,
  ListChecks,
  Loader2,
  Play,
  Sparkles,
  Star,
  Target,
  Tags,
  Wand2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { buildLocal, buildWithAi, fetchAiStatus, type AiStatus } from '../ai/client'
import { sound } from '../audio/sound'
import { SaveToLibrary } from '../components/SaveToLibrary'
import { uid } from '../engine/arabic'
import { GAMES, suggestGames, type GameDef } from '../engine/catalog'
import { SAMPLE_LESSONS } from '../engine/samples'
import type { Lesson } from '../engine/types'
import { useStore } from '../state/store'
import { GAME_VISUAL, GameBadge, PageHeader, STRUCTURE_ACTIVITY, SubjectTile } from '../ui/kit'
import { quickConfig } from './GamesPage'
import { Review } from './Review'

const SUBJECTS = ['العلوم', 'اللغة العربية', 'التربية الإسلامية', 'الرياضيات', 'الدراسات الاجتماعية', 'اللغة الإنجليزية', 'الحاسب والتقنية', 'أخرى']
const GRADES = ['الصف الأول', 'الصف الثاني', 'الصف الثالث', 'الصف الرابع', 'الصف الخامس', 'الصف السادس', 'المرحلة المتوسطة', 'المرحلة الثانوية']
const STEPS = [
  { t: 'معلومات الدرس', s: 'المادة والصف والعنوان' },
  { t: 'محتوى الدرس', s: 'النص الذي ستُبنى منه الألعاب' },
  { t: 'التحليل', s: 'المفاهيم والأهداف والأسئلة' },
  { t: 'المراجعة', s: 'عدّل الأسئلة قبل اللعب' },
  { t: 'اختيار الألعاب', s: 'الأنسب لهذا الدرس' },
  { t: 'الحفظ', s: 'على هذا الجهاز أو ملف' },
]
const PIPE = ['قراءة الدرس', 'استخراج المفاهيم والتعريفات', 'تحديد الأهداف وبنية الدرس', 'توليد الأسئلة ومستويات الصعوبة', 'تجهيز محتوى الألعاب']

export function CreateLesson() {
  const nav = useNavigate()
  const { bundle, setBundle, setSession } = useStore()
  const editing = bundle && !bundle.lesson.id.startsWith('sample-') ? bundle : null
  const [lesson, setLesson] = useState<Lesson>(() => editing?.lesson ?? { id: uid('lesson'), title: '', subject: SUBJECTS[0], grade: GRADES[3], content: '' })
  const [step, setStep] = useState(0)
  const [mode, setMode] = useState<'local' | 'ai'>('local')
  const [ai, setAi] = useState<AiStatus>({ ai: false, model: null })
  const [busy, setBusy] = useState(-1)
  const [error, setError] = useState('')

  useEffect(() => {
    void fetchAiStatus().then(setAi)
  }, [])

  // Analysis is valid only while the store holds THIS lesson with the same text.
  const analyzed = bundle && bundle.lesson.id === lesson.id && bundle.lesson.content === lesson.content && bundle.lesson.title === lesson.title ? bundle : null
  const set = (k: keyof Lesson, v: string) => setLesson((l) => ({ ...l, [k]: v }))
  const words = lesson.content.trim() ? lesson.content.trim().split(/\s+/).length : 0
  const infoOk = lesson.title.trim().length > 1
  const contentOk = words >= 15
  const maxStep = !infoOk ? 0 : !contentOk ? 1 : analyzed ? 5 : 2

  const analyze = async () => {
    setError('')
    sound.play('reveal')
    setBusy(0)
    const tick = async (n: number) => {
      for (let i = 0; i <= n; i++) {
        setBusy(i)
        await new Promise((r) => setTimeout(r, 160))
      }
    }
    try {
      const fresh = { ...lesson, title: lesson.title.trim() }
      const result = mode === 'ai' ? (await Promise.all([buildWithAi(fresh), tick(2)]))[0] : buildLocal(fresh)
      await tick(PIPE.length - 1)
      setBundle({ lesson: fresh, ...result, remoteId: bundle?.lesson.id === fresh.id ? bundle.remoteId : undefined })
      setLesson(fresh)
      sound.play('stage')
      setStep(2)
    } catch (e) {
      setError(`${(e as Error).message} يمكنك استخدام التحليل المحلي بدلًا من ذلك.`)
      sound.play('wrong')
    } finally {
      setBusy(-1)
    }
  }

  const suggestions = useMemo(() => (analyzed ? suggestGames(analyzed.analysis, analyzed.content) : []), [analyzed])
  const play = (g: GameDef) => {
    if (!analyzed) return
    sound.unlock()
    if (g.id === 'wheel') return nav('/wheel')
    setSession(quickConfig(g, analyzed.content))
    nav('/play')
  }

  const go = (n: number) => n <= maxStep && setStep(n)

  return (
    <div className="page">
      <PageHeader eyebrow={editing ? 'تعديل درس' : 'درس جديد'} title={lesson.title.trim() || 'إنشاء درس جديد'} lead="ستة خطوات قصيرة: من نص الدرس إلى ألعاب جاهزة للفصل." />
      <div className="wizard">
        <ol className="steps-f" aria-label="خطوات إنشاء الدرس">
          {STEPS.map((s, i) => (
            <li key={i} className={i === step ? 'now' : i < step ? 'done' : ''}>
              <button type="button" onClick={() => go(i)} disabled={i > maxStep} aria-current={i === step ? 'step' : undefined}>
                <span className="step-dot">{i < step ? <Check size={16} /> : i + 1}</span>
                <span className="step-text">
                  {s.t}
                  <small>{s.s}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="wpanel" key={step}>
          {step === 0 && (
            <>
              <h2>معلومات الدرس</h2>
              <p className="lead">اختر المادة والصف واكتب عنوان الدرس.</p>
              <div className="field">
                <label>المادة</label>
                <div className="choice-grid">
                  {SUBJECTS.map((s) => (
                    <button key={s} type="button" className={`choice ${lesson.subject === s ? 'on' : ''}`} aria-pressed={lesson.subject === s} onClick={() => set('subject', s)}>
                      <SubjectTile subject={s} /> {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="grade">الصف</label>
                  <select id="grade" value={lesson.grade} onChange={(e) => set('grade', e.target.value)}>
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="title">عنوان الدرس</label>
                  <input id="title" value={lesson.title} onChange={(e) => set('title', e.target.value)} placeholder="مثال: دورة الماء في الطبيعة" autoFocus />
                </div>
              </div>
              <div className="wnav">
                <span />
                <button type="button" className="btn btn-primary btn-lg" disabled={!infoOk} onClick={() => setStep(1)}>
                  التالي: محتوى الدرس <ChevronLeft size={18} />
                </button>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2>محتوى الدرس</h2>
              <p className="lead">الصق نص الدرس أو اكتبه. ستُبنى كل الأسئلة من هذا النص فقط — لا تُضاف معلومات من خارجه.</p>
              <div className="tips-f">
                <div className="tip-f">
                  <Lightbulb size={18} />
                  <span>
                    التعريفات بصيغة: <b>المصطلح هو …</b>
                  </span>
                </div>
                <div className="tip-f">
                  <ListChecks size={18} />
                  <span>
                    المراحل كقائمة مرقّمة بعد سطر مثل: <b>مراحل …:</b>
                  </span>
                </div>
                <div className="tip-f">
                  <Tags size={18} />
                  <span>
                    التصنيفات: <b>أنواع الصخور: نارية، رسوبية، متحولة</b>
                  </span>
                </div>
              </div>
              <textarea
                className="editor-f"
                value={lesson.content}
                onChange={(e) => set('content', e.target.value)}
                aria-label="نص الدرس"
                placeholder={'اكتب الدرس هنا…\n\nمثال:\nالتبخر هو تحول الماء من الحالة السائلة إلى الحالة الغازية.\nمراحل دورة الماء:\n1. التبخر\n2. التكاثف\n3. الهطول'}
              />
              <div className="editor-meta">
                <span>
                  {words} كلمة {words > 0 && words < 15 && '— اكتب 15 كلمة على الأقل'}
                </span>
                <span className="row">
                  {navigator.clipboard?.readText && (
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={async () => {
                        try {
                          const t = await navigator.clipboard.readText()
                          if (t) set('content', lesson.content ? `${lesson.content}\n${t}` : t)
                        } catch {
                          setError('لم يسمح المتصفح بالقراءة من الحافظة. استخدم Ctrl+V داخل المربع.')
                        }
                      }}
                    >
                      <ClipboardPaste size={16} /> لصق من الحافظة
                    </button>
                  )}
                  <select aria-label="درس نموذجي" value="" onChange={(e) => {
                    const s = SAMPLE_LESSONS.find((x) => x.id === e.target.value)
                    if (s) setLesson({ ...s, id: lesson.id, title: lesson.title.trim() || s.title })
                  }}>
                    <option value="">أو استخدم درسًا نموذجيًا…</option>
                    {SAMPLE_LESSONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </span>
              </div>

              <div className="mode-row" role="radiogroup" aria-label="طريقة التحليل">
                <label className={`mode-f ${mode === 'local' ? 'on' : ''}`}>
                  <input type="radio" name="mode" checked={mode === 'local'} onChange={() => setMode('local')} />
                  <span>
                    <strong>
                      <Cpu size={16} /> تحليل محلي
                    </strong>
                    داخل المتصفح بقواعد محددة. سريع ويعمل بدون إنترنت، ولا يُرسل النص لأي جهة.
                  </span>
                </label>
                <label className={`mode-f ${mode === 'ai' ? 'on' : ''} ${ai.ai ? '' : 'disabled'}`}>
                  <input type="radio" name="mode" checked={mode === 'ai'} disabled={!ai.ai} onChange={() => setMode('ai')} />
                  <span>
                    <strong>
                      <Sparkles size={16} /> تحليل بالذكاء الاصطناعي
                    </strong>
                    {ai.ai ? 'يُرسل نص الدرس فقط إلى الخادم، ونتحقق من كل سؤال مقابل نص الدرس.' : 'غير مفعّل على هذا الموقع — التحليل المحلي يعمل بالكامل.'}
                  </span>
                </label>
              </div>
              {error && (
                <p className="error" role="alert" style={{ marginTop: '1rem' }}>
                  {error}
                </p>
              )}
              {busy >= 0 && (
                <ul className="progress-f" aria-live="polite">
                  {PIPE.map((p, i) => (
                    <li key={p} className={i < busy ? 'done' : i === busy ? 'now' : ''}>
                      {i < busy ? <Check size={18} /> : i === busy ? <Loader2 size={18} className="spin" /> : <span style={{ width: 18 }} />} {p}
                    </li>
                  ))}
                </ul>
              )}
              <div className="wnav">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(0)}>
                  <ChevronRight size={18} /> السابق
                </button>
                <button type="button" className="btn btn-primary btn-lg" disabled={!contentOk || busy >= 0} onClick={analyze}>
                  <Wand2 size={18} /> {analyzed ? 'إعادة التحليل' : 'حلّل الدرس'}
                </button>
              </div>
            </>
          )}

          {step === 2 && analyzed && (
            <>
              <h2>نتيجة التحليل</h2>
              <p className="lead">
                {analyzed.content.generatedBy === 'ai' ? 'حُلّل بالذكاء الاصطناعي ثم تم التحقق منه مقابل نص الدرس.' : 'حُلّل محليًا داخل المتصفح — كل ما يلي مأخوذ من نص الدرس فقط.'}
              </p>
              <div className="kpis">
                <span className="kpi">
                  <strong>{analyzed.analysis.stats.words}</strong>كلمة
                </span>
                <span className="kpi">
                  <strong>{analyzed.analysis.concepts.length}</strong>مفهومًا
                </span>
                <span className="kpi">
                  <strong>{analyzed.content.mcq.length + analyzed.content.trueFalse.length}</strong>سؤالًا
                </span>
                <span className="kpi">
                  <strong>{suggestions.filter((s) => s.ok).length}</strong>لعبة مناسبة
                </span>
                {analyzed.analysis.structure.map((s) => (
                  <span key={s} className="f-badge primary">
                    {STRUCTURE_ACTIVITY[s]}
                  </span>
                ))}
              </div>
              {analyzed.aiNotes.length > 0 && (
                <p className="note">
                  <AlertTriangle size={16} /> {analyzed.aiNotes.join(' ')}
                </p>
              )}
              <div className="analysis-f">
                <div className="ablock">
                  <h3>
                    <BookOpen size={18} /> المفاهيم الرئيسية
                  </h3>
                  {analyzed.analysis.concepts.length ? (
                    <dl>
                      {analyzed.analysis.concepts.slice(0, 8).map((c) => (
                        <div key={c.id}>
                          <dt>{c.term}</dt>
                          <dd>{c.definition}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="muted small">لم نجد تعريفات صريحة. اكتبها بصيغة «المصطلح هو …» لنتائج أفضل.</p>
                  )}
                </div>
                <div className="ablock">
                  <h3>
                    <Star size={18} /> أهم المعلومات
                  </h3>
                  <ul>
                    {analyzed.analysis.keyPoints.slice(0, 6).map((k, i) => (
                      <li key={i}>{k}</li>
                    ))}
                  </ul>
                </div>
                <div className="ablock">
                  <h3>
                    <Tags size={18} /> المفردات
                  </h3>
                  <div className="chip-list">
                    {analyzed.analysis.terms.map((t) => (
                      <span key={t} className="chip">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="ablock">
                  <h3>
                    <Target size={18} /> الأهداف التعليمية
                  </h3>
                  <ul>
                    {analyzed.analysis.objectives.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>
                <div className="ablock">
                  <h3>
                    <ListChecks size={18} /> أسئلة مستخرجة
                  </h3>
                  <ul>
                    {analyzed.content.mcq.slice(0, 5).map((q) => (
                      <li key={q.id}>{q.prompt}</li>
                    ))}
                  </ul>
                </div>
                {(analyzed.analysis.sequences.length > 0 || analyzed.analysis.needsExplanation.length > 0) && (
                  <div className="ablock">
                    <h3>
                      <Info size={18} /> تسلسلات وملاحظات
                    </h3>
                    <ul>
                      {analyzed.analysis.sequences.map((s) => (
                        <li key={s.id}>
                          <b>{s.title}:</b> {s.steps.join(' ← ')}
                        </li>
                      ))}
                      {analyzed.analysis.needsExplanation.map((n, i) => (
                        <li key={i}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="wnav">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
                  <ChevronRight size={18} /> تعديل النص
                </button>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => setStep(3)}>
                  التالي: مراجعة الأسئلة <ChevronLeft size={18} />
                </button>
              </div>
            </>
          )}

          {step === 3 && analyzed && (
            <>
              <h2>مراجعة الأسئلة</h2>
              <p className="lead">عدّل أي سؤال أو احذفه — التغييرات تُطبّق على كل الألعاب مباشرة.</p>
              <Review embedded />
              <div className="wnav">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
                  <ChevronRight size={18} /> التحليل
                </button>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => setStep(4)}>
                  التالي: اختيار الألعاب <ChevronLeft size={18} />
                </button>
              </div>
            </>
          )}

          {step === 4 && analyzed && (
            <>
              <h2>الألعاب المناسبة لهذا الدرس</h2>
              <p className="lead">رتّبناها حسب ملاءمتها لمحتوى الدرس. الخمس الأولى هي الأنسب.</p>
              <div className="ggrid">
                {suggestions
                  .filter((s) => s.ok)
                  .map((s, i) => {
                    const v = GAME_VISUAL[s.game.id]
                    return (
                      <article key={s.game.id} className="gcard" style={{ ['--g' as string]: v.color }}>
                        <div className="gcard-art" style={{ height: 84 }}>
                          <span className="gcard-badge">
                            <GameBadge id={s.game.id} />
                          </span>
                          {i < 5 && <span className="gcard-cat">الأنسب #{i + 1}</span>}
                        </div>
                        <div className="gcard-b">
                          <h3>{s.game.name}</h3>
                          <p>{s.why}</p>
                        </div>
                        <div className="gcard-f">
                          <button type="button" className="btn btn-primary" onClick={() => play(s.game)}>
                            <Play size={17} /> العب الآن
                          </button>
                        </div>
                      </article>
                    )
                  })}
              </div>
              {GAMES.length > suggestions.filter((s) => s.ok).length && (
                <p className="muted small sec">
                  {GAMES.length - suggestions.filter((s) => s.ok).length} ألعاب غير متاحة لأن الدرس لا يحتوي على المحتوى اللازم لها (مثل المراحل أو التصنيفات).
                </p>
              )}
              <div className="wnav">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(3)}>
                  <ChevronRight size={18} /> المراجعة
                </button>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => setStep(5)}>
                  التالي: الحفظ <ChevronLeft size={18} />
                </button>
              </div>
            </>
          )}

          {step === 5 && analyzed && (
            <>
              <h2>احفظ الدرس</h2>
              <p className="lead">احفظه على هذا الجهاز ليظهر في «مكتبتي التعليمية»، أو صدّره ملفًا لفتحه على جهاز الفصل.</p>
              <div className="save-panel">
                <SubjectTile subject={analyzed.lesson.subject} large />
                <h3 style={{ margin: 0 }}>{analyzed.lesson.title}</h3>
                <p className="muted" style={{ margin: 0 }}>
                  {analyzed.lesson.subject} · {analyzed.lesson.grade} · {suggestions.filter((s) => s.ok).length} لعبة جاهزة
                </p>
                <SaveToLibrary />
              </div>
              <div className="wnav">
                <button type="button" className="btn btn-ghost" onClick={() => setStep(4)}>
                  <ChevronRight size={18} /> الألعاب
                </button>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => nav('/games')}>
                  <Gamepad2 size={18} /> افتح صفحة الدرس
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
