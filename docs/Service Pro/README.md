# ServicePro Max

Plataforma SaaS multi-tenant de gestión de turnos y servicios profesionales.  
Extraída y modernizada desde AlasExpressPro (Blazor Server → React + Supabase).

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite 5 + Tailwind CSS 3.4 |
| UI | shadcn/ui (Radix) + Lucide icons + Framer Motion |
| Backend | Express + TypeScript |
| Base de datos | Supabase (PostgreSQL + Auth + RLS) |
| Deploy | Railway (Nixpacks / Docker) |

## Estructura

```
ServicePro Max/
├── src/                    # Frontend React
│   ├── components/         # Componentes (Login, AdminPanel, ProfessionalPanel, ClientBooking)
│   ├── components/admin/   # Sub-paneles admin (Services, Professionals, Appointments, etc.)
│   ├── components/ui/      # shadcn/ui primitivos
│   ├── contexts/           # SupabaseAuthContext, SettingsContext
│   └── lib/                # supabaseClient, translations, utils
├── chat-platform/          # Backend Express
│   └── src/server/
│       ├── routes/         # 8 grupos de rutas REST
│       ├── middleware/     # Auth middleware
│       └── index.ts        # Entry point
├── database/
│   └── migration.sql       # Schema completo PostgreSQL
└── public/                 # PWA assets
```

## Setup rápido

### 1. Crear proyecto Supabase

1. Ir a [supabase.com](https://supabase.com) → New Project
2. Copiar **URL**, **anon key** y **service_role key** desde Settings → API
3. En el SQL Editor, ejecutar el contenido de `database/migration.sql`

### 2. Frontend

```bash
cd ServicePro Max
cp .env.example .env
# Editar .env con tus credenciales Supabase
npm install
npm run dev
```

Abre `http://localhost:5173`

### 3. Backend

```bash
cd ServicePro Max/chat-platform
cp .env.example .env
# Editar .env con credenciales Supabase + service_role key
npm install
npm run dev
```

Corre en `http://localhost:3001`

### 4. Crear primer negocio

1. Abrir la app → pestaña "Registrarse"
2. Completar nombre del negocio + email + contraseña
3. Se crea el negocio + usuario owner automáticamente
4. Accedés directamente al AdminPanel

## Roles

| Rol | Acceso |
|-----|--------|
| **owner** | Panel admin completo: servicios, profesionales, turnos, pedidos, caja, horarios, QR, configuración |
| **professional** | Agenda personal: ver turnos asignados, cambiar estado |
| **client** | Reservar turnos: elegir servicio → profesional → fecha → horario → confirmar |

## Deploy en Railway

### Frontend (Nixpacks)

1. Railway → New Project → Deploy from GitHub repo
2. Root directory: `ServicePro Max/`
3. Variables de entorno: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`

### Backend (Docker)

1. Railway → New Service → Deploy from GitHub repo
2. Root directory: `ServicePro Max/chat-platform/`
3. Variables de entorno: ver `chat-platform/.env.example`

## Internacionalización

3 idiomas: Español (es), English (en), Português (pt)

Las traducciones están en `src/lib/translations.js`. El idioma se persiste en `localStorage` y se puede cambiar desde Login o AdminPanel → Settings.

## Licencia

Privado - Todos los derechos reservados.
