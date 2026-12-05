import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cachedLessons, deleteLesson, deleteLocal, downloadLessons, fetchLessons, localLessons, toBundle, type LocalLesson, type SavedLesson } from '../lib/lessons'
import { arabicError, cloudEnabled, supabase, useSession } from '../lib/supabase'
import { useStore, type LessonBundle } from '../state/store'
import { playableCount } from './LessonsLibrary'

function AuthForm() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMsg(null)
    try {
      const res = mode === 'in' ? await supabase.auth.signInWithPassword({ email, password }) : await supabase.auth.signUp({ email, password })
      if (res.error) setMsg({ ok: false, text: arabicError(res.error) })
      else if (mode === 'up' && !res.data.session) {
        setMsg({ ok: true, text: 'تم إنشاء الحساب. افتح رسالة التأكيد في بريدك ثم سجّل الدخول.' })
        setMode('in')
      }
    } catch (err) {
      setMsg({ ok: false, text: arabicError(err) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="card auth-card" onSubmit={submit}>
      <h3>{mode === 'in' ? 'تسجيل الدخول للمزامنة السحابية' : 'إنشاء حساب معلم'}</h3>
      <p className="muted small">اختياري: لرفع الدروس إلى مكتبة مشتركة تظهر على كل الأجهزة.</p>
      <div className="field">
        <label htmlFor="email">البريد الإلكتروني</label>
        <input id="email" type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="password">كلمة المرور</label>
        <input id="password" type="password" dir="ltr" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
      </div>
      {msg && (
        <p className={msg.ok ? 'note ok' : 'error'} role="alert">
          {msg.text}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
        {busy ? '…' : mode === 'in' ? 'دخول' : 'إنشاء الحساب'}
      </button>
      <button type="button" className="btn btn-ghost" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
        {mode === 'in' ? 'ليس لديك حساب؟ أنشئ حسابًا' : 'لديك حساب؟ سجّل الدخول'}
      </button>
    </form>
  )
}

function LessonRow({ b, date, onDelete }: { b: LessonBundle; date: string; onDelete: () => void }) {
  const nav = useNavigate()
  const { setBundle } = useStore()
  return (
    <article className="my-lesson">
      <div>
        <strong>{b.lesson.title}</strong>
        <span className="muted small">
          {b.lesson.subject} · {b.lesson.grade} · 🎮 {playableCount(b)} لعبة · {new Date(date).toLocaleDateString('ar')}
        </span>
      </div>
      <div className="row">
        <button type="button" className="btn btn-soft btn-sm" onClick={() => (setBundle(b), nav('/games'))}>
          ▶ فتح
        </button>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => (setBundle(b), nav('/review'))}>
          ✏️ الأسئلة
        </button>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => (setBundle(b), nav('/lesson'))}>
          📝 النص
        </button>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => downloadLessons([b])}>
          ⬇ تصدير
        </button>
        <button type="button" className="btn btn-ghost btn-sm danger" onClick={onDelete}>
          🗑 حذف
        </button>
      </div>
    </article>
  )
}

export function Teacher() {
  const session = useSession()
  const nav = useNavigate()
  const { setBundle } = useStore()
  const [local, setLocal] = useState<LocalLesson[]>(localLessons)
  const [cloud, setCloud] = useState<SavedLesson[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!session) return
    setCloud(cachedLessons().filter((l) => l.owner_id === session.user.id))
    fetchLessons()
      .then((all) => setCloud(all.filter((l) => l.owner_id === session.user.id)))
      .catch((e) => setError(e.message))
  }, [session])

  return (
    <div className="page teacher-page">
      <div className="page-head">
        <div>
          <p className="eyebrow">لوحة المعلم</p>
          <h1>تحضير الدروس</h1>
          <p className="lead">حضّر الدرس واحفظه، ثم افتحه في الفصل بضغطة واحدة. لنقله إلى جهاز الفصل: «تصدير» هنا ثم «استيراد» هناك.</p>
        </div>
        {session && (
          <div className="row">
            <span className="muted small" dir="ltr">
              {session.user.email}
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => void supabase?.auth.signOut()}>
              تسجيل الخروج
            </button>
          </div>
        )}
      </div>

      <ol className="prep-steps">
        <li>
          <span>1</span>أدخل نص الدرس
        </li>
        <li>
          <span>2</span>راجع الألعاب والأسئلة
        </li>
        <li>
          <span>3</span>احفظ أو صدّر ملفًا
        </li>
        <li>
          <span>4</span>افتحه في الفصل
        </li>
      </ol>
      <div className="center-row">
        <button
          type="button"
          className="btn btn-primary btn-xl"
          onClick={() => {
            setBundle(null)
            nav('/lesson')
          }}
        >
          ＋ تحضير درس جديد
        </button>
      </div>

      <section className="section">
        <h2>دروسي على هذا الجهاز ({local.length})</h2>
        {local.length === 0 ? (
          <p className="muted">لم تحفظ أي درس على هذا الجهاز بعد.</p>
        ) : (
          <div className="my-lessons">
            {local.map((l) => (
              <LessonRow
                key={l.bundle.lesson.id}
                b={l.bundle}
                date={l.savedAt}
                onDelete={() => {
                  if (!window.confirm(`حذف «${l.bundle.lesson.title}» من هذا الجهاز؟`)) return
                  deleteLocal(l.bundle.lesson.id)
                  setLocal(localLessons())
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <h2>☁️ المزامنة السحابية</h2>
        {!cloudEnabled ? (
          <p className="note">المزامنة السحابية غير مفعّلة على هذا الموقع، وكل شيء يعمل بدونها. يمكن تفعيلها لاحقًا بإضافة إعدادات Supabase (راجع README).</p>
        ) : session === undefined ? (
          <p className="muted">…</p>
        ) : !session ? (
          <AuthForm />
        ) : (
          <>
            {error && <p className="error">{error}</p>}
            {cloud.length === 0 ? (
              <p className="muted">لم ترفع أي درس إلى السحابة بعد. افتح درسًا واضغط «رفع إلى السحابة».</p>
            ) : (
              <div className="my-lessons">
                {cloud.map((l) => (
                  <LessonRow
                    key={l.id}
                    b={toBundle(l)}
                    date={l.updated_at}
                    onDelete={async () => {
                      if (!window.confirm(`حذف «${l.title}» من المكتبة السحابية نهائيًا؟`)) return
                      try {
                        await deleteLesson(l.id)
                        setCloud((ls) => ls.filter((x) => x.id !== l.id))
                      } catch (e) {
                        setError((e as Error).message)
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>
      <p className="center">
        <Link to="/">← العودة إلى مكتبة الدروس</Link>
      </p>
    </div>
  )
}
