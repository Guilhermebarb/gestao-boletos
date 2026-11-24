import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { useMes } from '../MesContext'
import { LayoutDashboard, Users, Calendar, FileText, LogOut, BarChart3, UserCog, Upload, Settings, ChevronLeft, ChevronRight } from 'lucide-react'
import focusLogo from '../assets/focus-logo-horizontal-white.png'

const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']

function SeletorMes() {
  const { mes, setMes } = useMes()
  const [ano, m] = mes.split('-').map(Number)

  function navMes(delta) {
    let nm = m + delta, na = ano
    if (nm < 1)  { nm = 12; na -= 1 }
    if (nm > 12) { nm = 1;  na += 1 }
    setMes(`${na}-${String(nm).padStart(2,'0')}`)
  }

  return (
    <div className="mx-3 mb-3 rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.1)' }}>
      <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'rgba(255,255,255,0.5)' }}>
        Mês de Referência
      </p>
      <div className="flex items-center justify-between gap-1">
        <button
          onClick={() => navMes(-1)}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:text-white"
          style={{ color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.08)' }}
        >
          <ChevronLeft size={14} />
        </button>
        <div className="flex-1 text-center">
          <p className="text-white font-bold text-sm">{MESES[m - 1]}</p>
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>{ano}</p>
        </div>
        <button
          onClick={() => navMes(1)}
          className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:text-white"
          style={{ color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.08)' }}
        >
          <ChevronRight size={14} />
        </button>
      </div>
      <input
        type="month"
        value={mes}
        onChange={e => setMes(e.target.value)}
        className="w-full mt-2 text-xs rounded-lg px-2 py-1 text-center border-0 focus:outline-none"
        style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.7)' }}
      />
    </div>
  )
}

const navBase = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/controle', label: 'Controle Mensal', icon: FileText },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/calendario', label: 'Calendário', icon: Calendar },
]

const navAdmin = [
  { to: '/usuarios', label: 'Usuários', icon: UserCog },
  { to: '/importacao', label: 'Importação', icon: Upload },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
  { to: '/logs', label: 'Logs do Sistema', icon: BarChart3 },
]

export default function Layout({ children }) {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const nav = usuario?.is_admin ? [...navBase, ...navAdmin] : navBase

  return (
    <div className="flex h-screen" style={{ background: 'var(--focus-bg)' }}>
      {/* Sidebar */}
      <aside className="w-60 flex flex-col shrink-0" style={{ background: 'var(--focus-navy)', borderRight: '1px solid var(--focus-navy-dark)' }}>
        {/* Logo */}
        <div className="px-4 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <img src={focusLogo} alt="Focus" className="h-9 mb-2" />
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>{usuario?.nome}</p>
        </div>

        {/* Nav links */}
        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'hover:text-white'
                }`
              }
              style={({ isActive }) => ({
                background: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
                color: isActive ? 'white' : 'rgba(255,255,255,0.6)',
              })}
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Seletor de mês */}
        <SeletorMes />

        {/* Logout */}
        <div className="p-3" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm w-full transition-colors hover:text-white"
            style={{ color: 'rgba(255,255,255,0.5)' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <LogOut size={17} />
            Sair
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto" style={{ background: 'var(--focus-bg)' }}>
        {children}
      </main>
    </div>
  )
}
