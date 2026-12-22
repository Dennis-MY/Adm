# ImpulsaAdm — Sistema de Administración para Agencia Digital

Sistema web en **React + TypeScript + Tailwind CSS + Supabase (PostgreSQL gratis en la nube)** diseñado para agencias de marketing y desarrollo digital (video/reels, páginas web, apps móviles, sistemas ERP, pauta publicitaria y consultoría).

## Módulos incluidos
- **Dashboard Ejecutivo:** KPIs en **PEN (S/)**, flujo de caja mensual (ingresos vs gastos), portafolio por servicio, próximos entregables y cobros pendientes.
- **CRM y Clientes:** Vista de tabla y tablero Pipeline drag-and-drop (`Lead → Contactado → Propuesta → Negociación → Activo`), RUC/DNI, rubro y responsable.
- **Proyectos y Tablero Kanban:** Control de presupuesto, progreso, prioridad, link de demo/entregable y tablero Kanban de tareas con arrastrar y soltar.
- **Cotizaciones, Cobros y Gastos:** Presupuestos con ítems dinámicos, cálculo automático de **IGV (18%)**, vista imprimible/PDF, conversión a cobro en 1 clic, métodos de pago peruanos (**Yape/Plin**, Transferencia, Tarjeta) y gastos operativos.
- **Equipo y Roles:** Roles (`admin`, `manager`, `member`, `viewer`), tarifa por hora y barra de carga de trabajo estimada vs capacidad mensual.
- **Configuración & Nube:** Datos de la agencia, RUC, moneda (`PEN`, `USD`, `MXN`, `EUR`), IGV %, modo **Supabase Cloud** y **Modo Demo Local**.

## Stack 100 % gratuito y en la nube
- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS v4 + Recharts + Lucide Icons
- **Backend / BD / Auth:** Supabase Cloud (PostgreSQL 17, Auth y RLS en 10 tablas)
- **Hosting recomendado:** Vercel o Cloudflare Pages (plan gratuito)

## Ejecutar en local
```bash
npm install
npm run dev
```

Abre la URL local que muestre Vite (normalmente `http://localhost:5173`).

## Variables de entorno (`.env.local` y Vercel)
Ya se creó `.env.local` apuntando a tu proyecto Supabase **`agencia-adm`**. Cuando publiques en Vercel, agrega estas dos variables en *Project Settings → Environment Variables*:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

## Primer uso en la nube
1. Inicia sesión o haz clic en **Registrarse** con tu correo.
2. El trigger automático de PostgreSQL crea tu agencia y te asigna como **Administrador**.
3. Si deseas probar rápidamente, pulsa **"Cargar datos de ejemplo"** desde el Dashboard o Configuración.
