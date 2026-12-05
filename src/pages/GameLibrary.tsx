import { Eye, Play, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { buildLocal } from '../ai/client'
import { sound } from '../audio/sound'
import { normalize } from '../engine/arabic'
import { GAMES, type GameDef } from '../engine/catalog'
import { SAMPLE_LESSONS } from '../engine/samples'
import { localLessons } from '../lib/lessons'
import { useStore, type LessonBundle } from '../state/store'
import { EmptyState, F_CATEGORIES, GAME_VISUAL, GameBadge, Modal, PageHeader, STRUCTURE_ACTIVITY, SubjectTile, type FCategory } from '../ui/kit'
import { quickConfig } from './GamesPage'

export function GameLibrary() {
  const nav = useNavigate()
  const { bundle, setBundle, setSession } = useStore()
  const [cat, setCat] = useState<FCategory | ''>('')
  const [q, setQ] = useState('')
  const [preview, setPreview] = useState<GameDef | null>(null)
  const [picking, setPicking] = useState<GameDef | null>(null)
  const lessons = useMemo(() => localLessons().map((l) => l.bundle), [])
  const samples = useMemo(() => SAMPLE_LESSONS.map((l) => ({ lesson: l, ...buildLocal(l) }) as LessonBundle), [])

  const shown = GAMES.filter((g) => (!cat || GAME_VISUAL[g.id].cat === cat) && (!q || normalize(`${g.name} ${g.tagline}`).includes(normalize(q))))

  const launch = (g: GameDef, b: LessonBundle) => {
    sound.unlock()
    sound.play('whoosh')
    setBundle(b)
    if (g.id === 'wheel') return nav('/wheel')
    setSession(quickConfig(g, b.content))
    nav('/play')
  }

  const start = (g: GameDef) => {
    if (bundle && g.available(bundle.content).ok) return launch(g, bundle)
    setPicking(g)
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="مكتبة الألعاب"
        title={`${GAMES.length} لعبة تعليمية`}
        lead={
          bundle
            ? `تعمل الألعاب بمحتوى الدرس المفتوح: «${bundle.lesson.title}». اختر لعبة وابدأ فورًا.`
            : 'كل لعبة تُبنى من محتوى درسك. اختر لعبة، ثم اختر الدرس الذي تريد اللعب به.'
        }
      />
      <div className="toolbar">
        <div className="search-f">
          <Search size={18} />
          <input type="search" placeholder="ابحث عن لعبة…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="البحث في الألعاب" />
        </div>
      </div>
      <div className="chips" role="group" aria-label="التصنيف">
        <button type="button" className={!cat ? 'on' : ''} onClick={() => setCat('')}>
          الكل ({GAMES.length})
        </button>
        {F_CATEGORIES.map((c) => {
          const n = GAMES.filter((g) => GAME_VISUAL[g.id].cat === c.id).length
          return n ? (
            <button key={c.id} type="button" className={cat === c.id ? 'on' : ''} onClick={() => setCat(cat === c.id ? '' : c.id)}>
              {c.label} ({n})
            </button>
          ) : null
        })}
      </div>

      {shown.length === 0 ? (
        <div className="sec">
          <EmptyState icon={Search} title="لا توجد ألعاب مطابقة" text="جرّب كلمة أخرى أو اختر «الكل»." />
        </div>
      ) : (
        F_CATEGORIES.filter((c) => !cat || c.id === cat).map((c) => {
          const list = shown.filter((g) => GAME_VISUAL[g.id].cat === c.id)
          if (!list.length) return null
          return (
            <section key={c.id} className="sec">
              <div className="sec-h">
                <h2>
                  {c.label} <span className="count">{list.length}</span>
                </h2>
              </div>
              <div className="ggrid">
                {list.map((g) => {
                  const v = GAME_VISUAL[g.id]
                  const av = bundle ? g.available(bundle.content) : null
                  return (
                    <article key={g.id} className={`gcard ${av && !av.ok ? 'off' : ''}`} style={{ ['--g' as string]: v.color }}>
                      <div className="gcard-art">
                        <span className="gcard-badge">
                          <GameBadge id={g.id} size={28} />
                        </span>
                        <span className="gcard-cat">{c.label.replace('ألعاب ', '')}</span>
                      </div>
                      <div className="gcard-b">
                        <h3>{g.name}</h3>
                        <p>{g.tagline}</p>
                        <div className="gcard-tags">
                          {g.fits.slice(0, 3).map((f) => (
                            <span key={f} className="f-badge">
                              {STRUCTURE_ACTIVITY[f]}
                            </span>
                          ))}
                        </div>
                      </div>
                      {av && !av.ok ? (
                        <p className="gcard-off-reason">غير متاحة للدرس المفتوح: {av.reason}</p>
                      ) : null}
                      <div className="gcard-f">
                        <button type="button" className="btn btn-soft" onClick={() => setPreview(g)}>
                          <Eye size={17} /> معاينة
                        </button>
                        <button type="button" className="btn btn-primary" onClick={() => start(g)}>
                          <Play size={17} /> ابدأ
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          )
        })
      )}

      {preview && (
        <Modal
          title={
            <span className="row" style={{ gap: '0.6rem' }}>
              <span className="reco-ic" style={{ ['--g' as string]: GAME_VISUAL[preview.id].color, background: GAME_VISUAL[preview.id].color }}>
                <GameBadge id={preview.id} size={22} />
              </span>
              {preview.name}
            </span>
          }
          onClose={() => setPreview(null)}
        >
          <p className="lead" style={{ marginTop: 0 }}>
            {preview.tagline}
          </p>
          <h3>طريقة اللعب</h3>
          <ol className="howto-steps" style={{ margin: '0.5rem 0 1rem' }}>
            {preview.howTo.map((s, i) => (
              <li key={i}>
                <span className="howto-num" style={{ background: GAME_VISUAL[preview.id].color }}>
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
          <h3>مشاركة الطلاب</h3>
          <div className="gcard-tags" style={{ marginBottom: '1rem' }}>
            {preview.participation.map((p) => (
              <span key={p} className="f-badge primary">
                {p}
              </span>
            ))}
          </div>
          <h3>تناسب الدروس التي فيها</h3>
          <div className="gcard-tags">
            {preview.fits.map((f) => (
              <span key={f} className="f-badge teal">
                {STRUCTURE_ACTIVITY[f]}
              </span>
            ))}
          </div>
          <div className="wnav">
            <button type="button" className="btn btn-ghost" onClick={() => setPreview(null)}>
              إغلاق
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const g = preview
                setPreview(null)
                start(g)
              }}
            >
              <Play size={17} /> ابدأ اللعبة
            </button>
          </div>
        </Modal>
      )}

      {picking && (
        <Modal title={`اختر درسًا للعب «${picking.name}»`} onClose={() => setPicking(null)}>
          {[
            { title: 'دروسي', list: lessons },
            { title: 'دروس نموذجية', list: samples },
          ].map(({ title, list }) =>
            list.length ? (
              <div key={title} style={{ marginBottom: '1rem' }}>
                <h3>{title}</h3>
                <div className="list-f">
                  {list.map((b) => {
                    const av = picking.available(b.content)
                    return (
                      <button key={b.lesson.id} type="button" className="list-f-row" disabled={!av.ok} style={av.ok ? undefined : { opacity: 0.55, cursor: 'not-allowed' }} onClick={() => launch(picking, b)}>
                        <SubjectTile subject={b.lesson.subject} />
                        <span className="grow">
                          <strong>{b.lesson.title}</strong>
                          <small>{av.ok ? `${b.lesson.subject} · ${b.lesson.grade}` : av.reason}</small>
                        </span>
                        {av.ok && <Play size={18} />}
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null,
          )}
          {lessons.length === 0 && <p className="muted small">لا توجد دروس محفوظة بعد — يمكنك التجربة بدرس نموذجي.</p>}
        </Modal>
      )}
    </div>
  )
}
