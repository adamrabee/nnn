import {
  BookOpen,
  Brain,
  Calculator,
  CheckCheck,
  Disc3,
  FlaskConical,
  Fingerprint,
  Globe,
  Grid3x3,
  KeyRound,
  Languages,
  Lightbulb,
  Link2,
  ListOrdered,
  MessageCircleQuestion,
  Monitor,
  Moon,
  Mountain,
  Puzzle,
  SearchX,
  Shapes,
  Shuffle,
  Swords,
  Blocks,
  Target,
  TextSearch,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { GameId, LessonStructure } from '../engine/types'

/* ------------------------------ Brand ------------------------------ */

export function Brand({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="brand-f" aria-label="فطين — الرئيسية">
      <span className="brand-f-mark" aria-hidden>
        ف
      </span>
      <span className="brand-f-name">
        <strong>فطين</strong>
        <small>FATEEN</small>
      </span>
    </Link>
  )
}

/* ------------------------------ Layout pieces ------------------------------ */

export function PageHeader({ eyebrow, title, lead, actions }: { eyebrow?: string; title: ReactNode; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="ph">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
      {actions && <div className="ph-actions">{actions}</div>}
    </header>
  )
}

export function EmptyState({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="empty-f">
      <span className="empty-f-icon" aria-hidden>
        <Icon size={26} />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children && <div className="row">{children}</div>}
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: ReactNode; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button, a, input')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="f-modal-backdrop" onClick={onClose}>
      <div ref={ref} className="f-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="f-modal-h">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={20} />
          </button>
        </div>
        <div className="f-modal-b">{children}</div>
      </div>
    </div>
  )
}

/* ------------------------------ Subjects ------------------------------ */

const SUBJECTS: Record<string, { icon: LucideIcon; tone: string }> = {
  العلوم: { icon: FlaskConical, tone: 'tone-teal' },
  'اللغة العربية': { icon: BookOpen, tone: 'tone-primary' },
  'التربية الإسلامية': { icon: Moon, tone: 'tone-amber' },
  الرياضيات: { icon: Calculator, tone: 'tone-rose' },
  'الدراسات الاجتماعية': { icon: Globe, tone: 'tone-teal' },
  'اللغة الإنجليزية': { icon: Languages, tone: 'tone-primary' },
  'الحاسب والتقنية': { icon: Monitor, tone: 'tone-rose' },
}

export function SubjectTile({ subject, large }: { subject: string; large?: boolean }) {
  const s = SUBJECTS[subject] ?? { icon: BookOpen, tone: 'tone-primary' }
  const Icon = s.icon
  return (
    <span className={`subj ${large ? 'subj-lg' : ''} ${s.tone}`} aria-hidden>
      <Icon size={large ? 26 : 22} />
    </span>
  )
}

/* ------------------------------ Games ------------------------------ */

export type FCategory = 'questions' | 'memory' | 'matching' | 'ordering' | 'competition' | 'thinking'

export const F_CATEGORIES: { id: FCategory; label: string }[] = [
  { id: 'questions', label: 'ألعاب الأسئلة' },
  { id: 'memory', label: 'ألعاب الذاكرة والكلمات' },
  { id: 'matching', label: 'ألعاب المطابقة والتركيب' },
  { id: 'ordering', label: 'ألعاب الترتيب والأنماط' },
  { id: 'competition', label: 'ألعاب المنافسة' },
  { id: 'thinking', label: 'ألعاب التفكير والاستكشاف' },
]

/** Visual identity per game (icon + color) and its FATEEN library category. */
export const GAME_VISUAL: Record<GameId, { icon: LucideIcon; color: string; cat: FCategory }> = {
  'knowledge-battle': { icon: Swords, color: '#635bdb', cat: 'competition' },
  millionaire: { icon: Mountain, color: '#e08a12', cat: 'competition' },
  wheel: { icon: Disc3, color: '#d1557a', cat: 'competition' },
  'true-false': { icon: CheckCheck, color: '#2aa588', cat: 'questions' },
  'spot-mistake': { icon: SearchX, color: '#d64545', cat: 'questions' },
  critical: { icon: MessageCircleQuestion, color: '#8c5bd6', cat: 'questions' },
  memory: { icon: Brain, color: '#c4426a', cat: 'memory' },
  scramble: { icon: Shuffle, color: '#1d8fb8', cat: 'memory' },
  crossword: { icon: Grid3x3, color: '#475073', cat: 'memory' },
  'word-search': { icon: TextSearch, color: '#b86a1d', cat: 'memory' },
  matching: { icon: Link2, color: '#1d8fb8', cat: 'matching' },
  'build-answer': { icon: Blocks, color: '#2aa588', cat: 'matching' },
  'missing-piece': { icon: Puzzle, color: '#635bdb', cat: 'matching' },
  'odd-one-out': { icon: Target, color: '#e08a12', cat: 'matching' },
  sequence: { icon: ListOrdered, color: '#635bdb', cat: 'ordering' },
  patterns: { icon: Shapes, color: '#2aa588', cat: 'ordering' },
  logic: { icon: Lightbulb, color: '#e0a612', cat: 'thinking' },
  detective: { icon: Fingerprint, color: '#3a3f5c', cat: 'thinking' },
  'escape-room': { icon: KeyRound, color: '#c2541a', cat: 'thinking' },
}

export const STRUCTURE_ACTIVITY: Record<LessonStructure, string> = {
  definitions: 'المفاهيم والمصطلحات',
  process: 'المراحل والتسلسل',
  classification: 'التصنيف',
  facts: 'الحقائق والمعلومات',
  math: 'الحساب',
}

export function GameBadge({ id, size = 26 }: { id: GameId; size?: number }) {
  const v = GAME_VISUAL[id]
  const Icon = v.icon
  return <Icon size={size} strokeWidth={2.2} />
}
