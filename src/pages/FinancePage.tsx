import {
  ArrowRightCircle,
  CheckCircle2,
  Eye,
  FileText,
  Plus,
  Printer,
  Receipt,
  Trash2,
  TrendingDown,
  Wallet,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { PaymentStatusBadge, QuoteStatusBadge, ServiceBadge } from '../components/Badges'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'
import { useApp } from '../context/AppContext'
import {
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  SERVICE_META,
  formatDate,
  formatMoney,
  isOverdue,
} from '../lib/format'
import type {
  ExpenseCategory,
  PaymentMethod,
  PaymentStatus,
  Quote,
  QuoteStatus,
  ServiceType,
} from '../types/database'

interface DraftQuoteItem {
  description: string
  service_type: ServiceType
  quantity: string
  unit_price: string
}

export function FinancePage() {
  const {
    data,
    addQuote,
    updateQuoteStatus,
    deleteQuote,
    convertQuoteToPayment,
    addPayment,
    updatePayment,
    deletePayment,
    addExpense,
    deleteExpense,
  } = useApp()

  const currency = data.workspace.currency
  const defaultTax = data.workspace.tax_rate

  const [tab, setTab] = useState<'cotizaciones' | 'cobros' | 'gastos'>('cotizaciones')

  // Quote modals
  const [quoteModalOpen, setQuoteModalOpen] = useState(false)
  const [previewQuote, setPreviewQuote] = useState<Quote | null>(null)
  const [quoteForm, setQuoteForm] = useState({
    quote_number: '',
    title: '',
    client_id: '',
    project_id: '',
    status: 'borrador' as QuoteStatus,
    tax_rate: String(defaultTax),
    valid_until: '',
    notes: 'Forma de pago: 50% adelanto y 50% contra entrega final.',
  })
  const [draftItems, setDraftItems] = useState<DraftQuoteItem[]>([
    { description: '', service_type: 'web', quantity: '1', unit_price: '0' },
  ])

  // Payment modal
  const [payModalOpen, setPayModalOpen] = useState(false)
  const [payForm, setPayForm] = useState({
    concept: '',
    client_id: '',
    project_id: '',
    amount: '0',
    status: 'pendiente' as PaymentStatus,
    method: 'transferencia' as PaymentMethod,
    due_date: new Date().toISOString().slice(0, 10),
    reference: '',
  })

  // Expense modal
  const [expModalOpen, setExpModalOpen] = useState(false)
  const [expForm, setExpForm] = useState({
    concept: '',
    category: 'software' as ExpenseCategory,
    project_id: '',
    amount: '0',
    expense_date: new Date().toISOString().slice(0, 10),
    vendor: '',
    notes: '',
  })

  const clientMap = useMemo(() => new Map(data.clients.map((c) => [c.id, c])), [data.clients])
  const projectMap = useMemo(() => new Map(data.projects.map((p) => [p.id, p.name])), [data.projects])

  const totals = useMemo(() => {
    const collected = data.payments.filter((p) => p.status === 'pagado').reduce((a, p) => a + Number(p.amount), 0)
    const pending = data.payments.filter((p) => p.status === 'pendiente' || p.status === 'vencido').reduce((a, p) => a + Number(p.amount), 0)
    const expenses = data.expenses.reduce((a, e) => a + Number(e.amount), 0)
    return { collected, pending, expenses, balance: collected - expenses }
  }, [data.expenses, data.payments])

  const draftSubtotal = draftItems.reduce(
    (acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0),
    0
  )
  const draftTax = draftSubtotal * ((Number(quoteForm.tax_rate) || 0) / 100)
  const draftTotal = draftSubtotal + draftTax

  const openNewQuote = () => {
    const nextNum = `COT-${new Date().getFullYear()}-${String(data.quotes.length + 1).padStart(3, '0')}`
    setQuoteForm({
      quote_number: nextNum,
      title: '',
      client_id: data.clients[0]?.id ?? '',
      project_id: '',
      status: 'borrador',
      tax_rate: String(defaultTax),
      valid_until: '',
      notes: 'Forma de pago: 50% adelanto y 50% contra entrega final.',
    })
    setDraftItems([{ description: '', service_type: 'video', quantity: '1', unit_price: '0' }])
    setQuoteModalOpen(true)
  }

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!quoteForm.client_id) return
    const validItems = draftItems
      .filter((it) => it.description.trim())
      .map((it) => ({
        description: it.description.trim(),
        service_type: it.service_type,
        quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_price) || 0,
      }))
    if (validItems.length === 0) return

    await addQuote(
      {
        quote_number: quoteForm.quote_number.trim(),
        title: quoteForm.title.trim(),
        client_id: quoteForm.client_id,
        project_id: quoteForm.project_id || null,
        status: quoteForm.status,
        currency,
        tax_rate: Number(quoteForm.tax_rate) || 0,
        valid_until: quoteForm.valid_until || null,
        notes: quoteForm.notes.trim() || null,
      },
      validItems
    )
    setQuoteModalOpen(false)
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await addPayment({
      concept: payForm.concept.trim(),
      client_id: payForm.client_id || null,
      project_id: payForm.project_id || null,
      quote_id: null,
      amount: Number(payForm.amount) || 0,
      status: payForm.status,
      method: payForm.method,
      due_date: payForm.due_date || null,
      paid_at: payForm.status === 'pagado' ? new Date().toISOString() : null,
      reference: payForm.reference.trim() || null,
    })
    setPayModalOpen(false)
  }

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await addExpense({
      concept: expForm.concept.trim(),
      category: expForm.category,
      project_id: expForm.project_id || null,
      amount: Number(expForm.amount) || 0,
      expense_date: expForm.expense_date,
      vendor: expForm.vendor.trim() || null,
      notes: expForm.notes.trim() || null,
    })
    setExpModalOpen(false)
  }

  const previewItems = previewQuote
    ? data.quoteItems.filter((qi) => qi.quote_id === previewQuote.id)
    : []
  const previewClient = previewQuote ? clientMap.get(previewQuote.client_id) : null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cotizaciones, Cobros y Gastos
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Presupuestos con IGV ({defaultTax}%), pagos por transferencia o Yape/Plin y control de egresos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tab === 'cotizaciones' && (
            <button
              type="button"
              onClick={openNewQuote}
              disabled={data.clients.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Nueva Cotización
            </button>
          )}
          {tab === 'cobros' && (
            <button
              type="button"
              onClick={() => {
                setPayForm({
                  concept: '',
                  client_id: data.clients[0]?.id ?? '',
                  project_id: '',
                  amount: '0',
                  status: 'pendiente',
                  method: 'transferencia',
                  due_date: new Date().toISOString().slice(0, 10),
                  reference: '',
                })
                setPayModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" /> Registrar Cobro
            </button>
          )}
          {tab === 'gastos' && (
            <button
              type="button"
              onClick={() => {
                setExpForm({
                  concept: '',
                  category: 'software',
                  project_id: '',
                  amount: '0',
                  expense_date: new Date().toISOString().slice(0, 10),
                  vendor: '',
                  notes: '',
                })
                setExpModalOpen(true)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Plus className="h-4 w-4" /> Registrar Gasto
            </button>
          )}
        </div>
      </div>

      {/* Mini Summary Cards */}
      <div className="no-print grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Wallet className="h-4 w-4 text-emerald-600" /> Cobrado Total
          </div>
          <div className="tabular-nums mt-2 text-xl font-bold text-slate-900">
            {formatMoney(totals.collected, currency)}
          </div>
          <div className="mt-1 text-xs text-amber-700">
            Pendiente: <strong className="tabular-nums">{formatMoney(totals.pending, currency)}</strong>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <TrendingDown className="h-4 w-4 text-rose-600" /> Gastos Totales
          </div>
          <div className="tabular-nums mt-2 text-xl font-bold text-slate-900">
            {formatMoney(totals.expenses, currency)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Receipt className="h-4 w-4 text-indigo-600" /> Balance Neto
          </div>
          <div className={`tabular-nums mt-2 text-xl font-bold ${totals.balance >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
            {formatMoney(totals.balance, currency)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { key: 'cotizaciones', label: `Cotizaciones (${data.quotes.length})` },
          { key: 'cobros', label: `Cobros / Pagos (${data.payments.length})` },
          { key: 'gastos', label: `Gastos Operativos (${data.expenses.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === t.key
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: COTIZACIONES */}
      {tab === 'cotizaciones' && (
        data.quotes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Sin cotizaciones creadas"
            description="Arma presupuestos detallados por servicio con cálculo automático de IGV y opción de imprimir/PDF."
            action={
              data.clients.length > 0 && (
                <button
                  type="button"
                  onClick={openNewQuote}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> Crear cotización
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Número</th>
                    <th className="px-5 py-3.5">Propuesta / Cliente</th>
                    <th className="px-5 py-3.5">Válida hasta</th>
                    <th className="px-5 py-3.5">Estado</th>
                    <th className="px-5 py-3.5">Total</th>
                    <th className="px-5 py-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.quotes.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                        {q.quote_number}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{q.title}</div>
                        <div className="text-xs text-slate-500">{clientMap.get(q.client_id)?.company_name ?? 'Cliente'}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{formatDate(q.valid_until)}</td>
                      <td className="px-5 py-3.5">
                        <QuoteStatusBadge status={q.status} />
                      </td>
                      <td className="tabular-nums px-5 py-3.5 font-bold text-slate-900">
                        {formatMoney(q.total, q.currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewQuote(q)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                            title="Ver / Imprimir PDF"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {q.status !== 'aprobada' && (
                            <button
                              type="button"
                              onClick={() => convertQuoteToPayment(q.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                              title="Aprobar y generar cobro"
                            >
                              <ArrowRightCircle className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`¿Eliminar cotización ${q.quote_number}?`)) deleteQuote(q.id)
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
        )
      )}

      {/* TAB: COBROS */}
      {tab === 'cobros' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Concepto / Cliente</th>
                  <th className="px-5 py-3.5">Método</th>
                  <th className="px-5 py-3.5">Vencimiento</th>
                  <th className="px-5 py-3.5">Estado</th>
                  <th className="px-5 py-3.5">Monto</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.payments.map((p) => {
                  const overdue = isOverdue(p.due_date, p.status === 'pagado')
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{p.concept}</div>
                        <div className="text-xs text-slate-500">
                          {p.client_id ? clientMap.get(p.client_id)?.company_name : 'General'}
                          {p.reference ? ` · Ref: ${p.reference}` : ''}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {PAYMENT_METHOD_LABELS[p.method]}
                      </td>
                      <td className={`px-5 py-3.5 text-xs ${overdue ? 'font-semibold text-rose-600' : 'text-slate-600'}`}>
                        {formatDate(p.due_date)}
                      </td>
                      <td className="px-5 py-3.5">
                        <PaymentStatusBadge status={overdue ? 'vencido' : p.status} />
                      </td>
                      <td className="tabular-nums px-5 py-3.5 font-bold text-slate-900">
                        {formatMoney(p.amount, currency)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {p.status !== 'pagado' && (
                            <button
                              type="button"
                              onClick={() => updatePayment(p.id, { status: 'pagado', paid_at: new Date().toISOString() })}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Marcar pagado
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deletePayment(p.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: GASTOS */}
      {tab === 'gastos' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Concepto</th>
                  <th className="px-5 py-3.5">Categoría</th>
                  <th className="px-5 py-3.5">Proveedor / Proyecto</th>
                  <th className="px-5 py-3.5">Fecha</th>
                  <th className="px-5 py-3.5">Monto</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{exp.concept}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {EXPENSE_CATEGORY_LABELS[exp.category]}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <div>{exp.vendor || '—'}</div>
                      {exp.project_id && (
                        <div className="text-indigo-600">{projectMap.get(exp.project_id)}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{formatDate(exp.expense_date)}</td>
                    <td className="tabular-nums px-5 py-3.5 font-bold text-rose-600">
                      - {formatMoney(exp.amount, currency)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExpense(exp.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE QUOTE MODAL */}
      <Modal
        open={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        title="Nueva Cotización"
        subtitle="Agrega conceptos por servicio y se calculará el IGV automáticamente."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleQuoteSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Número *</label>
              <input
                type="text"
                required
                value={quoteForm.quote_number}
                onChange={(e) => setQuoteForm({ ...quoteForm, quote_number: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Título de la propuesta *</label>
              <input
                type="text"
                required
                value={quoteForm.title}
                onChange={(e) => setQuoteForm({ ...quoteForm, title: e.target.value })}
                placeholder="Ej. Desarrollo Web + Pack 8 Reels"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Cliente *</label>
              <select
                required
                value={quoteForm.client_id}
                onChange={(e) => setQuoteForm({ ...quoteForm, client_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.company_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Válida hasta</label>
              <input
                type="date"
                value={quoteForm.valid_until}
                onChange={(e) => setQuoteForm({ ...quoteForm, valid_until: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">IGV (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={quoteForm.tax_rate}
                onChange={(e) => setQuoteForm({ ...quoteForm, tax_rate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase">Ítems / Servicios</span>
              <button
                type="button"
                onClick={() =>
                  setDraftItems([...draftItems, { description: '', service_type: 'marketing', quantity: '1', unit_price: '0' }])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-600 shadow-2xs hover:bg-indigo-50"
              >
                <Plus className="h-3.5 w-3.5" /> Agregar línea
              </button>
            </div>
            {draftItems.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Descripción del entregable..."
                  value={it.description}
                  onChange={(e) => {
                    const copy = [...draftItems]
                    copy[idx] = { ...copy[idx], description: e.target.value }
                    setDraftItems(copy)
                  }}
                  className="col-span-5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-indigo-500"
                />
                <select
                  value={it.service_type}
                  onChange={(e) => {
                    const copy = [...draftItems]
                    copy[idx] = { ...copy[idx], service_type: e.target.value as ServiceType }
                    setDraftItems(copy)
                  }}
                  className="col-span-3 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none"
                >
                  {Object.entries(SERVICE_META).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={it.quantity}
                  onChange={(e) => {
                    const copy = [...draftItems]
                    copy[idx] = { ...copy[idx], quantity: e.target.value }
                    setDraftItems(copy)
                  }}
                  className="col-span-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-center text-xs outline-none"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={it.unit_price}
                  onChange={(e) => {
                    const copy = [...draftItems]
                    copy[idx] = { ...copy[idx], unit_price: e.target.value }
                    setDraftItems(copy)
                  }}
                  className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-right text-xs outline-none"
                />
                <button
                  type="button"
                  disabled={draftItems.length === 1}
                  onClick={() => setDraftItems(draftItems.filter((_, i) => i !== idx))}
                  className="col-span-1 flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="ml-auto w-64 space-y-1 border-t border-slate-200 pt-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{formatMoney(draftSubtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>IGV ({quoteForm.tax_rate}%)</span>
                <span className="tabular-nums font-medium">{formatMoney(draftTax, currency)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900">
                <span>Total</span>
                <span className="tabular-nums text-indigo-700">{formatMoney(draftTotal, currency)}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Condiciones y notas</label>
            <textarea
              rows={2}
              value={quoteForm.notes}
              onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setQuoteModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Guardar cotización
            </button>
          </div>
        </form>
      </Modal>

      {/* QUOTE PREVIEW / PRINT MODAL */}
      <Modal
        open={Boolean(previewQuote)}
        onClose={() => setPreviewQuote(null)}
        title={`Cotización ${previewQuote?.quote_number ?? ''}`}
        maxWidthClass="max-w-2xl"
      >
        {previewQuote && (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row">
              <div>
                <div className="text-lg font-extrabold text-slate-900">{data.workspace.name}</div>
                {data.workspace.ruc && <div className="text-xs text-slate-500">RUC: {data.workspace.ruc}</div>}
                {data.workspace.email && <div className="text-xs text-slate-500">{data.workspace.email}</div>}
              </div>
              <div className="sm:text-right">
                <div className="font-mono text-sm font-bold text-indigo-700">{previewQuote.quote_number}</div>
                <div className="mt-1"><QuoteStatusBadge status={previewQuote.status} /></div>
                <div className="mt-1 text-xs text-slate-500">Válida hasta: {formatDate(previewQuote.valid_until)}</div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 text-xs">
              <div className="font-bold text-slate-700 uppercase">Cliente</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{previewClient?.company_name}</div>
              <div className="text-slate-600">{previewClient?.contact_name} {previewClient?.ruc_dni ? `· RUC ${previewClient.ruc_dni}` : ''}</div>
              <div className="mt-2 font-medium text-slate-800">{previewQuote.title}</div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="py-2">Concepto</th>
                  <th className="py-2 text-center">Cant.</th>
                  <th className="py-2 text-right">P. Unit.</th>
                  <th className="py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewItems.map((it) => (
                  <tr key={it.id}>
                    <td className="py-2.5">
                      <div className="font-medium text-slate-900">{it.description}</div>
                      <div className="mt-1"><ServiceBadge type={it.service_type} /></div>
                    </td>
                    <td className="tabular-nums py-2.5 text-center">{it.quantity}</td>
                    <td className="tabular-nums py-2.5 text-right">{formatMoney(it.unit_price, previewQuote.currency)}</td>
                    <td className="tabular-nums py-2.5 text-right font-semibold">{formatMoney(it.line_total, previewQuote.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="ml-auto w-64 space-y-1.5 border-t border-slate-200 pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="tabular-nums">{formatMoney(previewQuote.subtotal, previewQuote.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">IGV ({previewQuote.tax_rate}%)</span>
                <span className="tabular-nums">{formatMoney(previewQuote.tax_amount, previewQuote.currency)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total</span>
                <span className="tabular-nums text-indigo-700">{formatMoney(previewQuote.total, previewQuote.currency)}</span>
              </div>
            </div>

            {previewQuote.notes && (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{previewQuote.notes}</p>
            )}

            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              <select
                value={previewQuote.status}
                onChange={(e) => {
                  const status = e.target.value as QuoteStatus
                  updateQuoteStatus(previewQuote.id, status)
                  setPreviewQuote({ ...previewQuote, status })
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium outline-none"
              >
                <option value="borrador">Borrador</option>
                <option value="enviada">Enviada</option>
                <option value="aprobada">Aprobada</option>
                <option value="rechazada">Rechazada</option>
                <option value="vencida">Vencida</option>
              </select>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Printer className="h-4 w-4" /> Imprimir / Guardar PDF
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* PAYMENT MODAL */}
      <Modal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        title="Registrar Cobro"
        subtitle="Lleva el control de adelantos, saldos y mensualidades."
      >
        <form onSubmit={handlePaymentSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Concepto *</label>
            <input
              type="text"
              required
              value={payForm.concept}
              onChange={(e) => setPayForm({ ...payForm, concept: e.target.value })}
              placeholder="Ej. Adelanto 50% Desarrollo App"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Cliente</label>
              <select
                value={payForm.client_id}
                onChange={(e) => setPayForm({ ...payForm, client_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              >
                <option value="">General</option>
                {data.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.company_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Monto ({currency}) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Método de pago</label>
              <select
                value={payForm.method}
                onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentMethod })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Estado</label>
              <select
                value={payForm.status}
                onChange={(e) => setPayForm({ ...payForm, status: e.target.value as PaymentStatus })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              >
                <option value="pendiente">Pendiente</option>
                <option value="pagado">Pagado</option>
                <option value="vencido">Vencido</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Fecha vencimiento</label>
              <input
                type="date"
                value={payForm.due_date}
                onChange={(e) => setPayForm({ ...payForm, due_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">N.° operación / referencia</label>
              <input
                type="text"
                value={payForm.reference}
                onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
                placeholder="BCP-12345 / YAPE-998"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setPayModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Cancelar
            </button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              Guardar cobro
            </button>
          </div>
        </form>
      </Modal>

      {/* EXPENSE MODAL */}
      <Modal
        open={expModalOpen}
        onClose={() => setExpModalOpen(false)}
        title="Registrar Gasto Operativo"
        subtitle="Controla suscripciones SaaS, pauta, freelancers y equipos."
      >
        <form onSubmit={handleExpenseSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Concepto *</label>
            <input
              type="text"
              required
              value={expForm.concept}
              onChange={(e) => setExpForm({ ...expForm, concept: e.target.value })}
              placeholder="Ej. Licencias Adobe Creative Cloud"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Categoría</label>
              <select
                value={expForm.category}
                onChange={(e) => setExpForm({ ...expForm, category: e.target.value as ExpenseCategory })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              >
                {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Monto ({currency}) *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={expForm.amount}
                onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Fecha</label>
              <input
                type="date"
                value={expForm.expense_date}
                onChange={(e) => setExpForm({ ...expForm, expense_date: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Proveedor</label>
              <input
                type="text"
                value={expForm.vendor}
                onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setExpModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700">
              Cancelar
            </button>
            <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700">
              Guardar gasto
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
