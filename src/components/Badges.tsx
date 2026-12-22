import {
  Briefcase,
  Database,
  Globe,
  Megaphone,
  Palette,
  Smartphone,
  Video,
} from 'lucide-react'
import {
  CLIENT_STAGE_META,
  PAYMENT_STATUS_META,
  PRIORITY_META,
  PROJECT_STATUS_META,
  QUOTE_STATUS_META,
  ROLE_META,
  SERVICE_META,
} from '../lib/format'
import type {
  ClientStage,
  MemberRole,
  PaymentStatus,
  PriorityLevel,
  ProjectStatus,
  QuoteStatus,
  ServiceType,
} from '../types/database'

const SERVICE_ICONS: Record<ServiceType, React.ComponentType<{ className?: string }>> = {
  video: Video,
  web: Globe,
  app_movil: Smartphone,
  erp: Database,
  marketing: Megaphone,
  diseno: Palette,
  consultoria: Briefcase,
}

export function ServiceBadge({ type }: { type: ServiceType }) {
  const meta = SERVICE_META[type]
  const Icon = SERVICE_ICONS[type]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>
      <Icon className="h-3 w-3 shrink-0" />
      {meta.label}
    </span>
  )
}

export function StageBadge({ stage }: { stage: ClientStage }) {
  const meta = CLIENT_STAGE_META[stage]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  )
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const meta = PROJECT_STATUS_META[status]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  const meta = PRIORITY_META[priority]
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  )
}

export function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  const meta = QUOTE_STATUS_META[status]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  )
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const meta = PAYMENT_STATUS_META[status]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  )
}

export function RoleBadge({ role }: { role: MemberRole }) {
  const meta = ROLE_META[role]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  )
}
