import {
  Cloud,
  Database,
  HardDrive,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import type { CurrencyCode } from '../types/database'

export function SettingsPage() {
  const {
    data,
    mode,
    isCloudConfigured,
    isSyncing,
    updateWorkspace,
    seedCloudDemoData,
    resetDemoData,
    leaveDemoMode,
  } = useApp()

  const [form, setForm] = useState({
    name: data.workspace.name,
    currency: data.workspace.currency,
    tax_rate: String(data.workspace.tax_rate),
    ruc: data.workspace.ruc ?? '',
    email: data.workspace.email ?? '',
    phone: data.workspace.phone ?? '',
  })

  useEffect(() => {
    setForm({
      name: data.workspace.name,
      currency: data.workspace.currency,
      tax_rate: String(data.workspace.tax_rate),
      ruc: data.workspace.ruc ?? '',
      email: data.workspace.email ?? '',
      phone: data.workspace.phone ?? '',
    })
  }, [data.workspace])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateWorkspace({
      name: form.name.trim(),
      currency: form.currency,
      tax_rate: Number(form.tax_rate) || 0,
      ruc: form.ruc.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
    })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Configuración</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Personaliza los datos de tu agencia, moneda principal, impuestos y conexión a la nube.
        </p>
      </div>

      {/* Agency Form */}
      <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900">Datos de la Empresa</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nombre de la agencia *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">RUC / ID fiscal</label>
            <input
              type="text"
              value={form.ruc}
              onChange={(e) => setForm({ ...form, ruc: e.target.value })}
              placeholder="20601234567"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Teléfono / WhatsApp</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+51 999 000 000"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Correo corporativo</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="hola@tuagencia.pe"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Moneda principal</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value as CurrencyCode })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="PEN">PEN — Soles peruanos (S/)</option>
              <option value="USD">USD — Dólares ($)</option>
              <option value="MXN">MXN — Pesos mexicanos ($)</option>
              <option value="EUR">EUR — Euros (€)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">IGV / Impuesto por defecto (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              value={form.tax_rate}
              onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Save className="h-4 w-4" /> Guardar configuración
          </button>
        </div>
      </form>

      {/* Cloud Status Card */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                mode === 'cloud' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
              }`}
            >
              {mode === 'cloud' ? <Cloud className="h-5 w-5" /> : <HardDrive className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Estado de la Base de Datos
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {mode === 'cloud'
                  ? 'Conectado en vivo a Supabase Cloud (PostgreSQL 17 · sa-east-1).'
                  : 'Trabajando localmente con datos de prueba guardados en este navegador.'}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              mode === 'cloud' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            {mode === 'cloud' ? 'Cloud Activo' : 'Demo Local'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
          <div className="flex items-center gap-2 text-slate-700">
            <Database className="h-4 w-4 text-indigo-600" />
            <span>Variables de entorno: <strong>{isCloudConfigured ? 'Configuradas' : 'Pendientes'}</strong></span>
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Seguridad RLS: <strong>Activa en 10 tablas</strong></span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {mode === 'cloud' ? (
            <button
              type="button"
              onClick={seedCloudDemoData}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {isSyncing ? 'Cargando...' : 'Cargar datos de ejemplo en Supabase'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={leaveDemoMode}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Cloud className="h-4 w-4" /> Iniciar sesión en Supabase Cloud
              </button>
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-4 w-4" /> Restaurar datos demo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
