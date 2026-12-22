export type CurrencyCode = 'PEN' | 'USD' | 'MXN' | 'EUR'

export type MemberRole = 'admin' | 'manager' | 'member' | 'viewer'
export type MemberStatus = 'active' | 'invited' | 'inactive'

export type ClientStage =
  | 'lead'
  | 'contactado'
  | 'propuesta'
  | 'negociacion'
  | 'activo'
  | 'inactivo'

export type ServiceType =
  | 'video'
  | 'web'
  | 'app_movil'
  | 'erp'
  | 'marketing'
  | 'diseno'
  | 'consultoria'

export type ProjectStatus =
  | 'planificacion'
  | 'en_progreso'
  | 'revision'
  | 'completado'
  | 'pausado'

export type TaskStatus =
  | 'backlog'
  | 'por_hacer'
  | 'en_progreso'
  | 'revision'
  | 'hecho'

export type PriorityLevel = 'baja' | 'media' | 'alta' | 'urgente'

export type QuoteStatus =
  | 'borrador'
  | 'enviada'
  | 'aprobada'
  | 'rechazada'
  | 'vencida'

export type PaymentStatus = 'pendiente' | 'pagado' | 'vencido' | 'anulado'
export type PaymentMethod =
  | 'transferencia'
  | 'yape_plin'
  | 'tarjeta'
  | 'efectivo'
  | 'otro'

export type ExpenseCategory =
  | 'software'
  | 'publicidad'
  | 'freelancers'
  | 'equipos'
  | 'planilla'
  | 'oficina'
  | 'impuestos'
  | 'otros'

export interface Workspace {
  id: string
  name: string
  currency: CurrencyCode
  tax_rate: number
  ruc: string | null
  email: string | null
  phone: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface WorkspaceMember {
  id: string
  workspace_id: string
  user_id: string | null
  full_name: string
  email: string
  role: MemberRole
  specialty: string
  monthly_capacity_hours: number
  hourly_rate: number
  status: MemberStatus
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  workspace_id: string
  company_name: string
  contact_name: string
  email: string | null
  phone: string | null
  ruc_dni: string | null
  industry: string | null
  stage: ClientStage
  source: string | null
  estimated_value: number
  notes: string | null
  owner_member_id: string | null
  created_at: string
  updated_at: string
}

export interface Project {
  id: string
  workspace_id: string
  client_id: string
  lead_member_id: string | null
  name: string
  service_type: ServiceType
  status: ProjectStatus
  priority: PriorityLevel
  budget: number
  progress: number
  start_date: string | null
  due_date: string | null
  description: string | null
  deliverable_url: string | null
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  workspace_id: string
  project_id: string | null
  assignee_member_id: string | null
  title: string
  description: string | null
  service_type: ServiceType
  status: TaskStatus
  priority: PriorityLevel
  due_date: string | null
  estimated_hours: number
  position: number
  created_at: string
  updated_at: string
}

export interface QuoteItem {
  id: string
  workspace_id: string
  quote_id: string
  description: string
  service_type: ServiceType
  quantity: number
  unit_price: number
  line_total: number
  created_at: string
}

export interface Quote {
  id: string
  workspace_id: string
  client_id: string
  project_id: string | null
  quote_number: string
  title: string
  status: QuoteStatus
  currency: CurrencyCode
  subtotal: number
  tax_rate: number
  tax_amount: number
  total: number
  valid_until: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Payment {
  id: string
  workspace_id: string
  client_id: string | null
  project_id: string | null
  quote_id: string | null
  concept: string
  amount: number
  status: PaymentStatus
  method: PaymentMethod
  due_date: string | null
  paid_at: string | null
  reference: string | null
  created_at: string
  updated_at: string
}

export interface Expense {
  id: string
  workspace_id: string
  project_id: string | null
  concept: string
  category: ExpenseCategory
  amount: number
  expense_date: string
  vendor: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface AppDataState {
  workspace: Workspace
  members: WorkspaceMember[]
  clients: Client[]
  projects: Project[]
  tasks: Task[]
  quotes: Quote[]
  quoteItems: QuoteItem[]
  payments: Payment[]
  expenses: Expense[]
}
