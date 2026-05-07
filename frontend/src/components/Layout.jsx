import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LayoutDashboard, FolderKanban, LogOut, Zap, User } from 'lucide-react'

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex h-screen bg-surface-950 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 flex flex-col glass border-r border-brand-500/10">
        {/* Logo */}
        <div className="p-6 border-b border-brand-500/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center">
              <Zap size={18} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-white text-sm">Ethara AI</p>
              <p className="text-xs text-slate-400">Task Manager</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          <NavLink to="/dashboard" className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
              isActive ? 'bg-brand-500/20 text-brand-500 font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`
          }>
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink to="/projects" className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
              isActive ? 'bg-brand-500/20 text-brand-500 font-medium' : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`
          }>
            <FolderKanban size={18} />
            Projects
          </NavLink>
        </nav>

        {/* User */}
        <div className="p-4 border-t border-brand-500/10">
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg">
            <div className="w-8 h-8 bg-brand-500/20 rounded-full flex items-center justify-center">
              <User size={15} className="text-brand-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
            </div>
            <button onClick={handleLogout} className="text-slate-400 hover:text-red-400 transition-colors">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}