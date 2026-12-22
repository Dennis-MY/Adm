import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createDemoData } from '../lib/demoData'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type {
  AppDataState,
  Client,
  Expense,
  MemberRole,
  Payment,
  Project,
  Quote,
  QuoteItem,
  Task,
  Workspace,
  WorkspaceMember,
} from '../types/database'

const DEMO_STORAGE_KEY = 'impulsa_adm_demo_state_v1'
const MODE_STORAGE_KEY = 'impulsa_adm_mode_v1'

export type AppMode = 'demo' | 'cloud'

export interface ToastItem {
  id: string
  type: 'success' | 'error' | 'info'
  message: string
}

interface AuthUserSummary {
  id: string
  email: string
  fullName: string
}

type QuoteItemInput = Omit<QuoteItem, 'id' | 'workspace_id' | 'quote_id' | 'line_total' | 'created_at'>

interface AppContextValue {
  mode: AppMode
  isCloudConfigured: boolean
  isInitializing: boolean
  isSyncing: boolean
  user: AuthUserSummary | null
  currentRole: MemberRole
  data: AppDataState
  toasts: ToastItem[]
  notify: (message: string, type?: ToastItem['type']) => void
  dismissToast: (id: string) => void
  enterDemoMode: () => void
  leaveDemoMode: () => void
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null; needsConfirm: boolean }>
  signOut: () => Promise<void>
  refreshCloudData: () => Promise<void>
  seedCloudDemoData: () => Promise<void>
  resetDemoData: () => void
  // Workspace
  updateWorkspace: (patch: Partial<Pick<Workspace, 'name' | 'currency' | 'tax_rate' | 'ruc' | 'email' | 'phone'>>) => Promise<void>
  // Members
  addMember: (payload: Omit<WorkspaceMember, 'id' | 'workspace_id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<void>
  updateMember: (id: string, patch: Partial<WorkspaceMember>) => Promise<void>
  deleteMember: (id: string) => Promise<void>
  // Clients
  addClient: (payload: Omit<Client, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>) => Promise<Client | null>
  updateClient: (id: string, patch: Partial<Client>) => Promise<void>
  deleteClient: (id: string) => Promise<void>
  // Projects
  addProject: (payload: Omit<Project, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>) => Promise<Project | null>
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  // Tasks
  addTask: (payload: Omit<Task, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>) => Promise<void>
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  // Quotes
  addQuote: (
    payload: Omit<Quote, 'id' | 'workspace_id' | 'created_at' | 'updated_at' | 'subtotal' | 'tax_amount' | 'total'>,
    items: QuoteItemInput[]
  ) => Promise<void>
  updateQuoteStatus: (id: string, status: Quote['status']) => Promise<void>
  deleteQuote: (id: string) => Promise<void>
  convertQuoteToPayment: (quoteId: string) => Promise<void>
  // Payments
  addPayment: (payload: Omit<Payment, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>) => Promise<void>
  updatePayment: (id: string, patch: Partial<Payment>) => Promise<void>
  deletePayment: (id: string) => Promise<void>
  // Expenses
  addExpense: (payload: Omit<Expense, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>) => Promise<void>
  updateExpense: (id: string, patch: Partial<Expense>) => Promise<void>
  deleteExpense: (id: string) => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function loadDemoFromStorage(): AppDataState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as AppDataState
    }
  } catch {
    // ignore corrupt localStorage
  }
  return createDemoData()
}

function computeQuoteTotals(items: QuoteItemInput[], taxRate: number) {
  const subtotal = Math.round(items.reduce((acc, it) => acc + Number(it.quantity) * Number(it.unit_price), 0) * 100) / 100
  const tax_amount = Math.round(subtotal * (Number(taxRate) / 100) * 100) / 100
  const total = Math.round((subtotal + tax_amount) * 100) / 100
  return { subtotal, tax_amount, total }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AppMode>(() => {
    const saved = localStorage.getItem(MODE_STORAGE_KEY)
    if (saved === 'demo') return 'demo'
    if (saved === 'cloud' && isSupabaseConfigured) return 'cloud'
    return 'cloud'
  })
  const [isInitializing, setIsInitializing] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)
  const [user, setUser] = useState<AuthUserSummary | null>(null)
  const [data, setData] = useState<AppDataState>(() => loadDemoFromStorage())
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const notify = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = uid('toast')
    setToasts((prev) => [...prev.slice(-3), { id, type, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Persist demo state to localStorage
  useEffect(() => {
    if (mode === 'demo') {
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data))
      } catch {
        // ignore quota errors
      }
    }
  }, [data, mode])

  const loadCloudData = useCallback(
    async (userId: string) => {
      if (!supabase) return
      setIsSyncing(true)
      try {
        // Ensure workspace membership exists (created automatically by DB trigger on signup)
        const { data: membershipRows, error: memErr } = await supabase
          .from('workspace_members')
          .select('workspace_id, role')
          .eq('user_id', userId)
          .eq('status', 'active')
          .limit(1)

        if (memErr) throw memErr
        const workspaceId = membershipRows?.[0]?.workspace_id
        if (!workspaceId) {
          throw new Error('No se encontró un espacio de trabajo activo para tu usuario.')
        }

        const [wsRes, memRes, cliRes, projRes, taskRes, quoRes, qiRes, payRes, expRes] = await Promise.all([
          supabase.from('workspaces').select('*').eq('id', workspaceId).single(),
          supabase.from('workspace_members').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: true }),
          supabase.from('clients').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
          supabase.from('projects').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
          supabase.from('tasks').select('*').eq('workspace_id', workspaceId).order('position', { ascending: true }),
          supabase.from('quotes').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
          supabase.from('quote_items').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: true }),
          supabase.from('payments').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
          supabase.from('expenses').select('*').eq('workspace_id', workspaceId).order('expense_date', { ascending: false }),
        ])

        const firstError =
          wsRes.error ||
          memRes.error ||
          cliRes.error ||
          projRes.error ||
          taskRes.error ||
          quoRes.error ||
          qiRes.error ||
          payRes.error ||
          expRes.error
        if (firstError) throw firstError

        setData({
          workspace: wsRes.data as Workspace,
          members: (memRes.data ?? []) as WorkspaceMember[],
          clients: (cliRes.data ?? []) as Client[],
          projects: (projRes.data ?? []) as Project[],
          tasks: (taskRes.data ?? []) as Task[],
          quotes: (quoRes.data ?? []) as Quote[],
          quoteItems: (qiRes.data ?? []) as QuoteItem[],
          payments: (payRes.data ?? []) as Payment[],
          expenses: (expRes.data ?? []) as Expense[],
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al sincronizar con Supabase'
        notify(msg, 'error')
      } finally {
        setIsSyncing(false)
      }
    },
    [notify]
  )

  // Auth lifecycle using getClaims() per Supabase v2.x best practices
  useEffect(() => {
    let active = true

    const init = async () => {
      if (!supabase || !isSupabaseConfigured) {
        if (active) {
          setMode('demo')
          setData(loadDemoFromStorage())
          setIsInitializing(false)
        }
        return
      }

      const savedMode = localStorage.getItem(MODE_STORAGE_KEY)
      if (savedMode === 'demo') {
        if (active) {
          setMode('demo')
          setData(loadDemoFromStorage())
          setIsInitializing(false)
        }
        return
      }

      try {
        const { data: claimsData } = await supabase.auth.getClaims()
        const claims = claimsData?.claims as { sub?: string; email?: string; user_metadata?: { full_name?: string } } | null
        if (claims?.sub && active) {
          const email = claims.email ?? ''
          const fullName = claims.user_metadata?.full_name ?? email.split('@')[0] ?? 'Usuario'
          setUser({ id: claims.sub, email, fullName })
          setMode('cloud')
          await loadCloudData(claims.sub)
        } else if (active) {
          setUser(null)
        }
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setIsInitializing(false)
      }
    }

    init()

    if (!supabase) return () => { active = false }

    const { data: sub } = supabase.auth.onAuthStateChange(async (event) => {
      if (!active) return
      if (event === 'SIGNED_OUT') {
        setUser(null)
        return
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        const { data: claimsData } = await supabase!.auth.getClaims()
        const claims = claimsData?.claims as { sub?: string; email?: string; user_metadata?: { full_name?: string } } | null
        if (claims?.sub && active) {
          const email = claims.email ?? ''
          const fullName = claims.user_metadata?.full_name ?? email.split('@')[0] ?? 'Usuario'
          setUser({ id: claims.sub, email, fullName })
          if (event === 'SIGNED_IN') {
            localStorage.setItem(MODE_STORAGE_KEY, 'cloud')
            setMode('cloud')
            await loadCloudData(claims.sub)
          }
        }
      }
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [loadCloudData])

  const enterDemoMode = useCallback(() => {
    localStorage.setItem(MODE_STORAGE_KEY, 'demo')
    setMode('demo')
    setData(loadDemoFromStorage())
    notify('Modo Demo Local activado con datos de ejemplo', 'info')
  }, [notify])

  const leaveDemoMode = useCallback(() => {
    localStorage.setItem(MODE_STORAGE_KEY, 'cloud')
    setMode('cloud')
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase no está configurado en .env.local' }
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error.message }
    return { error: null }
  }, [])

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    if (!supabase) return { error: 'Supabase no está configurado en .env.local', needsConfirm: false }
    const { data: res, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (error) return { error: error.message, needsConfirm: false }
    const needsConfirm = !res.session
    return { error: null, needsConfirm }
  }, [])

  const signOut = useCallback(async () => {
    if (mode === 'demo') {
      leaveDemoMode()
      return
    }
    if (supabase) {
      await supabase.auth.signOut()
    }
    setUser(null)
    notify('Sesión cerrada correctamente', 'info')
  }, [leaveDemoMode, mode, notify])

  const refreshCloudData = useCallback(async () => {
    if (mode === 'cloud' && user) {
      await loadCloudData(user.id)
      notify('Datos actualizados desde Supabase', 'info')
    }
  }, [loadCloudData, mode, notify, user])

  const resetDemoData = useCallback(() => {
    const fresh = createDemoData()
    setData(fresh)
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh))
    notify('Datos de ejemplo restaurados', 'info')
  }, [notify])

  const seedCloudDemoData = useCallback(async () => {
    if (mode !== 'cloud' || !supabase || !user) return
    setIsSyncing(true)
    try {
      const wsId = data.workspace.id
      const sample = createDemoData()

      // Insert extra members (avoid duplicating current user email)
      const existingEmails = new Set(data.members.map((m) => m.email.toLowerCase()))
      const memberMap = new Map<string, string>()
      const myMemberId = data.members.find((m) => m.user_id === user.id)?.id ?? data.members[0]?.id ?? null
      if (myMemberId) memberMap.set('mem-1', myMemberId)

      for (const m of sample.members.slice(1)) {
        if (existingEmails.has(m.email.toLowerCase())) continue
        const { data: inserted, error } = await supabase
          .from('workspace_members')
          .insert({
            workspace_id: wsId,
            full_name: m.full_name,
            email: m.email,
            role: m.role,
            specialty: m.specialty,
            monthly_capacity_hours: m.monthly_capacity_hours,
            hourly_rate: m.hourly_rate,
            status: m.status,
          })
          .select('id')
          .single()
        if (error) throw error
        memberMap.set(m.id, inserted.id)
      }

      const clientMap = new Map<string, string>()
      for (const c of sample.clients) {
        const { data: inserted, error } = await supabase
          .from('clients')
          .insert({
            workspace_id: wsId,
            company_name: c.company_name,
            contact_name: c.contact_name,
            email: c.email,
            phone: c.phone,
            ruc_dni: c.ruc_dni,
            industry: c.industry,
            stage: c.stage,
            source: c.source,
            estimated_value: c.estimated_value,
            notes: c.notes,
            owner_member_id: c.owner_member_id ? memberMap.get(c.owner_member_id) ?? myMemberId : myMemberId,
          })
          .select('id')
          .single()
        if (error) throw error
        clientMap.set(c.id, inserted.id)
      }

      const projectMap = new Map<string, string>()
      for (const p of sample.projects) {
        const { data: inserted, error } = await supabase
          .from('projects')
          .insert({
            workspace_id: wsId,
            client_id: clientMap.get(p.client_id)!,
            lead_member_id: p.lead_member_id ? memberMap.get(p.lead_member_id) ?? myMemberId : myMemberId,
            name: p.name,
            service_type: p.service_type,
            status: p.status,
            priority: p.priority,
            budget: p.budget,
            progress: p.progress,
            start_date: p.start_date,
            due_date: p.due_date,
            description: p.description,
            deliverable_url: p.deliverable_url,
          })
          .select('id')
          .single()
        if (error) throw error
        projectMap.set(p.id, inserted.id)
      }

      await supabase.from('tasks').insert(
        sample.tasks.map((t) => ({
          workspace_id: wsId,
          project_id: t.project_id ? projectMap.get(t.project_id) ?? null : null,
          assignee_member_id: t.assignee_member_id ? memberMap.get(t.assignee_member_id) ?? null : null,
          title: t.title,
          description: t.description,
          service_type: t.service_type,
          status: t.status,
          priority: t.priority,
          due_date: t.due_date,
          estimated_hours: t.estimated_hours,
          position: t.position,
        }))
      )

      const quoteMap = new Map<string, string>()
      for (const q of sample.quotes) {
        const uniqueNum = `${q.quote_number}-${Math.floor(10 + Math.random() * 89)}`
        const { data: inserted, error } = await supabase
          .from('quotes')
          .insert({
            workspace_id: wsId,
            client_id: clientMap.get(q.client_id)!,
            project_id: q.project_id ? projectMap.get(q.project_id) ?? null : null,
            quote_number: uniqueNum,
            title: q.title,
            status: q.status,
            currency: q.currency,
            subtotal: q.subtotal,
            tax_rate: q.tax_rate,
            tax_amount: q.tax_amount,
            total: q.total,
            valid_until: q.valid_until,
            notes: q.notes,
          })
          .select('id')
          .single()
        if (error) throw error
        quoteMap.set(q.id, inserted.id)
      }

      await supabase.from('quote_items').insert(
        sample.quoteItems.map((qi) => ({
          workspace_id: wsId,
          quote_id: quoteMap.get(qi.quote_id)!,
          description: qi.description,
          service_type: qi.service_type,
          quantity: qi.quantity,
          unit_price: qi.unit_price,
        }))
      )

      await supabase.from('payments').insert(
        sample.payments.map((pay) => ({
          workspace_id: wsId,
          client_id: pay.client_id ? clientMap.get(pay.client_id) ?? null : null,
          project_id: pay.project_id ? projectMap.get(pay.project_id) ?? null : null,
          quote_id: pay.quote_id ? quoteMap.get(pay.quote_id) ?? null : null,
          concept: pay.concept,
          amount: pay.amount,
          status: pay.status,
          method: pay.method,
          due_date: pay.due_date,
          paid_at: pay.paid_at,
          reference: pay.reference,
        }))
      )

      await supabase.from('expenses').insert(
        sample.expenses.map((exp) => ({
          workspace_id: wsId,
          project_id: exp.project_id ? projectMap.get(exp.project_id) ?? null : null,
          concept: exp.concept,
          category: exp.category,
          amount: exp.amount,
          expense_date: exp.expense_date,
          vendor: exp.vendor,
          notes: exp.notes,
        }))
      )

      await loadCloudData(user.id)
      notify('Datos de ejemplo cargados en Supabase correctamente')
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error al cargar datos de ejemplo', 'error')
    } finally {
      setIsSyncing(false)
    }
  }, [data.members, data.workspace.id, loadCloudData, mode, notify, user])

  const currentRole: MemberRole = useMemo(() => {
    if (mode === 'demo') return 'admin'
    if (!user) return 'viewer'
    return data.members.find((m) => m.user_id === user.id)?.role ?? 'admin'
  }, [data.members, mode, user])

  // ==================== CRUD HELPERS ====================

  const updateWorkspace: AppContextValue['updateWorkspace'] = async (patch) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('workspaces').update(patch).eq('id', data.workspace.id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({ ...prev, workspace: { ...prev.workspace, ...patch, updated_at: now } }))
    notify('Configuración guardada')
  }

  const addMember: AppContextValue['addMember'] = async (payload) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { data: row, error } = await supabase
        .from('workspace_members')
        .insert({ ...payload, workspace_id: data.workspace.id })
        .select('*')
        .single()
      if (error) { notify(error.message, 'error'); return }
      setData((prev) => ({ ...prev, members: [...prev.members, row as WorkspaceMember] }))
    } else {
      const item: WorkspaceMember = { ...payload, id: uid('mem'), workspace_id: data.workspace.id, user_id: null, created_at: now, updated_at: now }
      setData((prev) => ({ ...prev, members: [...prev.members, item] }))
    }
    notify('Miembro agregado al equipo')
  }

  const updateMember: AppContextValue['updateMember'] = async (id, patch) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('workspace_members').update(patch).eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      members: prev.members.map((m) => (m.id === id ? { ...m, ...patch, updated_at: now } : m)),
    }))
    notify('Miembro actualizado')
  }

  const deleteMember: AppContextValue['deleteMember'] = async (id) => {
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('workspace_members').delete().eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({ ...prev, members: prev.members.filter((m) => m.id !== id) }))
    notify('Miembro eliminado del equipo', 'info')
  }

  const addClient: AppContextValue['addClient'] = async (payload) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { data: row, error } = await supabase
        .from('clients')
        .insert({ ...payload, workspace_id: data.workspace.id })
        .select('*')
        .single()
      if (error) { notify(error.message, 'error'); return null }
      const created = row as Client
      setData((prev) => ({ ...prev, clients: [created, ...prev.clients] }))
      notify('Cliente / lead creado')
      return created
    }
    const created: Client = { ...payload, id: uid('cli'), workspace_id: data.workspace.id, created_at: now, updated_at: now }
    setData((prev) => ({ ...prev, clients: [created, ...prev.clients] }))
    notify('Cliente / lead creado')
    return created
  }

  const updateClient: AppContextValue['updateClient'] = async (id, patch) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('clients').update(patch).eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch, updated_at: now } : c)),
    }))
    notify('Cliente actualizado')
  }

  const deleteClient: AppContextValue['deleteClient'] = async (id) => {
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('clients').delete().eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
      projects: prev.projects.filter((p) => p.client_id !== id),
    }))
    notify('Cliente eliminado', 'info')
  }

  const addProject: AppContextValue['addProject'] = async (payload) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { data: row, error } = await supabase
        .from('projects')
        .insert({ ...payload, workspace_id: data.workspace.id })
        .select('*')
        .single()
      if (error) { notify(error.message, 'error'); return null }
      const created = row as Project
      setData((prev) => ({ ...prev, projects: [created, ...prev.projects] }))
      notify('Proyecto creado')
      return created
    }
    const created: Project = { ...payload, id: uid('proj'), workspace_id: data.workspace.id, created_at: now, updated_at: now }
    setData((prev) => ({ ...prev, projects: [created, ...prev.projects] }))
    notify('Proyecto creado')
    return created
  }

  const updateProject: AppContextValue['updateProject'] = async (id, patch) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('projects').update(patch).eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch, updated_at: now } : p)),
    }))
    notify('Proyecto actualizado')
  }

  const deleteProject: AppContextValue['deleteProject'] = async (id) => {
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('projects').delete().eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
      tasks: prev.tasks.filter((t) => t.project_id !== id),
    }))
    notify('Proyecto eliminado', 'info')
  }

  const addTask: AppContextValue['addTask'] = async (payload) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { data: row, error } = await supabase
        .from('tasks')
        .insert({ ...payload, workspace_id: data.workspace.id })
        .select('*')
        .single()
      if (error) { notify(error.message, 'error'); return }
      setData((prev) => ({ ...prev, tasks: [...prev.tasks, row as Task] }))
    } else {
      const created: Task = { ...payload, id: uid('task'), workspace_id: data.workspace.id, created_at: now, updated_at: now }
      setData((prev) => ({ ...prev, tasks: [...prev.tasks, created] }))
    }
    notify('Tarea agregada al tablero')
  }

  const updateTask: AppContextValue['updateTask'] = async (id, patch) => {
    const now = new Date().toISOString()
    // Optimistic update for snappy Kanban drag-and-drop
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch, updated_at: now } : t)),
    }))
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('tasks').update(patch).eq('id', id)
      if (error) {
        notify(error.message, 'error')
        if (user) await loadCloudData(user.id)
      }
    }
  }

  const deleteTask: AppContextValue['deleteTask'] = async (id) => {
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('tasks').delete().eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }))
    notify('Tarea eliminada', 'info')
  }

  const addQuote: AppContextValue['addQuote'] = async (payload, items) => {
    const now = new Date().toISOString()
    const { subtotal, tax_amount, total } = computeQuoteTotals(items, payload.tax_rate)

    if (mode === 'cloud' && supabase) {
      const { data: qRow, error } = await supabase
        .from('quotes')
        .insert({
          ...payload,
          workspace_id: data.workspace.id,
          subtotal,
          tax_amount,
          total,
        })
        .select('*')
        .single()
      if (error) { notify(error.message, 'error'); return }
      const createdQuote = qRow as Quote
      const { data: qiRows, error: qiErr } = await supabase
        .from('quote_items')
        .insert(
          items.map((it) => ({
            workspace_id: data.workspace.id,
            quote_id: createdQuote.id,
            description: it.description,
            service_type: it.service_type,
            quantity: it.quantity,
            unit_price: it.unit_price,
          }))
        )
        .select('*')
      if (qiErr) { notify(qiErr.message, 'error'); return }
      setData((prev) => ({
        ...prev,
        quotes: [createdQuote, ...prev.quotes],
        quoteItems: [...prev.quoteItems, ...((qiRows ?? []) as QuoteItem[])],
      }))
    } else {
      const createdQuote: Quote = {
        ...payload,
        id: uid('quo'),
        workspace_id: data.workspace.id,
        subtotal,
        tax_amount,
        total,
        created_at: now,
        updated_at: now,
      }
      const createdItems: QuoteItem[] = items.map((it) => ({
        ...it,
        id: uid('qi'),
        workspace_id: data.workspace.id,
        quote_id: createdQuote.id,
        line_total: Math.round(Number(it.quantity) * Number(it.unit_price) * 100) / 100,
        created_at: now,
      }))
      setData((prev) => ({
        ...prev,
        quotes: [createdQuote, ...prev.quotes],
        quoteItems: [...prev.quoteItems, ...createdItems],
      }))
    }
    notify('Cotización creada correctamente')
  }

  const updateQuoteStatus: AppContextValue['updateQuoteStatus'] = async (id, status) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('quotes').update({ status }).eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      quotes: prev.quotes.map((q) => (q.id === id ? { ...q, status, updated_at: now } : q)),
    }))
    notify('Estado de cotización actualizado')
  }

  const deleteQuote: AppContextValue['deleteQuote'] = async (id) => {
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('quotes').delete().eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      quotes: prev.quotes.filter((q) => q.id !== id),
      quoteItems: prev.quoteItems.filter((qi) => qi.quote_id !== id),
    }))
    notify('Cotización eliminada', 'info')
  }

  const addPayment: AppContextValue['addPayment'] = async (payload) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { data: row, error } = await supabase
        .from('payments')
        .insert({ ...payload, workspace_id: data.workspace.id })
        .select('*')
        .single()
      if (error) { notify(error.message, 'error'); return }
      setData((prev) => ({ ...prev, payments: [row as Payment, ...prev.payments] }))
    } else {
      const created: Payment = { ...payload, id: uid('pay'), workspace_id: data.workspace.id, created_at: now, updated_at: now }
      setData((prev) => ({ ...prev, payments: [created, ...prev.payments] }))
    }
    notify('Cobro registrado')
  }

  const convertQuoteToPayment: AppContextValue['convertQuoteToPayment'] = async (quoteId) => {
    const quote = data.quotes.find((q) => q.id === quoteId)
    if (!quote) return
    await updateQuoteStatus(quoteId, 'aprobada')
    await addPayment({
      client_id: quote.client_id,
      project_id: quote.project_id,
      quote_id: quote.id,
      concept: `Cobro según ${quote.quote_number}: ${quote.title}`,
      amount: quote.total,
      status: 'pendiente',
      method: 'transferencia',
      due_date: quote.valid_until ?? new Date().toISOString().slice(0, 10),
      paid_at: null,
      reference: null,
    })
  }

  const updatePayment: AppContextValue['updatePayment'] = async (id, patch) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('payments').update(patch).eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === id ? { ...p, ...patch, updated_at: now } : p)),
    }))
    notify('Cobro actualizado')
  }

  const deletePayment: AppContextValue['deletePayment'] = async (id) => {
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('payments').delete().eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({ ...prev, payments: prev.payments.filter((p) => p.id !== id) }))
    notify('Cobro eliminado', 'info')
  }

  const addExpense: AppContextValue['addExpense'] = async (payload) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { data: row, error } = await supabase
        .from('expenses')
        .insert({ ...payload, workspace_id: data.workspace.id })
        .select('*')
        .single()
      if (error) { notify(error.message, 'error'); return }
      setData((prev) => ({ ...prev, expenses: [row as Expense, ...prev.expenses] }))
    } else {
      const created: Expense = { ...payload, id: uid('exp'), workspace_id: data.workspace.id, created_at: now, updated_at: now }
      setData((prev) => ({ ...prev, expenses: [created, ...prev.expenses] }))
    }
    notify('Gasto registrado')
  }

  const updateExpense: AppContextValue['updateExpense'] = async (id, patch) => {
    const now = new Date().toISOString()
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('expenses').update(patch).eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...patch, updated_at: now } : e)),
    }))
    notify('Gasto actualizado')
  }

  const deleteExpense: AppContextValue['deleteExpense'] = async (id) => {
    if (mode === 'cloud' && supabase) {
      const { error } = await supabase.from('expenses').delete().eq('id', id)
      if (error) { notify(error.message, 'error'); return }
    }
    setData((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }))
    notify('Gasto eliminado', 'info')
  }

  const value: AppContextValue = {
    mode,
    isCloudConfigured: isSupabaseConfigured,
    isInitializing,
    isSyncing,
    user,
    currentRole,
    data,
    toasts,
    notify,
    dismissToast,
    enterDemoMode,
    leaveDemoMode,
    signIn,
    signUp,
    signOut,
    refreshCloudData,
    seedCloudDemoData,
    resetDemoData,
    updateWorkspace,
    addMember,
    updateMember,
    deleteMember,
    addClient,
    updateClient,
    deleteClient,
    addProject,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    deleteTask,
    addQuote,
    updateQuoteStatus,
    deleteQuote,
    convertQuoteToPayment,
    addPayment,
    updatePayment,
    deletePayment,
    addExpense,
    updateExpense,
    deleteExpense,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider')
  return ctx
}
