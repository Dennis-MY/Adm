import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  FolderKanban,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { PaymentStatusBadge, ProjectStatusBadge, ServiceBadge } from '../components/Badges'
import { useApp } from '../context/AppContext'
import {
  SERVICE_META,
  formatDate,
  formatMoney,
  formatMoneyCompact,
  isOverdue,
} from '../lib/format'
import type { ServiceType } from '../types/database'

export function DashboardPage() {
  const { data, mode, seedCloudDemoData, isSyncing } = useApp()
  const currency = data.workspace.currency

  const kpis = useMemo(() => {
    const collected = data.payments
      .filter((p) => p.status === 'pagado')
      .reduce((acc, p) => acc + Number(p.amount), 0)
    const pendingReceivables = data.payments
      .filter((p) => p.status === 'pendiente' || p.status === 'vencido')
      .reduce((acc, p) => acc + Number(p.amount), 0)
    const totalExpenses = data.expenses.reduce((acc, e) => acc + Number(e.amount), 0)
    const netProfit = collected - totalExpenses
    const activeProjects = data.projects.filter(
      (p) => p.status === 'en_progreso' || p.status === 'revision' || p.status === 'planificacion'
    ).length
    const pipelineValue = data.clients
      .filter((c) => ['lead', 'contactado', 'propuesta', 'negociacion'].includes(c.stage))
      .reduce((acc, c) => acc + Number(c.estimated_value), 0)

    return { collected, pendingReceivables, totalExpenses, netProfit, activeProjects, pipelineValue }
  }, [data.clients, data.expenses, data.payments, data.projects])

  // Monthly cashflow chart (last 6 months)
  const cashflowData = useMemo(() => {
    const months: { key: string; label: string; ingresos: number; gastos: number }[] = []
    const now = new Date()
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = new Intl.DateTimeFormat('es-PE', { month: 'short' }).format(d)
      months.push({ key, label: label.replace('.', '').toUpperCase(), ingresos: 0, gastos: 0 })
    }
    const map = new Map(months.map((m) => [m.key, m]))
    for (const p of data.payments) {
      if (p.status !== 'pagado') continue
      const key = (p.paid_at ?? p.due_date ?? p.created_at).slice(0, 7)
      const bucket = map.get(key)
      if (bucket) bucket.ingresos += Number(p.amount)
    }
    for (const e of data.expenses) {
      const key = e.expense_date.slice(0, 7)
      const bucket = map.get(key)
      if (bucket) bucket.gastos += Number(e.amount)
    }
    return months
  }, [data.expenses, data.payments])

  // Budget by Service Type chart
  const serviceDistribution = useMemo(() => {
    const totals = new Map<ServiceType, number>()
    for (const p of data.projects) {
      totals.set(p.service_type, (totals.get(p.service_type) ?? 0) + Number(p.budget))
    }
    return Array.from(totals.entries())
      .map(([type, value]) => ({
        name: SERVICE_META[type].label,
        value,
        color: SERVICE_META[type].chartColor,
      }))
      .sort((a, b) => b.value - a.value)
  }, [data.projects])

  const upcomingProjects = useMemo(
    () =>
      data.projects
        .filter((p) => p.status !== 'completado')
        .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
        .slice(0, 5),
    [data.projects]
  )

  const pendingPayments = useMemo(
    () =>
      data.payments
        .filter((p) => p.status === 'pendiente' || p.status === 'vencido')
        .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
        .slice(0, 5),
    [data.payments]
  )

  const clientMap = useMemo(() => new Map(data.clients.map((c) => [c.id, c.company_name])), [data.clients])

  const isEmptyCloud =
    mode === 'cloud' &&
    data.clients.length === 0 &&
    data.projects.length === 0 &&
    data.payments.length === 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Resumen Ejecutivo
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Control financiero, proyectos activos y pipeline comercial de tu agencia.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/clientes"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Users className="h-3.5 w-3.5" />
            Nuevo Cliente
          </Link>
          <Link
            to="/proyectos"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <FolderKanban className="h-3.5 w-3.5" />
            Ver Kanban
          </Link>
        </div>
      </div>

      {/* Empty cloud workspace CTA */}
      {isEmptyCloud && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Tu espacio en Supabase Cloud está listo
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Aún no tienes registros. Puedes comenzar agregando tus clientes o cargar datos de ejemplo realistas en 1 clic.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={seedCloudDemoData}
            disabled={isSyncing}
            className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSyncing ? 'Cargando...' : 'Cargar datos de ejemplo'}
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Ingresos cobrados</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="tabular-nums mt-3 text-2xl font-bold text-slate-900">
            {formatMoney(kpis.collected, currency)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Por cobrar: <span className="tabular-nums font-semibold text-amber-700">{formatMoney(kpis.pendingReceivables, currency)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Gastos operativos</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <div className="tabular-nums mt-3 text-2xl font-bold text-slate-900">
            {formatMoney(kpis.totalExpenses, currency)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {data.expenses.length} movimientos registrados
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Utilidad neta</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className={`tabular-nums mt-3 text-2xl font-bold ${kpis.netProfit >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
            {formatMoney(kpis.netProfit, currency)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Margen:{' '}
            <span className="tabular-nums font-semibold text-slate-700">
              {kpis.collected > 0 ? `${Math.round((kpis.netProfit / kpis.collected) * 100)}%` : '0%'}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Proyectos & Pipeline</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
              <FolderKanban className="h-4 w-4" />
            </div>
          </div>
          <div className="tabular-nums mt-3 text-2xl font-bold text-slate-900">
            {kpis.activeProjects} <span className="text-sm font-medium text-slate-400">activos</span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Pipeline: <span className="tabular-nums font-semibold text-indigo-600">{formatMoney(kpis.pipelineValue, currency)}</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Flujo de Caja Mensual</h2>
              <p className="text-xs text-slate-500">Ingresos cobrados vs gastos operativos (últimos 6 meses)</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashflowData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatMoneyCompact(Number(v), currency)}
                />
                <Tooltip
                  formatter={(value) => formatMoney(Number(value), currency)}
                  contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="ingresos" name="Ingresos" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="gastos" name="Gastos" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Portafolio por Servicio</h2>
            <p className="text-xs text-slate-500">Presupuesto total asignado</p>
          </div>
          {serviceDistribution.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Sin proyectos registrados aún
            </div>
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={serviceDistribution}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {serviceDistribution.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value), currency)}
                      contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1.5">
                {serviceDistribution.map((s) => (
                  <div key={s.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <span>{s.name}</span>
                    </div>
                    <span className="tabular-nums font-semibold text-slate-900">
                      {formatMoney(s.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming Projects */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Proyectos en Curso</h2>
            <Link to="/proyectos" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Ver todos <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {upcomingProjects.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400">No hay proyectos activos.</p>
            ) : (
              upcomingProjects.map((p) => {
                const overdue = isOverdue(p.due_date, p.status === 'completado')
                return (
                  <div key={p.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900">{p.name}</span>
                        <ServiceBadge type={p.service_type} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{clientMap.get(p.client_id) ?? 'Cliente'}</span>
                        <span>·</span>
                        <span className={`inline-flex items-center gap-1 ${overdue ? 'font-semibold text-rose-600' : ''}`}>
                          {overdue ? <AlertTriangle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                          {formatDate(p.due_date)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-24">
                        <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-500">
                          <span>Avance</span>
                          <span className="tabular-nums">{p.progress}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${p.progress}%` }} />
                        </div>
                      </div>
                      <ProjectStatusBadge status={p.status} />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Pending Payments */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-900">Próximos Cobros Pendientes</h2>
            <Link to="/finanzas" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Gestionar <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingPayments.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400">No hay cobros pendientes.</p>
            ) : (
              pendingPayments.map((pay) => {
                const overdue = isOverdue(pay.due_date, pay.status === 'pagado')
                return (
                  <div key={pay.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900">{pay.concept}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{pay.client_id ? clientMap.get(pay.client_id) ?? 'Cliente' : 'General'}</span>
                        <span>·</span>
                        <span className={overdue ? 'font-semibold text-rose-600' : ''}>
                          Vence: {formatDate(pay.due_date)}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="tabular-nums text-sm font-bold text-slate-900">
                        {formatMoney(pay.amount, currency)}
                      </span>
                      <PaymentStatusBadge status={overdue ? 'vencido' : pay.status} />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
