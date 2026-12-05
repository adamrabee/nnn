import { BarChart3, CheckCircle2, Gamepad2, Trash2, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { clearSessions, listSessions } from '../lib/history'
import { EmptyState, GAME_VISUAL, GameBadge, PageHeader } from '../ui/kit'
import type { GameId } from '../engine/types'
import { relTime } from './Dashboard'

export function Results() {
  const [sessions, setSessions] = useState(listSessions)
  const stats = useMemo(() => {
    const byGame = new Map<string, { name: string; id: string; n: number }>()
    let correct = 0
    let total = 0
    for (const s of sessions) {
      const g = byGame.get(s.gameId) ?? { name: s.gameName, id: s.gameId, n: 0 }
      g.n++
      byGame.set(s.gameId, g)
      correct += s.correct
      total += s.total
    }
    return { games: [...byGame.values()].sort((a, b) => b.n - a.n), correct, total, lessons: new Set(sessions.map((s) => s.lessonId)).size }
  }, [sessions])

  return (
    <div className="page">
      <PageHeader
        eyebrow="النتائج والتقارير"
        title="نتائج الجلسات"
        lead="ملخص الألعاب التي لُعبت في الفصل على هذا الجهاز — على مستوى الفرق فقط، دون سجلات فردية للطلاب."
        actions={
          sessions.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost danger"
              onClick={() => {
                if (!window.confirm('حذف سجل كل الجلسات من هذا الجهاز؟')) return
                clearSessions()
                setSessions([])
              }}
            >
              <Trash2 size={18} /> مسح السجل
            </button>
          )
        }
      />
      {sessions.length === 0 ? (
        <EmptyState icon={BarChart3} title="لا توجد نتائج بعد" text="العب أي لعبة حتى النهاية مع الفصل، وستظهر نتيجتها هنا تلقائيًا.">
          <Link to="/games-library" className="btn btn-primary">
            <Gamepad2 size={18} /> مكتبة الألعاب
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="stats">
            <div className="stat">
              <span className="stat-ic tone-primary">
                <Trophy size={22} />
              </span>
              <div>
                <strong>{sessions.length}</strong>
                <span>جلسة</span>
              </div>
            </div>
            <div className="stat">
              <span className="stat-ic tone-teal">
                <CheckCircle2 size={22} />
              </span>
              <div>
                <strong>{stats.total ? Math.round((stats.correct / stats.total) * 100) : 0}%</strong>
                <span>نسبة الإجابات الصحيحة</span>
              </div>
            </div>
            <div className="stat">
              <span className="stat-ic tone-amber">
                <Gamepad2 size={22} />
              </span>
              <div>
                <strong>{stats.games.length}</strong>
                <span>لعبة مختلفة</span>
              </div>
            </div>
            <div className="stat">
              <span className="stat-ic tone-rose">
                <BarChart3 size={22} />
              </span>
              <div>
                <strong>{stats.lessons}</strong>
                <span>درسًا لُعب</span>
              </div>
            </div>
          </div>

          <div className="dash-grid sec">
            <section>
              <div className="sec-h">
                <h2>كل الجلسات</h2>
              </div>
              <div className="list-f">
                {sessions.map((s) => {
                  const ranked = [...s.teams].sort((a, b) => b.score - a.score)
                  const v = GAME_VISUAL[s.gameId as GameId]
                  return (
                    <div key={s.id} className="list-f-row res-row">
                      <span className="reco-ic" style={{ background: v?.color ?? 'var(--f-primary)' }}>
                        {v ? <GameBadge id={s.gameId as GameId} size={20} /> : <Gamepad2 size={20} />}
                      </span>
                      <span className="grow">
                        <strong>{s.gameName}</strong>
                        <small>
                          {s.lessonTitle} · {relTime(s.date)} · {s.correct}/{s.total} صحيحة
                        </small>
                      </span>
                      <span className="podium-mini">
                        {ranked.slice(0, 3).map((t, i) => (
                          <span key={i} className="team-pill" style={{ ['--tc' as string]: t.color }}>
                            <i /> {i === 0 && ranked.length > 1 ? <Trophy size={12} /> : null} {t.name} · {t.score}
                          </span>
                        ))}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
            <aside>
              <div className="sec-h">
                <h2>الألعاب الأكثر استخدامًا</h2>
              </div>
              <div className="card bars">
                {stats.games.slice(0, 8).map((g) => (
                  <div key={g.id} className="bar-row">
                    <span>{g.name}</span>
                    <span className="bar">
                      <span style={{ width: `${(g.n / stats.games[0].n) * 100}%` }} />
                    </span>
                    <span className="muted">{g.n}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  )
}
