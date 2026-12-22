import type {
  ClientStage,
  CurrencyCode,
  ExpenseCategory,
  MemberRole,
  PaymentMethod,
  PaymentStatus,
  PriorityLevel,
  ProjectStatus,
  QuoteStatus,
  ServiceType,
  TaskStatus,
} from '../types/database'

const CURRENCY_CONFIG: Record<CurrencyCode, { locale: string; symbol: string }> = {
  PEN: { locale: 'es-PE', symbol: 'S/' },
  USD: { locale: 'en-US', symbol: '$' },
  MXN: { locale: 'es-MX', symbol: '$' },
  EUR: { locale: 'es-ES', symbol: '€' },
}

export function formatMoney(amount: number, currency: CurrencyCode = 'PEN'): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.PEN
  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe)
  return `${cfg.symbol} ${formatted}`
}

export function formatMoneyCompact(amount: number, currency: CurrencyCode = 'PEN'): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.PEN
  if (Math.abs(safe) >= 1000) {
    return `${cfg.symbol} ${(safe / 1000).toFixed(1)}k`
  }
  return `${cfg.symbol} ${Math.round(safe)}`
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export const SERVICE_META: Record<
  ServiceType,
  { label: string; badge: string; dot: string; chartColor: string }
> = {
  video: {
    label: 'Video / Reels',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    chartColor: '#e11d48',
  },
  web: {
    label: 'Página Web',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    chartColor: '#2563eb',
  },
  app_movil: {
    label: 'App Móvil',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    dot: 'bg-violet-500',
    chartColor: '#7c3aed',
  },
  erp: {
    label: 'Sistema ERP',
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    dot: 'bg-cyan-500',
    chartColor: '#0891b2',
  },
  marketing: {
    label: 'Marketing / Ads',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
    chartColor: '#ea580c',
  },
  diseno: {
    label: 'Diseño / Branding',
    badge: 'bg-pink-50 text-pink-700 border-pink-200',
    dot: 'bg-pink-500',
    chartColor: '#db2777',
  },
  consultoria: {
    label: 'Consultoría',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    chartColor: '#059669',
  },
}

export const CLIENT_STAGE_META: Record<
  ClientStage,
  { label: string; badge: string; columnBg: string }
> = {
  lead: { label: 'Nuevo Lead', badge: 'bg-slate-100 text-slate-700 border-slate-200', columnBg: 'bg-slate-100/70' },
  contactado: { label: 'Contactado', badge: 'bg-sky-50 text-sky-700 border-sky-200', columnBg: 'bg-sky-50/70' },
  propuesta: { label: 'Propuesta', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', columnBg: 'bg-indigo-50/70' },
  negociacion: { label: 'Negociación', badge: 'bg-amber-50 text-amber-700 border-amber-200', columnBg: 'bg-amber-50/70' },
  activo: { label: 'Cliente Activo', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', columnBg: 'bg-emerald-50/70' },
  inactivo: { label: 'Inactivo', badge: 'bg-rose-50 text-rose-700 border-rose-200', columnBg: 'bg-rose-50/60' },
}

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; badge: string }
> = {
  planificacion: { label: 'Planificación', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  en_progreso: { label: 'En progreso', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  revision: { label: 'En revisión', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  completado: { label: 'Completado', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pausado: { label: 'Pausado', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
}

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; accent: string }
> = {
  backlog: { label: 'Pendiente / Backlog', accent: 'border-t-slate-400' },
  por_hacer: { label: 'Por hacer', accent: 'border-t-sky-500' },
  en_progreso: { label: 'En progreso', accent: 'border-t-indigo-500' },
  revision: { label: 'Revisión cliente', accent: 'border-t-amber-500' },
  hecho: { label: 'Finalizado', accent: 'border-t-emerald-500' },
}

export const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; badge: string }
> = {
  baja: { label: 'Baja', badge: 'bg-slate-100 text-slate-600' },
  media: { label: 'Media', badge: 'bg-blue-50 text-blue-700' },
  alta: { label: 'Alta', badge: 'bg-orange-50 text-orange-700' },
  urgente: { label: 'Urgente', badge: 'bg-rose-100 text-rose-700 font-semibold' },
}

export const QUOTE_STATUS_META: Record<
  QuoteStatus,
  { label: string; badge: string }
> = {
  borrador: { label: 'Borrador', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  enviada: { label: 'Enviada', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  aprobada: { label: 'Aprobada', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rechazada: { label: 'Rechazada', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  vencida: { label: 'Vencida', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
}

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badge: string }
> = {
  pendiente: { label: 'Pendiente', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  pagado: { label: 'Pagado', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  vencido: { label: 'Vencido', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  anulado: { label: 'Anulado', badge: 'bg-slate-100 text-slate-500 border-slate-200' },
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  transferencia: 'Transferencia bancaria',
  yape_plin: 'Yape / Plin',
  tarjeta: 'Tarjeta',
  efectivo: 'Efectivo',
  otro: 'Otro',
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  software: 'Software / SaaS',
  publicidad: 'Pauta publicitaria',
  freelancers: 'Freelancers',
  equipos: 'Equipos / Cámara',
  planilla: 'Planilla / Equipo',
  oficina: 'Oficina',
  impuestos: 'Impuestos / IGV',
  otros: 'Otros',
}

export const ROLE_META: Record<MemberRole, { label: string; badge: string }> = {
  admin: { label: 'Administrador', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  manager: { label: 'Project Manager', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  member: { label: 'Especialista', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  viewer: { label: 'Solo lectura', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
}

export function isOverdue(dateStr: string | null | undefined, completed = false): boolean {
  if (!dateStr || completed) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${dateStr.slice(0, 10)}T00:00:00`)
  return target < today
}

export function makeMonthIso(monthsOffset: number, day = 15): string {
  const d = new Date()
  d.setMonth(d.getMonth() + monthsOffset)
  d.setDate(Math.min(day, 28))
  return d.toISOString().slice(0, 10)
}
