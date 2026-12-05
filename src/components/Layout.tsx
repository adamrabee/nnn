import { BarChart3, BookOpen, Gamepad2, LayoutDashboard, Menu, Plus, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { sound } from '../audio/sound'
import { useStore } from '../state/store'
import { Brand, SubjectTile } from '../ui/kit'

const NAV = [
  { to: '/', label: 'الرئيسية', icon: LayoutDashboard, end: true },
  { to: '/library', label: 'مكتبتي التعليمية', icon: BookOpen },
  { to: '/games-library', label: 'مكتبة الألعاب', icon: Gamepad2 },
  { to: '/tools', label: 'أدوات الفصل', icon: Wrench },
  { to: '/results', label: 'النتائج والتقارير', icon: BarChart3 },
]

export function Layout() {
  const { bundle, setBundle } = useStore()
  const loc = useLocation()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const immersive = loc.pathname.startsWith('/play') || loc.pathname.startsWith('/end')

  useEffect(() => {
    // Audio may only start after the first interaction.
    const unlock = () => sound.unlock()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
    setOpen(false)
  }, [loc.pathname])

  if (immersive)
    return (
      <div className="app app-playing">
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    )

  const createLesson = () => {
    setBundle(null)
    nav('/create')
  }

  return (
    <div className="app shell">
      <a href="#main" className="skip-link">
        انتقل إلى المحتوى
      </a>
      <div className="mobile-bar">
        <Brand />
        <button type="button" className="btn-icon btn" onClick={() => setOpen(true)} aria-label="القائمة" aria-expanded={open}>
          <Menu size={22} />
        </button>
      </div>
      {open && <div className="sidebar-backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="التنقل الرئيسي">
        <Brand />
        <button type="button" className="btn btn-primary create-cta" onClick={createLesson}>
          <Plus size={19} /> إنشاء درس جديد
        </button>
        <nav className="nav-f">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={20} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          {bundle && (
            <Link to="/games" className="current-lesson">
              <SubjectTile subject={bundle.lesson.subject} />
              <span>
                <small>الدرس المفتوح</small>
                <strong>{bundle.lesson.title}</strong>
              </span>
            </Link>
          )}
          <div className="sidebar-links">
            <Link to="/privacy">الخصوصية</Link>
            <Link to="/teacher">المزامنة</Link>
          </div>
        </div>
      </aside>
      <main id="main" className="content" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
