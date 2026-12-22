import {
  Building2,
  Kanban,
  List,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { StageBadge } from '../components/Badges'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { useApp } from '../context/AppContext'
import { CLIENT_STAGE_META, formatMoney } from '../lib/format'
import type { Client, ClientStage } from '../types/database'

const PIPELINE_STAGES: ClientStage[] = ['lead', 'contactado', 'propuesta', 'negociacion', 'activo']

interface ClientFormState {
  company_name: string
  contact_name: string
  email: string
  phone: string
  ruc_dni: string
  industry: string
  stage: ClientStage
  source: string
  estimated_value: string
  notes: string
  owner_member_id: string
}

const EMPTY_FORM: ClientFormState = {
  company_name: '',
  contact_name: '',
  email: '',
  phone: '',
  ruc_dni: '',
  industry: '',
  stage: 'lead',
  source: 'Referido',
  estimated_value: '0',
  notes: '',
  owner_member_id: '',
}

export function ClientsPage() {
  const { data, addClient, updateClient, deleteClient } = useApp()
  const currency = data.workspace.currency
  const [view, setView] = useState<'list' | 'pipeline'>('list')
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState<string>('todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)
  const [form, setForm] = useState<ClientFormState>(EMPTY_FORM)
  const [dragId, setDragId] = useState<string | null>(null)

  const memberMap = useMemo(() => new Map(data.members.map((m) => [m.id, m.full_name])), [data.members])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.clients.filter((c) => {
      if (stageFilter !== 'todos' && c.stage !== stageFilter) return false
      if (!q) return true
      return (
        c.company_name.toLowerCase().includes(q) ||
        c.contact_name.toLowerCase().includes(q) ||
        (c.industry ?? '').toLowerCase().includes(q) ||
        (c.ruc_dni ?? '').toLowerCase().includes(q)
      )
    })
  }, [data.clients, search, stageFilter])

  const openCreate = (stage: ClientStage = 'lead') => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, stage, owner_member_id: data.members[0]?.id ?? '' })
    setModalOpen(true)
  }

  const openEdit = (c: Client) => {
    setEditing(c)
    setForm({
      company_name: c.company_name,
      contact_name: c.contact_name,
      email: c.email ?? '',
      phone: c.phone ?? '',
      ruc_dni: c.ruc_dni ?? '',
      industry: c.industry ?? '',
      stage: c.stage,
      source: c.source ?? 'Referido',
      estimated_value: String(c.estimated_value ?? 0),
      notes: c.notes ?? '',
      owner_member_id: c.owner_member_id ?? '',
    })
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      company_name: form.company_name.trim(),
      contact_name: form.contact_name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      ruc_dni: form.ruc_dni.trim() || null,
      industry: form.industry.trim() || null,
      stage: form.stage,
      source: form.source.trim() || null,
      estimated_value: Number(form.estimated_value) || 0,
      notes: form.notes.trim() || null,
      owner_member_id: form.owner_member_id || null,
    }
    if (editing) {
      await updateClient(editing.id, payload)
    } else {
      await addClient(payload)
    }
    setModalOpen(false)
  }

  const totalPipeline = filtered
    .filter((c) => ['lead', 'contactado', 'propuesta', 'negociacion'].includes(c.stage))
    .reduce((acc, c) => acc + Number(c.estimated_value), 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">CRM y Clientes</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {data.clients.length} empresas registradas · Valor en pipeline:{' '}
            <strong className="tabular-nums text-indigo-600">{formatMoney(totalPipeline, currency)}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                view === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Lista
            </button>
            <button
              type="button"
              onClick={() => setView('pipeline')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                view === 'pipeline' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> Pipeline
            </button>
          </div>
          <button
            type="button"
            onClick={() => openCreate('lead')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Nuevo Cliente
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por empresa, contacto, rubro o RUC/DNI..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
        {view === 'list' && (
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="todos">Todas las etapas</option>
            {Object.entries(CLIENT_STAGE_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        )}
      </div>

      {data.clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aún no tienes clientes ni prospectos"
          description="Agrega tu primera empresa cliente o lead para hacer seguimiento comercial y crear proyectos."
          action={
            <button
              type="button"
              onClick={() => openCreate('lead')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Agregar primer cliente
            </button>
          }
        />
      ) : view === 'list' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Empresa</th>
                  <th className="px-5 py-3.5">Contacto</th>
                  <th className="px-5 py-3.5">Etapa</th>
                  <th className="px-5 py-3.5">Valor Estimado</th>
                  <th className="px-5 py-3.5">Responsable</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{c.company_name}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <Building2 className="h-3 w-3" />
                        <span>{c.industry || 'Sin rubro'}</span>
                        {c.ruc_dni && <span>· RUC {c.ruc_dni}</span>}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-sm font-medium text-slate-800">{c.contact_name}</div>
                      <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-slate-500">
                        {c.email && (
                          <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{c.email}</span>
                        )}
                        {c.phone && (
                          <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{c.phone}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StageBadge stage={c.stage} />
                    </td>
                    <td className="tabular-nums px-5 py-3.5 font-semibold text-slate-900">
                      {formatMoney(c.estimated_value, currency)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {c.owner_member_id ? memberMap.get(c.owner_member_id) ?? '—' : 'Sin asignar'}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                          title="Editar"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`¿Eliminar "${c.company_name}" y sus proyectos asociados?`)) {
                              deleteClient(c.id)
                            }
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Eliminar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const colClients = filtered.filter((c) => c.stage === stage)
            const colValue = colClients.reduce((acc, c) => acc + Number(c.estimated_value), 0)
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId) {
                    updateClient(dragId, { stage })
                    setDragId(null)
                  }
                }}
                className={`flex w-72 shrink-0 flex-col rounded-2xl border border-slate-200 p-3 ${CLIENT_STAGE_META[stage].columnBg}`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase">
                        {CLIENT_STAGE_META[stage].label}
                      </h3>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                        {colClients.length}
                      </span>
                    </div>
                    <div className="tabular-nums mt-0.5 text-xs font-semibold text-slate-500">
                      {formatMoney(colValue, currency)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreate(stage)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-indigo-600"
                    title="Agregar lead en esta etapa"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colClients.map((c) => (
                    <div
                      key={c.id}
                      draggable
                      onDragStart={() => setDragId(c.id)}
                      onClick={() => openEdit(c)}
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-indigo-300 hover:shadow-sm"
                    >
                      <div className="text-sm font-semibold text-slate-900">{c.company_name}</div>
                      <div className="mt-0.5 text-xs text-slate-500">{c.contact_name}</div>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="tabular-nums text-xs font-bold text-indigo-700">
                          {formatMoney(c.estimated_value, currency)}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          {c.source || 'Directo'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Client Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar cliente' : 'Nuevo cliente o lead'}
        subtitle="Registra la información comercial y el estado en tu embudo de ventas."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nombre de la empresa *</label>
              <input
                type="text"
                required
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                placeholder="Ej. Clínica Dental Sonrisa"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Persona de contacto *</label>
              <input
                type="text"
                required
                value={form.contact_name}
                onChange={(e) => setForm({ ...form, contact_name: e.target.value })}
                placeholder="Ej. Carlos Navarro"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">RUC / DNI</label>
              <input
                type="text"
                value={form.ruc_dni}
                onChange={(e) => setForm({ ...form, ruc_dni: e.target.value })}
                placeholder="20601234567"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Correo electrónico</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="contacto@empresa.pe"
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

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Etapa comercial</label>
              <select
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value as ClientStage })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {Object.entries(CLIENT_STAGE_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Valor estimado ({currency})</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.estimated_value}
                onChange={(e) => setForm({ ...form, estimated_value: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Rubro / Industria</label>
              <input
                type="text"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="Salud, Retail, Inmobiliaria..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Canal de origen</label>
              <input
                type="text"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                placeholder="Referido, Instagram, Google Ads..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Responsable de cuenta</label>
              <select
                value={form.owner_member_id}
                onChange={(e) => setForm({ ...form, owner_member_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="">Sin asignar</option>
                {data.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name} ({m.specialty})</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Notas</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Objetivos, servicios de interés, acuerdos iniciales..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editing ? 'Guardar cambios' : 'Crear cliente'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
