import {
  CheckCircle2,
  Cloud,
  FolderKanban,
  HardDrive,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  RefreshCw,
  Settings,
  Sparkles,
  UserCog,
  Users,
  X,
  AlertCircle,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { getInitials } from '../lib/format'
import { AssistantChatbot } from './AssistantChatbot'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/clientes', label: 'CRM y Clientes', icon: Users },
  { to: '/proyectos', label: 'Proyectos y Kanban', icon: FolderKanban },
  { to: '/finanzas', label: 'Cotizaciones y Pagos', icon: Receipt },
  { to: '/equipo', label: 'Equipo y Roles', icon: UserCog },
  { to: '/configuracion', label: 'Configuración', icon: Settings },
]

export function Layout() {
  const { mode, data, user, isSyncing, refreshCloudData, signOut, leaveDemoMode, toasts, dismissToast } = useApp()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const displayName = mode === 'cloud' ? (user?.fullName ?? 'Usuario') : 'Valeria Mendoza'
  const displayEmail = mode === 'cloud' ? (user?.email ?? '') : 'demo@impulsaadm.pe'

  const SidebarContent = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-900/40">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-white">
              {data.workspace.name}
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              Panel de Agencia
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
          Operaciones
        </p>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-950/50'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`
            }
          >
            <item.icon className="h-4.5 w-4.5 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Mode Badge & User Footer */}
      <div className="space-y-3 border-t border-slate-800/80 p-3">
        <div
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
            mode === 'cloud'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
          }`}
        >
          {mode === 'cloud' ? (
            <Cloud className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <HardDrive className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="truncate">
            {mode === 'cloud' ? 'Supabase Cloud Activo' : 'Modo Demo Local'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl bg-slate-900 px-2.5 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-xs font-bold text-indigo-300">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">{displayName}</div>
            <div className="truncate text-[11px] text-slate-400">{displayEmail}</div>
          </div>
          <button
            type="button"
            onClick={signOut}
            title={mode === 'demo' ? 'Ir a inicio de sesión en la nube' : 'Cerrar sesión'}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]" />
          <aside className="relative z-10 h-full w-64" onClick={(e) => e.stopPropagation()}>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
              <span className="font-medium text-slate-800">{data.workspace.name}</span>
              <span>·</span>
              <span>Moneda: <strong className="text-slate-700">{data.workspace.currency}</strong></span>
              <span>·</span>
              <span>IGV: <strong className="text-slate-700">{data.workspace.tax_rate}%</strong></span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {mode === 'demo' ? (
              <button
                type="button"
                onClick={leaveDemoMode}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                <Cloud className="h-3.5 w-3.5" />
                Conectar Supabase Cloud
              </button>
            ) : (
              <button
                type="button"
                onClick={refreshCloudData}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      {/* Toast Stack */}
      <div className="no-print fixed right-5 bottom-20 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition ${
              t.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : t.type === 'info'
                ? 'border-slate-200 bg-white text-slate-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            ) : t.type === 'info' ? (
              <Info className="h-4 w-4 shrink-0 text-indigo-600" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="ml-2 text-current opacity-60 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Gemini Assistant Chatbot */}
      <AssistantChatbot />
    </div>
  )
}
