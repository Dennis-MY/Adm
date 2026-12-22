import type { AppDataState } from '../types/database'
import {
  CLIENT_STAGE_META,
  PROJECT_STATUS_META,
  SERVICE_META,
  TASK_STATUS_META,
  formatDate,
  formatMoney,
  isOverdue,
} from './format'

export const REFUSAL_MESSAGE =
  'Solo puedo ayudarte con dudas sobre ImpulsaAdm (sus módulos, cómo usarlos y los datos de tu agencia en esta plataforma). ¿En qué te ayudo dentro del sistema?'

export const QUICK_PROMPTS = [
  '¿Qué módulos tiene ImpulsaAdm?',
  'Resume mis finanzas actuales',
  '¿Qué proyectos o cobros están vencidos?',
  '¿Cómo creo una cotización con IGV?',
]

export function buildWorkspaceContext(data: AppDataState, mode: 'demo' | 'cloud'): string {
  const currency = data.workspace.currency

  const collected = data.payments
    .filter((p) => p.status === 'pagado')
    .reduce((a, p) => a + Number(p.amount), 0)
  const pendingPayments = data.payments.filter((p) => p.status === 'pendiente' || p.status === 'vencido')
  const pendingTotal = pendingPayments.reduce((a, p) => a + Number(p.amount), 0)
  const overduePayments = pendingPayments.filter((p) => isOverdue(p.due_date, false))
  const totalExpenses = data.expenses.reduce((a, e) => a + Number(e.amount), 0)
  const netProfit = collected - totalExpenses

  const pipelineClients = data.clients.filter((c) =>
    ['lead', 'contactado', 'propuesta', 'negociacion'].includes(c.stage)
  )
  const pipelineValue = pipelineClients.reduce((a, c) => a + Number(c.estimated_value), 0)

  const clientsByStage = Object.entries(CLIENT_STAGE_META)
    .map(([k, v]) => `${v.label}: ${data.clients.filter((c) => c.stage === k).length}`)
    .join(', ')

  const projectsList = data.projects
    .slice(0, 12)
    .map((p) => {
      const overdue = isOverdue(p.due_date, p.status === 'completado') ? ' [VENCIDO]' : ''
      return `• ${p.name} (${SERVICE_META[p.service_type].label}, ${PROJECT_STATUS_META[p.status].label}, ${p.progress}%, ${formatMoney(p.budget, currency)}, entrega: ${formatDate(p.due_date)})${overdue}`
    })
    .join('\n')

  const pendingTasks = data.tasks.filter((t) => t.status !== 'hecho')
  const tasksSummary = Object.entries(TASK_STATUS_META)
    .map(([k, v]) => `${v.label}: ${data.tasks.filter((t) => t.status === k).length}`)
    .join(', ')

  const overduePayList = overduePayments
    .map((p) => `• ${p.concept}: ${formatMoney(p.amount, currency)} (venció ${formatDate(p.due_date)})`)
    .join('\n')

  const teamSummary = data.members
    .slice(0, 12)
    .map((m) => {
      const hrs = pendingTasks
        .filter((t) => t.assignee_member_id === m.id)
        .reduce((a, t) => a + Number(t.estimated_hours), 0)
      return `• ${m.full_name} (${m.role}, ${m.specialty}, carga: ${hrs}h/${m.monthly_capacity_hours}h)`
    })
    .join('\n')

  return `Agencia: ${data.workspace.name}
Modo actual: ${mode === 'cloud' ? 'Supabase Cloud' : 'Modo Demo Local'}
Moneda: ${currency} | IGV por defecto: ${data.workspace.tax_rate}% | RUC: ${data.workspace.ruc || 'No definido'}

RESUMEN FINANCIERO:
- Ingresos cobrados: ${formatMoney(collected, currency)}
- Por cobrar: ${formatMoney(pendingTotal, currency)} (${pendingPayments.length} cobros, ${overduePayments.length} vencidos)
- Gastos operativos: ${formatMoney(totalExpenses, currency)}
- Utilidad neta: ${formatMoney(netProfit, currency)}
- Cotizaciones: ${data.quotes.length} (Aprobadas: ${data.quotes.filter((q) => q.status === 'aprobada').length}, Enviadas: ${data.quotes.filter((q) => q.status === 'enviada').length}, Borradores: ${data.quotes.filter((q) => q.status === 'borrador').length})

CRM / CLIENTES (${data.clients.length} total, pipeline estimado: ${formatMoney(pipelineValue, currency)}):
- Por etapa: ${clientsByStage}

PROYECTOS (${data.projects.length} total):
${projectsList || '• Sin proyectos registrados.'}

TAREAS KANBAN (${data.tasks.length} total, ${pendingTasks.length} pendientes):
- ${tasksSummary}

COBROS VENCIDOS:
${overduePayList || '• Ninguno.'}

EQUIPO (${data.members.length} personas):
${teamSummary || '• Sin miembros registrados.'}`
}

const APP_KEYWORDS = [
  'impulsa', 'sistema', 'pagina', 'página', 'app', 'plataforma', 'modulo', 'módulo',
  'dashboard', 'resumen', 'kpi', 'indicador', 'inicio', 'grafic', 'gráfic',
  'cliente', 'lead', 'crm', 'pipeline', 'embudo', 'empresa', 'contacto', 'ruc', 'dni',
  'proyecto', 'kanban', 'tarea', 'columna', 'entregable', 'video', 'reel', 'web', 'movil', 'móvil', 'erp', 'marketing', 'ads', 'diseno', 'diseño', 'consultor',
  'cotizacion', 'cotización', 'presupuesto', 'igv', 'impuesto', 'pdf', 'imprimir', 'factura',
  'cobro', 'pago', 'yape', 'plin', 'transferencia', 'tarjeta', 'pendiente', 'vencid', 'gasto', 'egreso', 'ingreso', 'finanza', 'utilidad', 'balance', 'dinero', 'soles', 'moneda', 'pen', 'usd',
  'equipo', 'miembro', 'rol', 'admin', 'manager', 'especialista', 'carga', 'hora', 'tarifa',
  'configuracion', 'configuración', 'ajuste', 'supabase', 'cloud', 'nube', 'demo', 'local', 'sesion', 'sesión', 'cuenta', 'registro', 'login', 'vercel', 'dato', 'ejemplo', 'hola', 'buenas', 'ayuda', 'que puedes', 'qué puedes', 'gracias',
  'estado', 'cuanto', 'cuánto', 'cuantos', 'cuántos', 'quien', 'quién', 'como', 'cómo', 'donde', 'dónde', 'resumen', 'lista', 'tengo', 'hay', 'venc', 'progres', 'avance',
]

export function getLocalAssistantReply(question: string, data: AppDataState): string {
  const q = question.toLowerCase().trim()
  const currency = data.workspace.currency

  const isRelated = APP_KEYWORDS.some((kw) => q.includes(kw))
  if (!isRelated) return REFUSAL_MESSAGE

  if (/^(hola|buenas|hey|buen dia|buen día|buenas tardes|buenas noches)/.test(q) || q.includes('que puedes') || q.includes('qué puedes')) {
    return `¡Hola! Soy el asistente de **${data.workspace.name}** (ImpulsaAdm). Puedo explicarte cómo usar cualquier módulo (**Dashboard**, **CRM**, **Proyectos/Kanban**, **Cotizaciones y Pagos**, **Equipo** y **Configuración**) o resumir tus métricas actuales.`
  }

  if (q.includes('gracias')) {
    return '¡De nada! Cuando necesites ayuda con ImpulsaAdm o tus datos de la agencia, aquí estoy.'
  }

  if (q.includes('modulo') || q.includes('módulo') || q.includes('que tiene') || q.includes('qué tiene') || q.includes('funciones') || q.includes('ayuda')) {
    return `ImpulsaAdm incluye 6 módulos principales:\n• **Dashboard (/)**: KPIs en ${currency}, flujo de caja de 6 meses y portafolio por servicio.\n• **CRM y Clientes (/clientes)**: lista y pipeline drag-and-drop con RUC/DNI.\n• **Proyectos y Kanban (/proyectos)**: seguimiento de Video, Web, App Móvil, ERP y tablero de tareas arrastrables.\n• **Cotizaciones y Pagos (/finanzas)**: presupuestos con IGV (${data.workspace.tax_rate}%), PDF imprimible, cobros (Yape/Plin/banco) y gastos.\n• **Equipo y Roles (/equipo)**: permisos y carga horaria.\n• **Configuración (/configuracion)**: datos de tu agencia, moneda y estado de Supabase Cloud.`
  }

  if (q.includes('cotizacion') || q.includes('cotización') || q.includes('igv') || q.includes('pdf') || q.includes('presupuesto')) {
    return `Para crear una cotización con IGV (${data.workspace.tax_rate}%):\n1. Ve a **Cotizaciones y Pagos (/finanzas)** → pestaña **Cotizaciones**.\n2. Pulsa **Nueva Cotización**, elige el cliente y agrega los ítems por servicio.\n3. El sistema calcula Subtotal, IGV y Total automáticamente.\n4. Usa el ícono del ojo para **Imprimir / Guardar PDF** o la flecha verde para **Aprobar y generar cobro** en 1 clic.\nActualmente tienes **${data.quotes.length}** cotizaciones registradas.`
  }

  if (q.includes('finanza') || q.includes('utilidad') || q.includes('balance') || q.includes('ingreso') || q.includes('gasto') || q.includes('cobrad') || q.includes('resumen')) {
    const collected = data.payments.filter((p) => p.status === 'pagado').reduce((a, p) => a + Number(p.amount), 0)
    const pending = data.payments.filter((p) => p.status === 'pendiente' || p.status === 'vencido').reduce((a, p) => a + Number(p.amount), 0)
    const expenses = data.expenses.reduce((a, e) => a + Number(e.amount), 0)
    const net = collected - expenses
    return `Resumen financiero actual de **${data.workspace.name}** (en **Dashboard (/)** y **(/finanzas)**):\n• Ingresos cobrados: **${formatMoney(collected, currency)}**\n• Por cobrar: **${formatMoney(pending, currency)}**\n• Gastos operativos: **${formatMoney(expenses, currency)}**\n• Utilidad neta: **${formatMoney(net, currency)}**`
  }

  if (q.includes('vencid') || q.includes('atrasad') || q.includes('pendiente')) {
    const overdueProj = data.projects.filter((p) => isOverdue(p.due_date, p.status === 'completado'))
    const overduePay = data.payments.filter((p) => p.status !== 'pagado' && p.status !== 'anulado' && isOverdue(p.due_date, false))
    const openTasks = data.tasks.filter((t) => t.status !== 'hecho').length
    const lines = [
      `Estado de pendientes en tu agencia:`,
      `• Proyectos vencidos: **${overdueProj.length}**${overdueProj.length ? ` (${overdueProj.map((p) => p.name).join(', ')})` : ''}`,
      `• Cobros vencidos: **${overduePay.length}**${overduePay.length ? ` (${overduePay.map((p) => `${p.concept}: ${formatMoney(p.amount, currency)}`).join(', ')})` : ''}`,
      `• Tareas abiertas en Kanban: **${openTasks}** (ver en **/proyectos**).`,
    ]
    return lines.join('\n')
  }

  if (q.includes('cliente') || q.includes('crm') || q.includes('lead') || q.includes('pipeline')) {
    const pipeline = data.clients.filter((c) => ['lead', 'contactado', 'propuesta', 'negociacion'].includes(c.stage))
    const value = pipeline.reduce((a, c) => a + Number(c.estimated_value), 0)
    return `En **CRM y Clientes (/clientes)** tienes **${data.clients.length}** empresas registradas y **${pipeline.length}** oportunidades en pipeline por **${formatMoney(value, currency)}**.\nPuedes alternar entre vista **Lista** y vista **Pipeline** para arrastrar leads entre etapas.`
  }

  if (q.includes('proyecto') || q.includes('kanban') || q.includes('tarea')) {
    const active = data.projects.filter((p) => p.status !== 'completado').length
    const openTasks = data.tasks.filter((t) => t.status !== 'hecho').length
    return `En **Proyectos y Kanban (/proyectos)** tienes **${data.projects.length}** proyectos (**${active}** activos) y **${openTasks}** tareas pendientes en el tablero Kanban.\nPuedes arrastrar las tarjetas entre columnas (*Backlog → Por hacer → En progreso → Revisión cliente → Finalizado*).`
  }

  if (q.includes('equipo') || q.includes('rol') || q.includes('carga') || q.includes('miembro')) {
    return `En **Equipo y Roles (/equipo)** tienes **${data.members.length}** miembros registrados. Los roles son: **Administrador**, **Project Manager**, **Especialista** y **Solo lectura**. Cada tarjeta muestra su carga horaria asignada vs su capacidad mensual.`
  }

  if (q.includes('supabase') || q.includes('demo') || q.includes('nube') || q.includes('cloud') || q.includes('config')) {
    return `En **Configuración (/configuracion)** puedes editar el nombre, RUC, moneda (${currency}) e IGV (${data.workspace.tax_rate}%). En **Modo Demo Local** los datos se guardan en tu navegador; al iniciar sesión en **Supabase Cloud**, todo se guarda en PostgreSQL y este chat usa **Gemini** desde una Edge Function segura.`
  }

  if (q.includes('yape') || q.includes('plin') || q.includes('cobro') || q.includes('pago')) {
    return `Para registrar un cobro ve a **Cotizaciones y Pagos (/finanzas)** → pestaña **Cobros / Pagos** → **Registrar Cobro**. Puedes elegir **Yape / Plin**, **Transferencia bancaria**, **Tarjeta**, **Efectivo** u **Otro**, y usar **Marcar pagado** cuando se confirme.`
  }

  return REFUSAL_MESSAGE
}
