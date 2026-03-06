# ServicePro Max - Copilot Instructions
# ===================================
# Context for AI assistants working on this project.
# Read MEMORY.md for detailed project history and database schema.
# Last updated: 2026-02-11 (Session 3)

## What Is This Project

**ServicePro Max** is a **multi-tenant SaaS** for appointment/booking management (clinics, salons, spas, gyms, etc.).
Built with React 18 + Vite 5 frontend, optional Express + TypeScript backend, Supabase PostgreSQL database.
Originally extracted from AlasExpressPro (Blazor Server) — now fully standalone React.

## Architecture

```
ServicePro MaxWeb/
├── src/              # React 18 + Vite 5 frontend
│   ├── main.jsx      # Entry: BrowserRouter > SettingsProvider > AuthProvider > App
│   ├── App.jsx       # Routes: /login, /admin/*, /pro/:accessCode?, /book/:slug
│   ├── components/   # AdminPanel, ClientBooking, ProfessionalPanel, Login + admin/ + ui/
│   ├── contexts/     # SupabaseAuthContext.jsx (auth), SettingsContext.jsx (i18n + formatting)
│   └── lib/          # customSupabaseClient.js, translations.js, utils.js
├── backend/          # Express + TypeScript API (optional, for webhooks/push)
│   └── src/server/   # index.ts, routes/ (8 files), middleware/auth.ts
├── database/         # migration.sql (ALREADY EXECUTED on Supabase)
├── public/           # PWA assets (manifest.json, sw.js)
└── .env              # Supabase credentials
```

## Critical Rules

1. **Translation keys use TWO conventions** — original flat keys (`t('cancel')`, `t('service_created')`) AND dot-notation string keys (`t('common.cancel')`, `t('settings.saved')`, `t('auth.login')`). Both work because they're ALL literal flat properties in the translations object. When adding NEW keys, prefer dot-notation grouped by module (e.g., `"module.keyName"`)
2. **All data filtered by `business_id`** — single Supabase DB for all clients, isolated by business_id + RLS
3. **Supabase client queries are used directly in React components** — the Express backend is optional (for webhooks, push, etc.)
4. **Professionals use access codes, NOT Supabase Auth** — they scan QR → enter code → see agenda
5. **Clients have NO auth at all** — they access `/book/:slug` publicly
6. **Only owners use Supabase Auth** (email/password)
7. **shadcn/ui components** are in `src/components/ui/` — use existing ones before creating new
8. **3 languages**: es, en, pt — always add translation keys to ALL three
9. **Supabase client** reads from `.env` → `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
10. **Vite alias** `@` → `./src` (configured in vite.config.js)

## Authentication (3-tier, NO shared login)

| Role | Auth Method | Route | Storage |
|------|-------------|-------|---------|
| **Owner** | Supabase Auth (email/password) | `/admin/*` | Supabase session (JWT) |
| **Professional** | Access code (`PRO-XXXX`) via QR | `/pro/:accessCode?` | `localStorage` key `sp_pro_session` |
| **Client** | None (fully public) | `/book/:slug` | Nothing |

Key auth functions in `SupabaseAuthContext.jsx`:
- `signIn(email, password)` — Owner login
- `registerBusiness(email, password, businessName)` — Owner registration + business creation
- `resetPassword(email)` — Password reset email
- `signOut()` — Owner logout
- `accessAsProfessional(code)` — Professional QR login
- `signOutProfessional()` — Professional logout

## File Patterns

| Pattern | Location |
|---------|----------|
| Admin pages | `src/components/admin/Admin*.jsx` (9 files) |
| UI primitives | `src/components/ui/*.jsx` (button, dialog, input, label, tabs, toast, toaster, use-toast) |
| Translation keys | `src/lib/translations.js` |
| Auth logic | `src/contexts/SupabaseAuthContext.jsx` |
| i18n + formatting | `src/contexts/SettingsContext.jsx` |
| Supabase client | `src/lib/customSupabaseClient.js` |
| DB schema | `database/migration.sql` |

## Supabase (LIVE) — Base de datos independiente ServicePro MAX

- **URL:** `https://wpkynesziucgaynqxebj.supabase.co`
- **Credenciales:** En archivos `.env` (NUNCA hardcodear en código fuente)
- **Status:** All tables created, RLS enabled on all tables, triggers active
- **Seguridad:** RLS habilitado, service_role key solo en backend

### Database Tables (12)
`businesses`, `services`, `professionals`, `clients`, `business_hours`, `appointments`, `service_orders`, `service_order_items`, `notifications`, `cash_movements`, `push_devices`, `professional_schedules`

### Key DB Features
- RLS on all tables (filtered by `auth.uid()` → business owner)
- Auto-generate `access_code` for professionals (trigger: `PRO-XXXX`)
- Auto-create default business hours on business creation (trigger)
- `get_available_slots()` function for availability calculation
- `generate_order_number()` function for sequential order numbering
- Enums: `appointment_status`, `order_status`, `movement_type`, `payment_method`, `notification_type`

## WhatsApp Bot

Separate project in parent folder (`Bot-Web-Service-Pro/`). Connects to the SAME Supabase DB.
- Shares `appointments`, `clients` tables
- Node.js + TypeScript, deployed on Railway
- Not part of this codebase

## Commands

```bash
npm run dev          # Start frontend (port 5173)
npm run build        # Production build
cd backend && npm run dev  # Start backend (port 3001)
```

## Admin Panel Tabs (9)

Appointments | Services | Professionals | Orders | Schedule | Clients | Cash | QR | Settings

## Things To Know

- `formatCurrency()` in SettingsContext uses `$` prefix — no locale-based formatting yet
- `formatTime/Date/DateTime()` use `es-AR` locale with configurable timezone
- Language stored in `localStorage` as `sp_lang`, timezone as `sp_tz`
- Default timezone: `America/Argentina/Buenos_Aires`
- PWA: service worker registered in `main.jsx`
- Lazy-loaded components in `App.jsx` with Suspense
- Build passes cleanly (zero errors as of Session 2)
