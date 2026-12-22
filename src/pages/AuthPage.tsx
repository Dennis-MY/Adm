import {
  ArrowRight,
  CheckCircle2,
  Cloud,
  Database,
  FolderKanban,
  HardDrive,
  Lock,
  Mail,
  Receipt,
  Sparkles,
  User,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/AppContext'

export function AuthPage() {
  const { signIn, signUp, enterDemoMode, isCloudConfigured, notify } = useApp()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)
    setLoading(true)
    try {
      if (tab === 'login') {
        const res = await signIn(email.trim(), password)
        if (res.error) {
          setMessage({ type: 'error', text: res.error })
        } else {
          notify('Bienvenido a tu espacio en Supabase Cloud')
        }
      } else {
        const res = await signUp(email.trim(), password, fullName.trim() || email.split('@')[0])
        if (res.error) {
          setMessage({ type: 'error', text: res.error })
        } else if (res.needsConfirm) {
          setMessage({
            type: 'success',
            text: 'Cuenta creada. Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.',
          })
        } else {
          notify('Cuenta creada y conectada a Supabase Cloud')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left Hero */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.32),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(14,165,233,0.18),_transparent_50%)]" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight">ImpulsaAdm</div>
            <div className="text-xs text-slate-400">ERP ligero para agencias de marketing & tech</div>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <h1 className="text-4xl leading-tight font-extrabold tracking-tight">
            Administra toda tu agencia digital en un solo lugar.
          </h1>
          <p className="text-base text-slate-300">
            Centraliza clientes, producción de videos, desarrollo web, apps móviles,
            sistemas ERP, cotizaciones en soles (S/) y control de cobros en la nube.
          </p>

          <div className="grid gap-3 pt-2">
            {[
              { icon: FolderKanban, text: 'Tablero Kanban por servicio: Video, Web, App, ERP y Ads' },
              { icon: Receipt, text: 'Cotizaciones con IGV (18%) y cobros con Yape/Plin o banco' },
              { icon: Database, text: 'Base de datos PostgreSQL gratuita en Supabase con RLS' },
            ].map((feat) => (
              <div key={feat.text} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200 backdrop-blur-sm">
                <feat.icon className="h-4.5 w-4.5 shrink-0 text-indigo-400" />
                <span>{feat.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <Cloud className="h-4 w-4 text-emerald-400" />
          <span>Conectado a Supabase Cloud (sa-east-1) · Plan Free</span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex flex-col items-center justify-center bg-slate-50 px-6 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="text-lg font-bold text-slate-900">ImpulsaAdm</div>
              <div className="text-xs text-slate-500">Gestión para Agencia Digital</div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {tab === 'login' ? 'Iniciar sesión' : 'Crear tu cuenta'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isCloudConfigured
                  ? 'Accede a tu base de datos en Supabase Cloud o prueba primero en modo demo.'
                  : 'Variables de Supabase no detectadas. Puedes usar el modo demo local.'}
              </p>
            </div>

            {isCloudConfigured && (
              <>
                <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => { setTab('login'); setMessage(null) }}
                    className={`rounded-lg py-2 text-sm font-medium transition ${
                      tab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Ingresar
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTab('register'); setMessage(null) }}
                    className={`rounded-lg py-2 text-sm font-medium transition ${
                      tab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Registrarse
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {tab === 'register' && (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Nombre completo
                      </label>
                      <div className="relative">
                        <User className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ej. Valeria Mendoza"
                          className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Correo electrónico
                    </label>
                    <div className="relative">
                      <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tu@agencia.pe"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Contraseña
                    </label>
                    <div className="relative">
                      <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full rounded-xl border border-slate-200 py-2.5 pr-3 pl-9 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                  </div>

                  {message && (
                    <div
                      className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                        message.type === 'error'
                          ? 'border-rose-200 bg-rose-50 text-rose-700'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {message.type === 'success' && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                      <span>{message.text}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {loading
                      ? 'Procesando...'
                      : tab === 'login'
                      ? 'Entrar a mi agencia'
                      : 'Crear cuenta gratis'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span>o explora sin registrarte</span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              </>
            )}

            <button
              type="button"
              onClick={enterDemoMode}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              <HardDrive className="h-4 w-4 text-amber-600" />
              Entrar en Modo Demo Local
            </button>
            <p className="mt-3 text-center text-[11px] text-slate-500">
              Al registrarte, se crea automáticamente tu espacio de trabajo aislado en PostgreSQL.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
