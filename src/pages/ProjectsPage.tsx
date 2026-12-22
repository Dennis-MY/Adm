import {
  Calendar,
  Clock,
  ExternalLink,
  FolderKanban,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { PriorityBadge, ProjectStatusBadge, ServiceBadge } from '../components/Badges'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { useApp } from '../context/AppContext'
import {
  PRIORITY_META,
  PROJECT_STATUS_META,
  SERVICE_META,
  TASK_STATUS_META,
  formatDate,
  formatMoney,
  getInitials,
  isOverdue,
} from '../lib/format'
import type {
  PriorityLevel,
  Project,
  ProjectStatus,
  ServiceType,
  Task,
  TaskStatus,
} from '../types/database'

const KANBAN_COLS: TaskStatus[] = ['backlog', 'por_hacer', 'en_progreso', 'revision', 'hecho']

export function ProjectsPage() {
  const {
    data,
    addProject,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
  } = useApp()
  const currency = data.workspace.currency

  const [tab, setTab] = useState<'proyectos' | 'kanban'>('proyectos')
  const [search, setSearch] = useState('')
  const [serviceFilter, setServiceFilter] = useState<string>('todos')
  const [projectFilter, setProjectFilter] = useState<string>('todos')

  // Project Modal
  const [projModalOpen, setProjModalOpen] = useState(false)
  const [editingProj, setEditingProj] = useState<Project | null>(null)
  const [projForm, setProjForm] = useState({
    name: '',
    client_id: '',
    lead_member_id: '',
    service_type: 'web' as ServiceType,
    status: 'planificacion' as ProjectStatus,
    priority: 'media' as PriorityLevel,
    budget: '0',
    progress: '0',
    start_date: '',
    due_date: '',
    description: '',
    deliverable_url: '',
  })

  // Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    project_id: '',
    assignee_member_id: '',
    service_type: 'marketing' as ServiceType,
    status: 'por_hacer' as TaskStatus,
    priority: 'media' as PriorityLevel,
    due_date: '',
    estimated_hours: '4',
  })

  const [dragTaskId, setDragTaskId] = useState<string | null>(null)

  const clientMap = useMemo(() => new Map(data.clients.map((c) => [c.id, c.company_name])), [data.clients])
  const memberMap = useMemo(() => new Map(data.members.map((m) => [m.id, m.full_name])), [data.members])
  const projectMap = useMemo(() => new Map(data.projects.map((p) => [p.id, p.name])), [data.projects])

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.projects.filter((p) => {
      if (serviceFilter !== 'todos' && p.service_type !== serviceFilter) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        (clientMap.get(p.client_id) ?? '').toLowerCase().includes(q)
      )
    })
  }, [clientMap, data.projects, search, serviceFilter])

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase()
    return data.tasks.filter((t) => {
      if (serviceFilter !== 'todos' && t.service_type !== serviceFilter) return false
      if (projectFilter !== 'todos' && t.project_id !== projectFilter) return false
      if (!q) return true
      return t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q)
    })
  }, [data.tasks, projectFilter, search, serviceFilter])

  const openNewProject = () => {
    setEditingProj(null)
    setProjForm({
      name: '',
      client_id: data.clients[0]?.id ?? '',
      lead_member_id: data.members[0]?.id ?? '',
      service_type: 'web',
      status: 'planificacion',
      priority: 'media',
      budget: '0',
      progress: '0',
      start_date: new Date().toISOString().slice(0, 10),
      due_date: '',
      description: '',
      deliverable_url: '',
    })
    setProjModalOpen(true)
  }

  const openEditProject = (p: Project) => {
    setEditingProj(p)
    setProjForm({
      name: p.name,
      client_id: p.client_id,
      lead_member_id: p.lead_member_id ?? '',
      service_type: p.service_type,
      status: p.status,
      priority: p.priority,
      budget: String(p.budget),
      progress: String(p.progress),
      start_date: p.start_date ?? '',
      due_date: p.due_date ?? '',
      description: p.description ?? '',
      deliverable_url: p.deliverable_url ?? '',
    })
    setProjModalOpen(true)
  }

  const handleProjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!projForm.client_id) return
    const payload = {
      name: projForm.name.trim(),
      client_id: projForm.client_id,
      lead_member_id: projForm.lead_member_id || null,
      service_type: projForm.service_type,
      status: projForm.status,
      priority: projForm.priority,
      budget: Number(projForm.budget) || 0,
      progress: Math.min(100, Math.max(0, Number(projForm.progress) || 0)),
      start_date: projForm.start_date || null,
      due_date: projForm.due_date || null,
      description: projForm.description.trim() || null,
      deliverable_url: projForm.deliverable_url.trim() || null,
    }
    if (editingProj) {
      await updateProject(editingProj.id, payload)
    } else {
      await addProject(payload)
    }
    setProjModalOpen(false)
  }

  const openNewTask = (status: TaskStatus = 'por_hacer') => {
    setEditingTask(null)
    const defaultProj = data.projects[0]
    setTaskForm({
      title: '',
      description: '',
      project_id: projectFilter !== 'todos' ? projectFilter : defaultProj?.id ?? '',
      assignee_member_id: data.members[0]?.id ?? '',
      service_type: defaultProj?.service_type ?? 'marketing',
      status,
      priority: 'media',
      due_date: '',
      estimated_hours: '4',
    })
    setTaskModalOpen(true)
  }

  const openEditTask = (t: Task) => {
    setEditingTask(t)
    setTaskForm({
      title: t.title,
      description: t.description ?? '',
      project_id: t.project_id ?? '',
      assignee_member_id: t.assignee_member_id ?? '',
      service_type: t.service_type,
      status: t.status,
      priority: t.priority,
      due_date: t.due_date ?? '',
      estimated_hours: String(t.estimated_hours),
    })
    setTaskModalOpen(true)
  }

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = {
      title: taskForm.title.trim(),
      description: taskForm.description.trim() || null,
      project_id: taskForm.project_id || null,
      assignee_member_id: taskForm.assignee_member_id || null,
      service_type: taskForm.service_type,
      status: taskForm.status,
      priority: taskForm.priority,
      due_date: taskForm.due_date || null,
      estimated_hours: Number(taskForm.estimated_hours) || 0,
      position: editingTask?.position ?? data.tasks.length,
    }
    if (editingTask) {
      await updateTask(editingTask.id, payload)
    } else {
      await addTask(payload)
    }
    setTaskModalOpen(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Proyectos y Kanban</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Seguimiento de entregables de video, desarrollo web, apps móviles, ERP y pauta publicitaria.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setTab('proyectos')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'proyectos' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Proyectos ({data.projects.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'kanban' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <FolderKanban className="h-3.5 w-3.5" /> Tablero Kanban ({data.tasks.length})
            </button>
          </div>
          {tab === 'proyectos' ? (
            <button
              type="button"
              onClick={openNewProject}
              disabled={data.clients.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Nuevo Proyecto
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openNewTask('por_hacer')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Nueva Tarea
            </button>
          )}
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
            placeholder={tab === 'proyectos' ? 'Buscar proyecto o cliente...' : 'Buscar tarea en el tablero...'}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="todos">Todos los servicios</option>
          {Object.entries(SERVICE_META).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        {tab === 'kanban' && (
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="todos">Todos los proyectos</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* TAB 1: PROJECTS */}
      {tab === 'proyectos' ? (
        data.projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={data.clients.length === 0 ? 'Primero crea un cliente en el CRM' : 'Sin proyectos todavía'}
            description={
              data.clients.length === 0
                ? 'Cada proyecto se vincula a una empresa cliente para llevar control de presupuesto y entregables.'
                : 'Crea tu primer proyecto de video, web, app móvil, ERP o campaña publicitaria.'
            }
            action={
              data.clients.length > 0 && (
                <button
                  type="button"
                  onClick={openNewProject}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> Crear proyecto
                </button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((p) => {
              const overdue = isOverdue(p.due_date, p.status === 'completado')
              const leadName = p.lead_member_id ? memberMap.get(p.lead_member_id) : null
              const taskCount = data.tasks.filter((t) => t.project_id === p.id).length
              const doneCount = data.tasks.filter((t) => t.project_id === p.id && t.status === 'hecho').length
              return (
                <div
                  key={p.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <ServiceBadge type={p.service_type} />
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditProject(p)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        title="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm(`¿Eliminar el proyecto "${p.name}"?`)) deleteProject(p.id)
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Eliminar"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">{p.name}</h3>
                  <p className="text-xs font-medium text-indigo-600">
                    {clientMap.get(p.client_id) ?? 'Cliente'}
                  </p>
                  {p.description && (
                    <p className="mt-2 line-clamp-2 text-xs text-slate-500">{p.description}</p>
                  )}

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">Progreso ({doneCount}/{taskCount} tareas)</span>
                      <span className="tabular-nums font-bold text-slate-900">{p.progress}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          p.progress === 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <ProjectStatusBadge status={p.status} />
                    <PriorityBadge priority={p.priority} />
                    <span className="tabular-nums text-xs font-bold text-slate-900">
                      {formatMoney(p.budget, currency)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                    <span className={`inline-flex items-center gap-1 ${overdue ? 'font-semibold text-rose-600' : ''}`}>
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(p.due_date)}
                    </span>
                    <div className="flex items-center gap-2">
                      {p.deliverable_url && (
                        <a
                          href={p.deliverable_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" /> Demo
                        </a>
                      )}
                      {leadName && (
                        <span
                          title={`Líder: ${leadName}`}
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white"
                        >
                          {getInitials(leadName)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : (
        /* TAB 2: KANBAN BOARD */
        <div className="flex gap-4 overflow-x-auto pb-4">
          {KANBAN_COLS.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status)
            const meta = TASK_STATUS_META[status]
            return (
              <div
                key={status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragTaskId) {
                    updateTask(dragTaskId, { status })
                    setDragTaskId(null)
                  }
                }}
                className={`flex min-h-[420px] w-72 shrink-0 flex-col rounded-2xl border border-t-4 border-slate-200 bg-slate-100/70 p-3 ${meta.accent}`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold tracking-wide text-slate-800 uppercase">
                      {meta.label}
                    </h3>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewTask(status)}
                    className="rounded-lg p-1 text-slate-500 hover:bg-white hover:text-indigo-600"
                    title="Agregar tarea aquí"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.map((t) => {
                    const assignee = t.assignee_member_id ? memberMap.get(t.assignee_member_id) : null
                    const overdue = isOverdue(t.due_date, t.status === 'hecho')
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDragTaskId(t.id)}
                        onClick={() => openEditTask(t)}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-indigo-300 hover:shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <ServiceBadge type={t.service_type} />
                          <PriorityBadge priority={t.priority} />
                        </div>
                        <h4 className="mt-2.5 text-sm font-semibold text-slate-900">{t.title}</h4>
                        {t.project_id && (
                          <div className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                            {projectMap.get(t.project_id) ?? 'Proyecto'}
                          </div>
                        )}
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {t.estimated_hours}h
                            </span>
                            {t.due_date && (
                              <span className={overdue ? 'font-semibold text-rose-600' : ''}>
                                {formatDate(t.due_date)}
                              </span>
                            )}
                          </div>
                          {assignee && (
                            <span
                              title={assignee}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white"
                            >
                              {getInitials(assignee)}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  {colTasks.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-400">
                      Arrastra una tarea aquí
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* PROJECT MODAL */}
      <Modal
        open={projModalOpen}
        onClose={() => setProjModalOpen(false)}
        title={editingProj ? 'Editar proyecto' : 'Nuevo proyecto'}
        subtitle="Define servicio, presupuesto, avance y fecha de entrega."
      >
        <form onSubmit={handleProjectSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nombre del proyecto *</label>
              <input
                type="text"
                required
                value={projForm.name}
                onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
                placeholder="Ej. ERP Almacén & Ventas v1"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Cliente *</label>
              <select
                required
                value={projForm.client_id}
                onChange={(e) => setProjForm({ ...projForm, client_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="">Selecciona cliente</option>
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.company_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Servicio</label>
              <select
                value={projForm.service_type}
                onChange={(e) => setProjForm({ ...projForm, service_type: e.target.value as ServiceType })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {Object.entries(SERVICE_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Estado</label>
              <select
                value={projForm.status}
                onChange={(e) => setProjForm({ ...projForm, status: e.target.value as ProjectStatus })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {Object.entries(PROJECT_STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Prioridad</label>
              <select
                value={projForm.priority}
                onChange={(e) => setProjForm({ ...projForm, priority: e.target.value as PriorityLevel })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Presupuesto ({currency})</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={projForm.budget}
                onChange={(e) => setProjForm({ ...projForm, budget: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Avance ({projForm.progress}%)</label>
              <input
                type="range"
                min="0"
                max="100"
                value={projForm.progress}
                onChange={(e) => setProjForm({ ...projForm, progress: e.target.value })}
                className="mt-2 w-full accent-indigo-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Fecha inicio</label>
              <input
                type="date"
                value={projForm.start_date}
                onChange={(e) => setProjForm({ ...projForm, start_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Fecha entrega</label>
              <input
                type="date"
                value={projForm.due_date}
                onChange={(e) => setProjForm({ ...projForm, due_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Líder de proyecto</label>
              <select
                value={projForm.lead_member_id}
                onChange={(e) => setProjForm({ ...projForm, lead_member_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="">Sin asignar</option>
                {data.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">URL entregable / demo</label>
              <input
                type="url"
                value={projForm.deliverable_url}
                onChange={(e) => setProjForm({ ...projForm, deliverable_url: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Descripción</label>
              <textarea
                rows={3}
                value={projForm.description}
                onChange={(e) => setProjForm({ ...projForm, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setProjModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editingProj ? 'Guardar cambios' : 'Crear proyecto'}
            </button>
          </div>
        </form>
      </Modal>

      {/* TASK MODAL */}
      <Modal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        title={editingTask ? 'Editar tarea' : 'Nueva tarea'}
        subtitle="Arrastra tarjetas en el tablero Kanban para actualizar su estado."
      >
        <form onSubmit={handleTaskSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Título de la tarea *</label>
            <input
              type="text"
              required
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="Ej. Editar Reel promocional #3"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Proyecto</label>
              <select
                value={taskForm.project_id}
                onChange={(e) => setTaskForm({ ...taskForm, project_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="">General (sin proyecto)</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Responsable</label>
              <select
                value={taskForm.assignee_member_id}
                onChange={(e) => setTaskForm({ ...taskForm, assignee_member_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="">Sin asignar</option>
                {data.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.full_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Servicio</label>
              <select
                value={taskForm.service_type}
                onChange={(e) => setTaskForm({ ...taskForm, service_type: e.target.value as ServiceType })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {Object.entries(SERVICE_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Columna / Estado</label>
              <select
                value={taskForm.status}
                onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskStatus })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {Object.entries(TASK_STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Prioridad</label>
              <select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as PriorityLevel })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {Object.entries(PRIORITY_META).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Horas estimadas</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={taskForm.estimated_hours}
                onChange={(e) => setTaskForm({ ...taskForm, estimated_hours: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Fecha límite</label>
              <input
                type="date"
                value={taskForm.due_date}
                onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Descripción</label>
            <textarea
              rows={3}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            {editingTask ? (
              <button
                type="button"
                onClick={() => {
                  deleteTask(editingTask.id)
                  setTaskModalOpen(false)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Eliminar tarea
              </button>
            ) : <span />}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTaskModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {editingTask ? 'Guardar' : 'Crear tarea'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
