import { BookOpen, Clock, Disc3, Gamepad2, Library, Plus, Sparkles, Timer, Trophy, Users, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { buildLocal } from '../ai/client'
import { sound } from '../audio/sound'
import { GAMES, suggestGames } from '../engine/catalog'
import { SAMPLE_LESSONS } from '../engine/samples'
import { listSessions } from '../lib/history'
import { localLessons } from '../lib/lessons'
import { useStore, type LessonBundle } from '../state/store'
import { EmptyState, GAME_VISUAL, GameBadge, SubjectTile } from '../ui/kit'
import { quickConfig } from './GamesPage'
import { playableCount } from './LessonsLibrary'

const NAME_KEY = 'droos:teacher-name'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'صباح الخير' : 'مساء الخير'
}

export function relTime(iso: string) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000
  if (d < 60) return 'الآن'
  if (d < 3600) return `قبل ${Math.round(d / 60)} دقيقة`
  if (d < 86400) return `قبل ${Math.round(d / 3600)} ساعة`
  if (d < 86400 * 7) return `قبل ${Math.round(d / 86400)} يوم`
  return new Date(iso).toLocaleDateString('ar', { day: 'numeric', month: 'short' })
}

export function Dashboard() {
  const nav = useNavigate()
  const { setBundle, setSession } = useStore()
  const lessons = useMemo(() => localLessons(), [])
  const sessions = useMemo(() => listSessions(), [])
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem(NAME_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const activities = lessons.reduce((n, l) => n + playableCount(l.bundle), 0)
  const recentLesson = lessons[0]?.bundle

  const open = (b: LessonBundle) => {
    sound.play('whoosh')
    setBundle(b)
    nav('/games')
  }
  const reco = recentLesson ? suggestGames(recentLesson.analysis, recentLesson.content).filter((s) => s.ok).slice(0, 4) : []
  const playReco = (gameId: string) => {
    if (!recentLesson) return
    const g = GAMES.find((x) => x.id === gameId)!
    setBundle(recentLesson)
    if (g.id === 'wheel') return nav('/wheel')
    setSession(quickConfig(g, recentLesson.content))
    nav('/play')
  }

  return (
    <div className="page">
      <section className="welcome">
        <div>
          <p className="eyebrow">مساحة عملك التعليمية</p>
          <h1>
            {greeting()}
            {name ? `، أ. ${name}` : ''}
          </h1>
          <p>
            حوّل درس اليوم إلى نشاط تفاعلي في دقائق: اكتب الدرس، وسيقترح فطين الألعاب المناسبة ويجهّز أسئلتها من محتوى الدرس نفسه.
          </p>
          {!name && (
            <p className="small" style={{ marginTop: '0.6rem' }}>
              اسمك (اختياري):{' '}
              <input
                className="welcome-name"
                placeholder="اكتب اسمك"
                aria-label="اسم المعلم"
                onBlur={(e) => {
                  const v = e.target.value.trim()
                  if (!v) return
                  setName(v)
                  try {
                    localStorage.setItem(NAME_KEY, v)
                  } catch {
                    /* ignore */
                  }
                }}
              />
            </p>
          )}
        </div>
        <button type="button" className="btn btn-primary btn-xl" onClick={() => (setBundle(null), nav('/create'))}>
          <Plus size={20} /> إنشاء درس جديد
        </button>
      </section>

      <div className="stats">
        <div className="stat">
          <span className="stat-ic tone-primary">
            <BookOpen size={22} />
          </span>
          <div>
            <strong>{lessons.length}</strong>
            <span>درس محفوظ</span>
          </div>
        </div>
        <div className="stat">
          <span className="stat-ic tone-teal">
            <Gamepad2 size={22} />
          </span>
          <div>
            <strong>{activities}</strong>
            <span>نشاطًا جاهزًا من دروسك</span>
          </div>
        </div>
        <div className="stat">
          <span className="stat-ic tone-amber">
            <Trophy size={22} />
          </span>
          <div>
            <strong>{sessions.length}</strong>
            <span>جلسة لعب في الفصل</span>
          </div>
        </div>
        <div className="stat">
          <span className="stat-ic tone-rose">
            <Sparkles size={22} />
          </span>
          <div>
            <strong>{GAMES.length}</strong>
            <span>قالب لعبة متاح</span>
          </div>
        </div>
      </div>

      <section className="sec">
        <div className="quick">
          <button type="button" onClick={() => (setBundle(null), nav('/create'))}>
            <span className="stat-ic tone-primary">
              <Plus size={22} />
            </span>
            <span>
              <strong>درس جديد</strong>
              <small>معالج من 6 خطوات</small>
            </span>
          </button>
          <Link to="/library">
            <span className="stat-ic tone-teal">
              <Library size={22} />
            </span>
            <span>
              <strong>مكتبتي التعليمية</strong>
              <small>الدروس والاستيراد والتصدير</small>
            </span>
          </Link>
          <Link to="/games-library">
            <span className="stat-ic tone-amber">
              <Gamepad2 size={22} />
            </span>
            <span>
              <strong>مكتبة الألعاب</strong>
              <small>{GAMES.length} لعبة تعليمية</small>
            </span>
          </Link>
          <Link to="/wheel">
            <span className="stat-ic tone-rose">
              <Disc3 size={22} />
            </span>
            <span>
              <strong>عجلة الطلاب</strong>
              <small>اختيار عشوائي ونقاط</small>
            </span>
          </Link>
        </div>
      </section>

      <div className="dash-grid sec">
        <section>
          <div className="sec-h">
            <h2>الدروس الأخيرة</h2>
            {lessons.length > 0 && <Link to="/library">عرض الكل ←</Link>}
          </div>
          {lessons.length === 0 ? (
            <EmptyState icon={BookOpen} title="لم تحفظ أي درس بعد" text="أنشئ أول درس، أو جرّب أحد الدروس النموذجية لترى كيف يحوّله فطين إلى ألعاب.">
              <button type="button" className="btn btn-primary" onClick={() => (setBundle(null), nav('/create'))}>
                <Plus size={18} /> إنشاء درس
              </button>
              <button type="button" className="btn btn-soft" onClick={() => open({ lesson: SAMPLE_LESSONS[0], ...buildLocal(SAMPLE_LESSONS[0]) })}>
                جرّب درسًا نموذجيًا
              </button>
            </EmptyState>
          ) : (
            <div className="list-f">
              {lessons.slice(0, 5).map((l) => (
                <button key={l.bundle.lesson.id} type="button" className="list-f-row" onClick={() => open(l.bundle)}>
                  <SubjectTile subject={l.bundle.lesson.subject} />
                  <span className="grow">
                    <strong>{l.bundle.lesson.title}</strong>
                    <small>
                      {l.bundle.lesson.subject} · {l.bundle.lesson.grade} · {playableCount(l.bundle)} لعبة
                    </small>
                  </span>
                  <span className="muted small">{relTime(l.savedAt)}</span>
                </button>
              ))}
            </div>
          )}

          <div className="sec-h sec">
            <h2>{recentLesson ? `أنشطة مقترحة لدرس «${recentLesson.lesson.title}»` : 'أنشطة مقترحة'}</h2>
            <Link to="/games-library">مكتبة الألعاب ←</Link>
          </div>
          {reco.length === 0 ? (
            <EmptyState icon={Sparkles} title="ستظهر الاقتراحات هنا" text="بعد حفظ أول درس، يقترح فطين الألعاب الأنسب لمحتواه." />
          ) : (
            <div className="reco">
              {reco.map((s) => (
                <button key={s.game.id} type="button" className="reco-card" style={{ ['--g' as string]: GAME_VISUAL[s.game.id].color }} onClick={() => playReco(s.game.id)}>
                  <span className="reco-ic">
                    <GameBadge id={s.game.id} size={22} />
                  </span>
                  <span>
                    <strong>{s.game.name}</strong>
                    <small>ابدأ فورًا</small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <aside>
          <div className="sec-h">
            <h2>آخر الجلسات</h2>
            {sessions.length > 0 && <Link to="/results">التقارير ←</Link>}
          </div>
          {sessions.length === 0 ? (
            <EmptyState icon={Clock} title="لا توجد جلسات بعد" text="عند انتهاء أي لعبة في الفصل تُسجَّل نتيجتها هنا (على هذا الجهاز فقط)." />
          ) : (
            <div className="list-f">
              {sessions.slice(0, 5).map((s) => {
                const top = [...s.teams].sort((a, b) => b.score - a.score)[0]
                return (
                  <Link key={s.id} to="/results" className="list-f-row">
                    <span className="subj tone-primary">
                      <Trophy size={20} />
                    </span>
                    <span className="grow">
                      <strong>{s.gameName}</strong>
                      <small>
                        {s.lessonTitle} · {top ? `الأعلى: ${top.name} (${top.score})` : ''}
                      </small>
                    </span>
                    <span className="muted small">{relTime(s.date)}</span>
                  </Link>
                )
              })}
            </div>
          )}

          <div className="sec-h sec">
            <h2>أدوات الفصل</h2>
            <Link to="/tools">الكل ←</Link>
          </div>
          <div className="list-f">
            <Link to="/wheel" className="list-f-row">
              <span className="subj tone-rose">
                <Disc3 size={20} />
              </span>
              <span className="grow">
                <strong>عجلة الطلاب</strong>
                <small>أسئلة الدرس ونقاط لكل طالب</small>
              </span>
            </Link>
            <Link to="/tools#picker" className="list-f-row">
              <span className="subj tone-teal">
                <Users size={20} />
              </span>
              <span className="grow">
                <strong>اختيار عشوائي وتقسيم الفرق</strong>
                <small>من قائمة طلاب الفصل</small>
              </span>
            </Link>
            <Link to="/tools#timer" className="list-f-row">
              <span className="subj tone-amber">
                <Timer size={20} />
              </span>
              <span className="grow">
                <strong>مؤقت النشاط</strong>
                <small>عدّ تنازلي كبير للعرض</small>
              </span>
            </Link>
            <Link to="/tools" className="list-f-row">
              <span className="subj tone-primary">
                <Wrench size={20} />
              </span>
              <span className="grow">
                <strong>كل الأدوات</strong>
              </span>
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
