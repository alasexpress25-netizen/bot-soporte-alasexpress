# ServicePro Max - Project Memory
# ============================
# This file serves as persistent memory for AI assistants working on this project.
# Update this file whenever significant changes are made.
# Last updated: 2026-02-11 (Session 3 - DB live, .env configured)

## Project Overview

ServicePro Max is a **multi-tenant SaaS** for professional appointment/booking management.
Extracted from AlasExpressPro (Blazor Server) and rebuilt with a modern React stack.

**Target users:** Medical offices, clinics, salons, spas, gyms, any service business.

**Owner/Developer:** ventasfedeallan@gmail.com

## Core Concept

This is NOT an admin-heavy app. The philosophy is:
- **Clients** scan a QR code at the office or click a WhatsApp link → book an appointment in seconds. Like a government booking site — simple, fast, no registration.
- **Professionals** scan a QR code at the office → see their personal agenda. No complex login.
- **Owners** are the only ones who log in with email/password → full admin panel.

## Architecture

```
ServicePro MaxWeb/
├── src/                      # React 18 + Vite 5 frontend
│   ├── main.jsx              # Entry: BrowserRouter > SettingsProvider > AuthProvider > App
│   ├── App.jsx               # Routes: /login, /admin/*, /pro/:accessCode?, /book/:slug
│   ├── components/
│   │   ├── Login.jsx          # Owner login + register + forgot + client code access
│   │   ├── AdminPanel.jsx     # Owner dashboard with 9 tabs (sidebar nav)
│   │   ├── ProfessionalPanel.jsx  # Professional agenda (QR code-based access)
│   │   ├── ClientBooking.jsx  # Public booking wizard (5 steps, no auth)
│   │   ├── admin/             # Admin*.jsx sub-panels (9 files)
│   │   └── ui/                # shadcn/ui primitives (button, dialog, input, label, tabs, toast)
│   ├── contexts/
│   │   ├── SupabaseAuthContext.jsx  # Auth: owner login + professional code access
│   │   └── SettingsContext.jsx      # i18n (es/en/pt) + formatting (date, time, currency)
│   └── lib/
│       ├── customSupabaseClient.js  # Supabase client (reads VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY)
│       ├── translations.js          # All UI text in 3 languages (es/en/pt)
│       └── utils.js                 # cn() helper for Tailwind class merging
├── backend/                  # Express + TypeScript API (optional, most CRUD is direct Supabase)
│   └── src/server/
│       ├── index.ts          # Express server entry (port 3001)
│       ├── supabaseClient.ts # Server-side Supabase client
│       ├── middleware/auth.ts
│       └── routes/           # 8 route files: appointments, availability, cash, notifications, orders, professionals, schedule, services
├── database/
│   └── migration.sql         # Complete PostgreSQL schema (562 lines) — ALREADY EXECUTED
├── public/                   # PWA: manifest.json, sw.js
├── .env                      # Supabase credentials (NEVER commit)
├── copilot-instructions.md   # AI assistant rules
├── MEMORY.md                 # This file
├── package.json              # React app dependencies
├── vite.config.js            # Vite config with @ alias → ./src
├── tailwind.config.js        # Tailwind config
└── postcss.config.js         # PostCSS config
```

## Routes

| Route | Component | Auth | Purpose |
|-------|-----------|------|---------|
| `/login` | Login | Public (redirects if logged in) | Owner login/register |
| `/admin/*` | AdminPanel | Owner only (Supabase auth) | Full management |
| `/pro/:accessCode?` | ProfessionalPanel | Public (code-based) | Professional agenda |
| `/book/:slug` | ClientBooking | Public (no auth) | Client booking wizard |
| `/` and `*` | Redirect → `/login` | — | Catch-all |

## Authentication Model

**3-tier access, NO shared login:**

1. **Owner** → Supabase Auth (email + password)
   - Creates business on registration (auto-generates slug from business name)
   - Full admin panel access
   - JWT-based session via `supabase.auth`
   - `signIn()`, `signOut()`, `registerBusiness()`, `resetPassword()`

2. **Professional** → Simple access code (QR-based)
   - Each professional has a unique `access_code` (e.g., `PRO-A1B2`)
   - Auto-generated on INSERT via DB trigger (`generate_professional_access_code()`)
   - Session stored in `localStorage` key `sp_pro_session`
   - Can view/manage their own appointments only
   - `accessAsProfessional(code)`, `signOutProfessional()`
   - NO Supabase Auth account needed

3. **Client** → Fully public
   - Scans QR or clicks WhatsApp link → `/book/{slug}`
   - Selects: service → professional → date → time → enters name/phone → done
   - NO login, NO registration, NO account

## Supabase Configuration (LIVE) — ServicePro MAX (Base independiente)

- **Project:** ServicePro Max (Production) — Base de datos propia
- **URL:** `https://wpkynesziucgaynqxebj.supabase.co`
- **Anon Key:** Se lee del archivo `.env` (NUNCA hardcodear en código)
- **Service Role Key:** Solo en backend `.env` (NUNCA exponer en frontend)

### Seguridad
- **RLS habilitado** en todas las tablas (ver `database/migration_rls_security.sql`)
- **Anon key** es pública por diseño de Supabase, pero con RLS no puede: eliminar datos, modificar negocios, acceder a AFIP/suscripciones
- **Service role key** SOLO en backend/servidor, NUNCA en frontend ni hardcodeada
- **`.env` en .gitignore** para evitar exponer credenciales en el repositorio

### .env file (frontend — .env)
```
VITE_SUPABASE_URL=https://wpkynesziucgaynqxebj.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key del proyecto>
```

### Backend .env (backend/.env)
```
SUPABASE_URL=https://wpkynesziucgaynqxebj.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<obtener de Supabase dashboard → Settings → API → service_role>
SUPABASE_ANON_KEY=<anon key del proyecto>
PORT=3001
```

### Bot .env (Bot-text-ServicePro/.env)
```
SUPABASE_URL=https://wpkynesziucgaynqxebj.supabase.co
SUPABASE_SERVICE_KEY=<obtener de Supabase dashboard → Settings → API → service_role>
PORT=3000
```

## Database Schema (Supabase PostgreSQL) — LIVE

**Status: ALL 12 TABLES CREATED AND LIVE** (migration.sql executed successfully)

### Tables
| Table | Description | Key Columns |
|-------|-------------|-------------|
| `businesses` | Tenant/business | owner_id (→ auth.users), name, slug (unique), timezone, country_code, currency, subscription_plan |
| `services` | Bookable services | business_id, code (unique per biz), name, price, duration_minutes, color, active |
| `professionals` | Staff | business_id, name, specialties (text[]), access_code (unique, auto-generated), active |
| `clients` | Client registry | business_id, first_name, last_name, phone, email |
| `business_hours` | Weekly schedule | business_id, day_of_week (0=Sun–6=Sat), start_time, end_time, is_holiday, specific_date |
| `appointments` | Booked time slots | business_id, service_id, professional_id, client_id, start_time, end_time, status (enum), client_name/phone/email (walk-in) |
| `service_orders` | Orders | business_id, client_id, order_number, status (enum), total |
| `service_order_items` | Order line items | order_id, service_id, quantity, unit_price, subtotal |
| `notifications` | In-app notifs | business_id, user_id, title, message, type (enum), read_by_user, read_by_admin |
| `cash_movements` | Income/expense | business_id, type (income/expense), payment_method (cash/card/transfer/other), amount |
| `push_devices` | Push notif devices | business_id, user_id, player_id, device_type |
| `professional_schedules` | Per-professional overrides | professional_id, business_id, day_of_week, start_time, end_time |

### Enums
- `appointment_status`: reserved, confirmed, in_progress, completed, cancelled, no_show
- `order_status`: pending, confirmed, in_progress, completed, cancelled
- `movement_type`: income, expense
- `payment_method`: cash, card, transfer, other
- `notification_type`: appointment_new, appointment_cancelled, appointment_modified, appointment_reminder, order_new, order_completed, system, promotion

### Triggers (auto-execute)
- `create_default_hours_on_business` — When a business is created, auto-inserts Mon-Sat business hours (9-18, Sat 9-13, Sun off)
  - **IMPORTANT**: Function must use `SECURITY DEFINER` to bypass RLS policies when inserting business_hours
  - Fixed 2026-02-18: Added `SECURITY DEFINER` to allow trigger to work with RLS enabled
- `auto_access_code_on_professional` — When a professional is inserted with NULL access_code, generates `PRO-XXXX`
- `set_updated_at_*` — Auto-updates `updated_at` on UPDATE for businesses, services, professionals, clients, service_orders, appointments

### Functions
- `get_available_slots(business_id, professional_id, date, duration)` — Returns available time slots considering business hours, professional schedules, holidays, and existing appointments
- `generate_order_number(business_id)` — Generates sequential `SP-XXXX-00001` order numbers
- `update_updated_at()` — Generic trigger function for updated_at

### RLS Policies
- All 12 tables have RLS enabled
- Owner policies: `business_id IN (SELECT id FROM businesses WHERE owner_id = auth.uid())`
- Professional policies: filter by `user_id = auth.uid()`
- Client policies: filter by `user_id = auth.uid()`
- Public read policies on: services (active), business_hours (active), professional_schedules (active)
- Clients can INSERT appointments (for booking)

### Indexes
- All tables indexed on `business_id`
- appointments additionally indexed on: professional_id, client_id, start_time/end_time, status
- service_orders indexed on: client_id
- notifications indexed on: user_id
- cash_movements indexed on: created_at

## Multi-Tenant Strategy

**Single Supabase project for ALL clients.** No separate databases.

- Each business that registers → gets a `businesses` row with unique `id` (UUID)
- ALL data tables have `business_id` FK → automatic data isolation
- RLS policies enforce that each business only sees its own data
- Works like Shopify: one platform, many businesses, each isolated
- Slug-based public URLs: `/book/{slug}` for client booking
- Only consider separate Supabase project if single client has extreme scale needs

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend | React + Vite | 18.3.1 / 5.x |
| Styling | Tailwind CSS + shadcn/ui (Radix) | 3.4 |
| Animation | Framer Motion | 10.x |
| Icons | Lucide React | 0.303 |
| Auth | Supabase Auth (owners) + access codes (pros) | 2.39+ |
| Database | Supabase PostgreSQL + RLS | — |
| Backend | Express + TypeScript (optional) | — |
| Deploy | Railway (Nixpacks frontend, Docker backend) | — |
| PWA | Service worker + manifest.json | — |
| Router | react-router-dom | 6.21 |
| SEO | react-helmet | 6.1 |

### Key npm packages (frontend)
```json
{
  "@radix-ui/react-dialog": "^1.0.5",
  "@radix-ui/react-select": "^2.0.0",
  "@radix-ui/react-slot": "^1.0.2",
  "@radix-ui/react-tabs": "^1.0.4",
  "@radix-ui/react-toast": "^1.1.5",
  "@supabase/supabase-js": "^2.39.0",
  "class-variance-authority": "^0.7.0",
  "clsx": "^2.1.0",
  "framer-motion": "^10.18.0",
  "lucide-react": "^0.303.0",
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "react-helmet": "^6.1.0",
  "react-router-dom": "^6.21.0",
  "tailwind-merge": "^2.2.0",
  "tailwindcss-animate": "^1.0.7"
}
```

## i18n

3 languages: `es` (Spanish), `en` (English), `pt` (Portuguese)
- All text in `src/lib/translations.js` — single flat object per language
- Two key conventions coexist:
  - Original flat: `cancel`, `service_created`, `tab_appointments`
  - Dot-notation (literal string keys): `"common.cancel"`, `"auth.login"`, `"settings.saved"`
- Both work identically — they're flat property keys, not nested objects
- `SettingsContext` provides: `t(key)`, `lang`, `setLang`, `formatTime()`, `formatDate()`, `formatDateTime()`, `formatCurrency()`
- Language persisted to `localStorage` as `sp_lang`
- Timezone persisted to `localStorage` as `sp_tz` (default: America/Argentina/Buenos_Aires)
- **Always add keys to ALL 3 languages**
- Prefer dot-notation for new keys: `"module.keyName"`

## WhatsApp Bot Integration

The owner has a separate WhatsApp bot (`Bot-Web-Service-Pro` parent repo) that connects to the SAME Supabase database.
The bot can:
- Help clients book appointments via chat
- Send appointment reminders
- Store data in the same `appointments` and `clients` tables
The bot is a **separate** Node.js project in the parent folder — NOT part of ServicePro MaxWeb.

### Parent Repo Structure
```
Bot-Web-Service-Pro/           # Parent repo (WhatsApp bot + shared infra)
├── src/                       # Bot source code (Node.js + TypeScript)
│   ├── server/                # Bot server with handlers, services, repositories
│   │   ├── config/firebase.ts, pushFirebase.ts, centralConfig.ts
│   │   ├── handlers/chatHandler.ts
│   │   ├── i18n/              # Bot translations (es, en, pt)
│   │   ├── repositories/     # appointmentRepository, chatRepository, salonRepository, turnosRepository
│   │   └── services/         # agentService, aiService, cacheService, menuService, notificationService, reminderService, webPushService
│   └── shared/types/          # Shared TypeScript types
├── public/                    # Bot web assets (banner-preview, chat, download, publicidad, widget)
├── firebase-credentials/      # Firebase JSON credentials
├── scripts/migrate-salon.ts   # Migration script
├── ServicePro MaxWeb/             # ← THIS PROJECT (React SaaS app)
├── Dockerfile, package.json   # Bot deployment
└── railway.toml               # Bot Railway config
```

## Admin Panel Tabs (9 total)

| # | Tab | File | Description |
|---|-----|------|-------------|
| 1 | Appointments | `admin/AdminAppointments.jsx` | Day view with availability, status management |
| 2 | Services | `admin/AdminServices.jsx` | CRUD with color picker, duration, price |
| 3 | Professionals | `admin/AdminProfessionals.jsx` | CRUD with access code display, specialties |
| 4 | Orders | `admin/AdminOrders.jsx` | Multi-item service orders with auto-numbering |
| 5 | Schedule | `admin/AdminSchedule.jsx` | Business hours per day + holidays |
| 6 | Clients | `admin/AdminClients.jsx` | CRUD with search |
| 7 | Cash | `admin/AdminCashRegister.jsx` | Income/expense movements with payment method |
| 8 | QR | `admin/AdminQR.jsx` | Generate QR codes for booking link + professional access |
| 9 | Settings | `admin/AdminSettings.jsx` | Business info, regional settings |

## UI Components (shadcn/ui)

Available in `src/components/ui/`:
- `button.jsx` — Button with variants
- `dialog.jsx` — Modal dialog (Radix)
- `input.jsx` — Text input
- `label.jsx` — Form label
- `tabs.jsx` — Tab navigation (Radix)
- `toast.jsx` — Toast notifications (Radix)
- `toaster.jsx` — Toast container
- `use-toast.js` — Toast hook

## Development Commands

```bash
# Frontend
cd ServicePro MaxWeb
npm install
npm run dev          # http://localhost:5173
npm run build        # Production build
npm run preview      # Preview production build

# Backend (optional)
cd ServicePro MaxWeb/backend
npm install
npm run dev          # http://localhost:3001

# Database
# migration.sql ALREADY EXECUTED — no need to run again
# For new migrations, use Supabase SQL Editor
```

## Key Files Quick Reference

| File | Purpose |
|------|---------|
| `src/App.jsx` | Route definitions + OwnerRoute/PublicRoute guards |
| `src/main.jsx` | Entry point: BrowserRouter > SettingsProvider > AuthProvider > App |
| `src/contexts/SupabaseAuthContext.jsx` | All auth logic (owner + professional) |
| `src/contexts/SettingsContext.jsx` | i18n + formatting (t, lang, formatTime, etc.) |
| `src/lib/customSupabaseClient.js` | Supabase client (reads env vars) |
| `src/lib/translations.js` | All UI text in 3 languages |
| `src/lib/utils.js` | cn() for Tailwind class merging |
| `src/components/AdminPanel.jsx` | Main admin with sidebar + tab router |
| `src/components/ClientBooking.jsx` | Public booking wizard (5 steps) |
| `src/components/ProfessionalPanel.jsx` | Professional agenda with code access |
| `src/components/Login.jsx` | Owner login/register + client booking nav |
| `database/migration.sql` | Complete DB schema (562 lines) |
| `.env` | Supabase credentials |
| `vite.config.js` | Vite config (@ alias, CORS) |

## Completed Work

### Session 1
- [x] Initial project extraction from AlasExpressPro (Blazor → React)

### Session 2
- [x] .env configured with real Supabase credentials
- [x] Renamed `chat-platform/` → `backend/`
- [x] Rewrote SupabaseAuthContext with 3-tier auth (owner/professional/client)
- [x] Simplified routing: OwnerRoute + PublicRoute
- [x] Rewrote ProfessionalPanel for QR code-based access
- [x] Updated migration.sql with access_code column + auto-generate trigger
- [x] Created MEMORY.md and copilot-instructions.md
- [x] Updated AdminProfessionals with access code display
- [x] Rewrote AdminQR with professional QR codes
- [x] Fixed Login.jsx client tab to navigate to /book/:slug
- [x] Full translation key audit: added 133+ dot-notation keys to all 3 languages
- [x] npm install + vite build passes cleanly (zero errors)

### Session 3 (2026-02-11)
- [x] Run migration.sql on Supabase — all 12 tables created and live
- [x] Created .env with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
- [x] Confirmed customSupabaseClient.js reads env vars correctly
- [x] Updated MEMORY.md and copilot-instructions.md with full project documentation

## Issues Fixed

### 2026-02-18: Business hours not auto-creating on new business
**Problem**: When creating a new business, the default business_hours (Mon-Sun schedule) were not being inserted automatically, leaving the schedule empty.

**Root Cause**: The `create_default_hours()` trigger function was being blocked by RLS policies. The function tried to INSERT into `business_hours`, but RLS policy required `auth_owns_business(business_id)` which failed in trigger context.

**Solution**: 
- Added `SECURITY DEFINER` to the `create_default_hours()` function
- Added `SET search_path = public` for security
- Updated migration.sql with the fix
- Created database/fix_business_hours_trigger.sql for existing deployments
- Created database/add_default_hours_existing_businesses.sql to backfill existing businesses
- Created database/verify_trigger_status.sql to verify the fix

**Files affected**:
- `database/migration.sql` - Updated trigger function
- `database/fix_business_hours_trigger.sql` - Hot-fix script for production
- `database/add_default_hours_existing_businesses.sql` - Backfill script
- `database/verify_trigger_status.sql` - Verification script
- `database/FIX_HORARIOS_README.md` - Full documentation

## Pending / Future Work

- [ ] Create backend/.env with Supabase service_role_key
- [ ] npm install in backend/ + test Express server
- [ ] End-to-end testing (register owner → create services/professionals → client books)
- [ ] WhatsApp bot integration points (shared Supabase DB)
- [ ] RLS policy for anonymous client booking (currently clients have no auth.uid — need anon insert policy on appointments)
- [ ] Push notifications (OneSignal or web-push)
- [ ] Payment integration (MercadoPago/Stripe)
- [ ] Subscription/billing system
- [ ] Custom domain per client
- [ ] Email notifications (appointment confirmations)
- [ ] Analytics dashboard for owners
- [ ] Mobile-responsive fine-tuning
- [ ] Automated backups strategy
