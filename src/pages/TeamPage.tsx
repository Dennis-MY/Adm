import { Mail, Pencil, Plus, Trash2, UserCog } from 'lucide-react'
import { useState } from 'react'
import { RoleBadge } from '../components/Badges'
import { Modal } from '../components/Modal'
import { useApp } from '../context/AppContext'
import { ROLE_META, formatMoney, getInitials } from '../lib/format'
import type { MemberRole, MemberStatus, WorkspaceMember } from '../types/database'

const SPECIALTIES = [
  'Dirección & Estrategia',
  'Video & Reels',
  'Desarrollo Web & ERP',
  'Apps Móviles (React Native)',
  'Marketing & Meta Ads',
  'Diseño / Branding',
  'Consultoría Comercial',
]

export function TeamPage() {
  const { data, addMember, updateMember, deleteMember } = useApp()
  const currency = data.workspace.currency

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<WorkspaceMember | null>(null)
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    role: 'member' as MemberRole,
    specialty: 'Marketing & Meta Ads',
    monthly_capacity_hours: '160',
    hourly_rate: '70',
    status: 'active' as MemberStatus,
  })

  const openCreate = () => {
    setEditing(null)
    setForm({
      full_name: '',
      email: '',
      role: 'member',
      specialty: 'Marketing & Meta Ads',
      monthly_capacity_hours: '160',
      hourly_rate: '70',
      status: 'invited',
    })
    setModalOpen(true)
  }

  const openEdit = (m: WorkspaceMember) => {
    setEditing(m)
    setForm({
      full_name: m.full_name,
      email: m.email,
      role: m.role,
      specialty: m.specialty,
      monthly_capacity_hours: String(m.monthly_capacity_hours),
      hourly_rate: String(m.hourly_rate),
      status: m.status,
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      full_name: form.full_name.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
      specialty: form.specialty.trim(),
      monthly_capacity_hours: Number(form.monthly_capacity_hours) || 160,
      hourly_rate: Number(form.hourly_rate) || 0,
      status: form.status,
    }
    if (editing) {
      await updateMember(editing.id, payload)
    } else {
      await addMember(payload)
    }
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Equipo y Roles</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Administra permisos, especialidades y carga de trabajo de tu agencia.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> Agregar Miembro
        </button>
      </div>

      {/* Role Legend */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { role: 'admin' as const, desc: 'Acceso total a finanzas, equipo y configuración.' },
          { role: 'manager' as const, desc: 'Gestiona clientes, proyectos, cotizaciones y cobros.' },
          { role: 'member' as const, desc: 'Actualiza clientes, proyectos y tablero Kanban.' },
          { role: 'viewer' as const, desc: 'Visualización de avances sin edición.' },
        ].map((item) => (
          <div key={item.role} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <RoleBadge role={item.role} />
            <p className="mt-2 text-xs text-slate-500">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Team Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.members.map((m) => {
          const activeTasks = data.tasks.filter(
            (t) => t.assignee_member_id === m.id && t.status !== 'hecho'
          )
          const assignedHours = activeTasks.reduce((acc, t) => acc + Number(t.estimated_hours), 0)
          const leadProjects = data.projects.filter(
            (p) => p.lead_member_id === m.id && p.status !== 'completado'
          ).length
          const utilPct = Math.min(100, Math.round((assignedHours / (m.monthly_capacity_hours || 1)) * 100))

          return (
            <div key={m.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-indigo-700 text-sm font-bold text-white">
                    {getInitials(m.full_name)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">{m.full_name}</div>
                    <div className="truncate text-xs font-medium text-indigo-600">{m.specialty}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(m)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                    title="Editar"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Eliminar a "${m.full_name}" del equipo?`)) deleteMember(m.id)
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Eliminar"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <RoleBadge role={m.role} />
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    m.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : m.status === 'invited'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {m.status === 'active' ? 'Activo' : m.status === 'invited' ? 'Invitado' : 'Inactivo'}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <Mail className="h-3.5 w-3.5" />
                <span className="truncate">{m.email}</span>
              </div>

              {/* Workload Bar */}
              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-600">Carga asignada</span>
                  <span className="tabular-nums font-semibold text-slate-900">
                    {assignedHours}h / {m.monthly_capacity_hours}h ({utilPct}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      utilPct >= 85 ? 'bg-rose-500' : utilPct >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                    style={{ width: `${utilPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <UserCog className="h-3.5 w-3.5" /> {leadProjects} proy. · {activeTasks.length} tareas
                </span>
                <span className="tabular-nums font-semibold text-slate-800">
                  {formatMoney(m.hourly_rate, currency)}/h
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Member Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar miembro' : 'Agregar miembro al equipo'}
        subtitle="Si el usuario se registra luego en Supabase con este mismo correo, se vinculará automáticamente."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nombre completo *</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Correo electrónico *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Rol</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as MemberRole })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              >
                {Object.entries(ROLE_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Estado</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as MemberStatus })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              >
                <option value="active">Activo</option>
                <option value="invited">Invitado</option>
                <option value="inactive">Inactivo</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Especialidad</label>
              <input
                list="specialties-list"
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
              <datalist id="specialties-list">
                {SPECIALTIES.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Capacidad mensual (horas)</label>
              <input
                type="number"
                min="1"
                max="400"
                value={form.monthly_capacity_hours}
                onChange={(e) => setForm({ ...form, monthly_capacity_hours: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Tarifa por hora ({currency})</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.hourly_rate}
                onChange={(e) => setForm({ ...form, hourly_rate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Cancelar
            </button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {editing ? 'Guardar cambios' : 'Agregar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
