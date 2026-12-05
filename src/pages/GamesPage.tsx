import { FilePenLine, ListChecks, Play, Settings2, Sparkles } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { sound } from '../audio/sound'
import { SaveToLibrary } from '../components/SaveToLibrary'
import { pickTheme } from '../engine/adventure'
import { structureLabel, suggestGames, type GameDef } from '../engine/catalog'
import type { GeneratedContent } from '../engine/types'
import { makeTeams } from '../games/teams'
import { useStore } from '../state/store'
import { F_CATEGORIES, GAME_VISUAL, GameBadge, STRUCTURE_ACTIVITY, SubjectTile } from '../ui/kit'

/** One-tap start with classroom defaults (2 teams, all levels, no timer). */
export function quickConfig(game: GameDef, content: GeneratedContent) {
  const coop = game.category === 'adventure'
  const mode = coop ? ('cooperative' as const) : ('teams' as const)
  const count = game.available(content).count
  return {
    gameId: game.id,
    mode,
    teams: makeTeams(mode, 2),
    difficulty: 'all' as const,
    rounds: game.id === 'escape-room' ? 5 : Math.max(1, Math.min(8, count)),
    timerSeconds: null,
  }
}

export function GamesPage() {
  const { bundle, setSession } = useStore()
  const nav = useNavigate()
  if (!bundle) return <Navigate to="/" replace />
  const { lesson, analysis: a, content: c, aiNotes } = bundle
  const suggestions = suggestGames(a, c)
  const ok = suggestions.filter((s) => s.ok)
  const off = suggestions.filter((s) => !s.ok)
  const theme = pickTheme(lesson)

  const play = (g: GameDef) => {
    sound.unlock()
    sound.play('whoosh')
    if (g.id === 'wheel') return nav('/wheel')
    setSession(quickConfig(g, c))
    nav('/play')
  }

  const top = ok.slice(0, 5)

  const card = (g: GameDef, rank?: number) => {
    const v = GAME_VISUAL[g.id]
    return (
      <article key={g.id} className="gcard" style={{ ['--g' as string]: v.color }}>
        <div className="gcard-art" style={{ height: 88 }}>
          <span className="gcard-badge">
            <GameBadge id={g.id} />
          </span>
          {rank !== undefined && <span className="gcard-cat">الأنسب #{rank + 1}</span>}
        </div>
        <div className="gcard-b">
          <h3>{g.name}</h3>
          <p>{g.id === 'escape-room' ? `قصة «${theme.title}» — ${g.tagline}` : g.tagline}</p>
        </div>
        <div className="gcard-f">
          {g.id !== 'wheel' && (
            <Link to={`/setup/${g.id}`} className="btn btn-soft" aria-label={`إعدادات ${g.name}`}>
              <Settings2 size={17} /> إعداد
            </Link>
          )}
          <button type="button" className="btn btn-primary" onClick={() => play(g)}>
            <Play size={17} /> العب
          </button>
        </div>
      </article>
    )
  }

  return (
    <div className="page games-page">
      <section className="hub-head">
        <SubjectTile subject={lesson.subject} large />
        <div className="grow">
          <p className="eyebrow">
            {lesson.subject} · {lesson.grade}
          </p>
          <h1>{lesson.title}</h1>
          <div className="gcard-tags">
            <span className="f-badge teal">{ok.length} لعبة جاهزة</span>
            {a.structure.map((st) => (
              <span key={st} className="f-badge">
                {STRUCTURE_ACTIVITY[st]}
              </span>
            ))}
          </div>
        </div>
        <div className="ph-actions">
          <SaveToLibrary />
          <Link to="/review" className="btn btn-soft">
            <ListChecks size={18} /> الأسئلة
          </Link>
          <Link to="/create" className="btn btn-ghost">
            <FilePenLine size={18} /> النص
          </Link>
        </div>
      </section>

      {aiNotes.length > 0 && <p className="note">{aiNotes.join(' ')}</p>}

      <section className="sec">
        <div className="sec-h">
          <h2>
            <Sparkles size={20} /> الأنسب لهذا الدرس
          </h2>
        </div>
        <div className="ggrid">{top.map((s, i) => card(s.game, i))}</div>
      </section>

      {F_CATEGORIES.map((cat) => {
        const list = ok.slice(5).filter((s) => GAME_VISUAL[s.game.id].cat === cat.id)
        if (!list.length) return null
        return (
          <section key={cat.id} className="sec">
            <div className="sec-h">
              <h2>
                {cat.label} <span className="count">{list.length}</span>
              </h2>
            </div>
            <div className="ggrid">{list.map((s) => card(s.game))}</div>
          </section>
        )
      })}

      {off.length > 0 && (
        <details className="sec details">
          <summary>ألعاب غير متاحة لهذا الدرس ({off.length})</summary>
          <ul>
            {off.map((s) => (
              <li key={s.game.id}>
                <strong>{s.game.name}</strong>: {s.reason}
              </li>
            ))}
          </ul>
        </details>
      )}

      <details className="sec details">
        <summary>تحليل الدرس</summary>
        <div className="chip-list">
          {a.structure.map((st) => (
            <span key={st} className="chip">
              {structureLabel(st)}
            </span>
          ))}
          <span className="chip">
            {a.stats.words} كلمة · {a.stats.sentences} جملة · {c.generatedBy === 'ai' ? 'مولّد بالذكاء الاصطناعي' : 'مولّد محليًا'}
          </span>
        </div>
        <div className="analysis-f">
          <div className="ablock">
            <h3>الأهداف التعليمية</h3>
            <ul>{a.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
          </div>
          <div className="ablock">
            <h3>المفاهيم ({a.concepts.length})</h3>
            <dl>
              {a.concepts.map((cpt) => (
                <div key={cpt.id}>
                  <dt>{cpt.term}</dt>
                  <dd>{cpt.definition}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="ablock">
            <h3>أهم المعلومات</h3>
            <ul>{a.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>
          </div>
        </div>
      </details>
    </div>
  )
}
