import { Dices, Disc3, Maximize, Pause, Play, RotateCcw, Shuffle, Timer, UserPen, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { sound } from '../audio/sound'
import { shuffle } from '../engine/arabic'
import { TEAM_STYLES } from '../games/teams'
import { PageHeader } from '../ui/kit'
import { ROSTER_KEY, RosterEditor } from './Wheel'

function loadRoster(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(ROSTER_KEY) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

function RandomPicker({ names }: { names: string[] }) {
  const [name, setName] = useState<string | null>(null)
  const [rolling, setRolling] = useState(false)
  const pick = () => {
    if (names.length < 2 || rolling) return
    setRolling(true)
    sound.play('spin')
    let n = 0
    const iv = window.setInterval(() => {
      setName(names[Math.floor(Math.random() * names.length)])
      sound.play('tick')
      if (++n >= 14) {
        window.clearInterval(iv)
        setRolling(false)
        sound.play('reveal')
      }
    }, 80)
  }
  return (
    <>
      <div className={`picked ${rolling ? 'rolling' : ''}`} aria-live="polite">
        <small>الطالب المختار</small>
        <strong>{name ?? '—'}</strong>
      </div>
      <button type="button" className="btn btn-primary btn-lg" onClick={pick} disabled={names.length < 2 || rolling}>
        <Dices size={19} /> اختر طالبًا عشوائيًا
      </button>
    </>
  )
}

function TeamMaker({ names }: { names: string[] }) {
  const [count, setCount] = useState(2)
  const [teams, setTeams] = useState<string[][]>([])
  const make = () => {
    const mixed = shuffle(names)
    setTeams(Array.from({ length: count }, (_, i) => mixed.filter((_, k) => k % count === i)))
    sound.play('stage')
  }
  return (
    <>
      <div className="seg" role="group" aria-label="عدد الفرق">
        {[2, 3, 4, 5, 6].map((n) => (
          <button key={n} type="button" className={count === n ? 'on' : ''} aria-pressed={count === n} onClick={() => setCount(n)}>
            {n} فرق
          </button>
        ))}
      </div>
      <button type="button" className="btn btn-primary" onClick={make} disabled={names.length < count}>
        <Shuffle size={18} /> قسّم الطلاب عشوائيًا
      </button>
      {teams.length > 0 && (
        <div className="teams-out">
          {teams.map((t, i) => (
            <div key={i} className="team-out" style={{ ['--tc' as string]: TEAM_STYLES[i].color }}>
              <strong>{TEAM_STYLES[i].name}</strong>
              <ul>
                {t.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function CountdownTimer() {
  const [total, setTotal] = useState(60)
  const [left, setLeft] = useState(60)
  const [running, setRunning] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!running) return
    if (left <= 0) {
      setRunning(false)
      sound.play('win')
      return
    }
    const t = window.setTimeout(() => {
      setLeft((l) => l - 1)
      if (left - 1 <= 5 && left - 1 > 0) sound.play('tick')
    }, 1000)
    return () => window.clearTimeout(t)
  }, [running, left])
  const set = (s: number) => {
    setTotal(s)
    setLeft(s)
    setRunning(false)
  }
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  return (
    <div ref={box} className="timer-tool">
      <div className={`clock ${left <= 10 && left > 0 ? 'low' : ''}`} role="timer" aria-live="off">
        {left === 0 ? 'انتهى الوقت' : `${mm}:${ss}`}
      </div>
      <div className="clock-bar" aria-hidden>
        <span style={{ width: `${(left / total) * 100}%` }} />
      </div>
      <div className="seg" role="group" aria-label="المدة">
        {[30, 60, 120, 300, 600].map((s) => (
          <button key={s} type="button" className={total === s ? 'on' : ''} onClick={() => set(s)}>
            {s < 60 ? `${s} ث` : `${s / 60} د`}
          </button>
        ))}
      </div>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => (left === 0 ? (setLeft(total), setRunning(true)) : setRunning((r) => !r))}>
          {running ? <Pause size={18} /> : <Play size={18} />} {running ? 'إيقاف مؤقت' : 'ابدأ'}
        </button>
        <button type="button" className="btn btn-soft" onClick={() => set(total)}>
          <RotateCcw size={18} /> إعادة
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => void box.current?.requestFullscreen?.().catch(() => {})} aria-label="ملء الشاشة">
          <Maximize size={18} /> ملء الشاشة
        </button>
      </div>
    </div>
  )
}

export function Tools() {
  const [names, setNames] = useState<string[]>(loadRoster)
  const [editing, setEditing] = useState(false)
  return (
    <div className="page">
      <PageHeader
        eyebrow="أدوات الفصل"
        title="أدوات تساعدك داخل الحصة"
        lead={`قائمة طلاب الفصل محفوظة على هذا الجهاز فقط${names.length ? ` (${names.length} طالبًا)` : ''}، وتستخدمها العجلة والاختيار العشوائي وتقسيم الفرق.`}
        actions={
          <button type="button" className="btn btn-soft" onClick={() => setEditing(true)}>
            <UserPen size={18} /> {names.length ? 'تعديل قائمة الطلاب' : 'إضافة أسماء الطلاب'}
          </button>
        }
      />
      <div className="tools-grid">
        <section className="tool">
          <div className="tool-h">
            <span className="stat-ic tone-rose">
              <Disc3 size={22} />
            </span>
            <div>
              <h2>عجلة الطلاب</h2>
              <p>تختار طالبًا وتعرض له سؤالًا من الدرس وتحسب نقاطه.</p>
            </div>
          </div>
          <Link to="/wheel" className="btn btn-primary btn-lg">
            <Disc3 size={19} /> افتح العجلة
          </Link>
        </section>
        <section className="tool" id="picker">
          <div className="tool-h">
            <span className="stat-ic tone-teal">
              <Dices size={22} />
            </span>
            <div>
              <h2>اختيار عشوائي</h2>
              <p>اختيار سريع لطالب يجيب أو يشارك.</p>
            </div>
          </div>
          {names.length < 2 ? <p className="muted small">أضف أسماء الطلاب أولًا.</p> : <RandomPicker names={names} />}
        </section>
        <section className="tool">
          <div className="tool-h">
            <span className="stat-ic tone-primary">
              <Users size={22} />
            </span>
            <div>
              <h2>تقسيم الفرق</h2>
              <p>توزيع عادل وعشوائي للطلاب على الفرق.</p>
            </div>
          </div>
          {names.length < 2 ? <p className="muted small">أضف أسماء الطلاب أولًا.</p> : <TeamMaker names={names} />}
        </section>
        <section className="tool" id="timer">
          <div className="tool-h">
            <span className="stat-ic tone-amber">
              <Timer size={22} />
            </span>
            <div>
              <h2>مؤقت النشاط</h2>
              <p>عدّ تنازلي كبير يظهر لكل الفصل.</p>
            </div>
          </div>
          <CountdownTimer />
        </section>
      </div>
      {editing && (
        <RosterEditor
          names={names}
          onClose={() => setEditing(false)}
          onSave={(n) => {
            setNames(n)
            try {
              localStorage.setItem(ROSTER_KEY, JSON.stringify(n))
            } catch {
              /* ignore */
            }
            setEditing(false)
            sound.play('stage')
          }}
        />
      )}
    </div>
  )
}
