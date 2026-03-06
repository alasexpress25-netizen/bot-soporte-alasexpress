# 💳 Sistema de Pago con Mercado Pago — ServicePro Web

## Índice
1. [Resumen General](#resumen-general)
2. [Arquitectura del Flujo](#arquitectura-del-flujo)
3. [Base de Datos](#base-de-datos)
4. [Variables de Entorno](#variables-de-entorno)
5. [URLs de Planes en Mercado Pago](#urls-de-planes-en-mercado-pago)
6. [Flujo Completo Paso a Paso](#flujo-completo-paso-a-paso)
7. [Manejo de URL de Retorno (back_url)](#manejo-de-url-de-retorno-back_url)
8. [Rutas del Backend](#rutas-del-backend)
9. [Webhook de Mercado Pago](#webhook-de-mercado-pago)
10. [Paywall / Bloqueo por Suscripción](#paywall--bloqueo-por-suscripción)
11. [Sistema de Trial Gratuito](#sistema-de-trial-gratuito)
12. [Componentes del Frontend](#componentes-del-frontend)
13. [Tabla de URLs Completa](#tabla-de-urls-completa)
14. [Decisiones de Diseño y Gotchas](#decisiones-de-diseño-y-gotchas)

---

## Resumen General

El sistema usa **Mercado Pago Suscripciones (Preapproval)** para cobros mensuales recurrentes. La app corre como un servicio Express en Railway (puerto 8080) que sirve tanto el frontend React (archivos estáticos) como las rutas `/api/*` del backend. La base de datos es **Supabase PostgreSQL**.

**Flujo resumido:**
```
Usuario → Click "Suscribirse" → signOut() → Redirect a MP → Pago → MP redirige a /login?preapproval_id=XXX → Login → Activación → Plan PRO activo
```

---

## Arquitectura del Flujo

```
┌─────────────────────────────────────────────────────────────────────┐
│                        FLUJO DE SUSCRIPCIÓN                        │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────┐     ┌─────────────────┐     ┌──────────────────┐ │
│  │ AdminPanel    │────▶│ AdminSubscription│────▶│  signOut()       │ │
│  │ (Suscripción) │     │ handleSubscribe()│     │  + redirect MP   │ │
│  └──────────────┘     └─────────────────┘     └────────┬─────────┘ │
│                                                         │           │
│                    ┌────────────────────────────────────┘           │
│                    ▼                                                │
│  ┌─────────────────────────────────────────────────────┐           │
│  │        MERCADO PAGO (checkout externo)               │           │
│  │  URL: mercadopago.com.ar/subscriptions/checkout      │           │
│  │  Params: preapproval_plan_id + external_reference    │           │
│  │          + back_url=/login                           │           │
│  └────────────────────────┬────────────────────────────┘           │
│                           │                                         │
│              MP redirige a: /login?preapproval_id=XXXX             │
│                           │                                         │
│              ┌────────────┴────────────┐                           │
│              ▼                         ▼                           │
│  ┌──────────────────┐    ┌──────────────────────┐                  │
│  │  CAMINO A:        │    │  CAMINO B:            │                  │
│  │  Login.jsx        │    │  App.jsx (PublicRoute) │                  │
│  │  (usuario NO      │    │  (usuario YA logueado) │                  │
│  │   logueado)       │    │  Redirige a /admin     │                  │
│  │                   │    │  ?preapproval_id=XXX   │                  │
│  └────────┬─────────┘    └──────────┬───────────┘                  │
│           │                          │                              │
│           ▼                          ▼                              │
│  ┌──────────────────────────────────────────────────┐              │
│  │  POST /api/subscription/activate                  │              │
│  │  Body: { preapproval_id, user_id }                │              │
│  │  → Actualiza businesses.subscription_plan = 'pro' │              │
│  │  → subscription_expires_at = NOW() + 35 días      │              │
│  └──────────────────────────────────────────────────┘              │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Base de Datos

### Tabla `businesses` (columnas de suscripción)

> Archivo: `database/migration.sql`

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `subscription_plan` | TEXT | `'free'` o `'pro'` |
| `subscription_expires_at` | TIMESTAMPTZ | Si es futuro → acceso habilitado |
| `country_code` | TEXT | `'AR'` o `'BR'` — selecciona URL del plan MP |

**Triggers importantes:**
- **`protect_subscription_fields()`** — Impide que actualizaciones client-side (RLS) modifiquen las columnas de suscripción. Solo el service role key (backend) puede cambiarlas.
- **`set_free_trial()`** — Auto-setea `subscription_plan='free'` y `subscription_expires_at = NOW() + 30 días` al crear un nuevo negocio.

### Tabla `subscription_payments`

```sql
CREATE TABLE subscription_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  mp_preapproval_id TEXT NOT NULL UNIQUE,  -- ID de preapproval de MP
  mp_payment_id TEXT,                      -- ID de pago individual
  plan TEXT NOT NULL DEFAULT 'pro',
  status TEXT NOT NULL DEFAULT 'pending',  -- pending | authorized | paused | cancelled
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'ARS',
  payer_email TEXT DEFAULT '',
  next_payment_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Variables de Entorno

| Variable | Uso |
|----------|-----|
| `SUPABASE_URL` | Conexión Supabase del backend |
| `SUPABASE_SERVICE_ROLE_KEY` | Acceso admin (bypassa RLS) |
| `VITE_SUPABASE_URL` | URL Supabase del frontend |
| `VITE_SUPABASE_ANON_KEY` | Anon key del frontend |
| `MP_ACCESS_TOKEN` | Token API de MercadoPago (verificación en webhook) |

---

## URLs de Planes en Mercado Pago

> Archivo: `src/components/admin/AdminSubscription.jsx`

```javascript
const MP_PLANS = {
  AR: 'https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=dba184861cda49479e27c83c861b058c',
  BR: 'https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=05ba010a6cc04ff6b0ae05788fb53b75',
};
```

También existe en `AdminSettings.jsx` como `MP_PLAN_URL` (solo AR, para un link de suscripción secundario).

---

## Flujo Completo Paso a Paso

### Paso 1: Usuario hace click en "Suscribirse"

> Archivo: `src/components/admin/AdminSubscription.jsx`

```javascript
const handleSubscribe = async () => {
  await supabase.auth.signOut();          // Cierra sesión PRIMERO
  await new Promise(r => setTimeout(r, 300)); // Espera 300ms
  window.location.href = mpPlanUrl;       // Redirige a MP en la misma pestaña
};
```

La URL se construye dinámicamente:
```javascript
const countryCode = business?.country_code || 'AR';
const mpPlanBaseUrl = MP_PLANS[countryCode] || MP_PLANS.AR;
const backUrl = `${window.location.origin}/login`;
const mpPlanUrl = `${mpPlanBaseUrl}&external_reference=${business.id}&back_url=${encodeURIComponent(backUrl)}`;
```

**URL final que se envía a MP:**
```
https://www.mercadopago.com.ar/subscriptions/checkout
  ?preapproval_plan_id=dba184861cda49479e27c83c861b058c
  &external_reference=UUID_DEL_NEGOCIO
  &back_url=https%3A%2F%2Fserviceproweb-production.up.railway.app%2Flogin
```

**¿Por qué `signOut()` antes de redirigir?** Porque MP redirige de vuelta a `/login`. Si el usuario sigue logueado, el componente `PublicRoute` lo redigiría a `/admin` antes de que `Login.jsx` pueda capturar el `preapproval_id`.

### Paso 2: Checkout en Mercado Pago

MP muestra su página de checkout de suscripción. El usuario completa el pago.

### Paso 3: Mercado Pago redirige de vuelta a la app

MP redirige a:
```
https://serviceproweb-production.up.railway.app/login?preapproval_id=XXXX
```

> ⚠️ **IMPORTANTE:** Las suscripciones de MP (preapproval) **NO** devuelven `status`, `external_reference`, `payment_id` ni `collection_id` en la URL de retorno. **SOLO** devuelven `preapproval_id` como query parameter.

### Paso 4: Activación — Dos Caminos Posibles

#### Camino A: Usuario NO logueado (caso normal después del `signOut`)

> Archivo: `src/components/Login.jsx`

1. `Login.jsx` lee `preapproval_id` de los `searchParams`
2. El usuario hace login normalmente
3. Después del `signIn()` exitoso:

```javascript
if (mpPreapprovalId && data?.user?.id) {
  await fetch('/api/subscription/activate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      preapproval_id: mpPreapprovalId, 
      user_id: data.user.id 
    }),
  });
  await refreshBusiness();
  toast({ title: '¡Suscripción PRO activada!' });
}
```

#### Camino B: Usuario YA logueado (el browser recordó la sesión)

> Archivos: `src/App.jsx` → `src/components/AdminPanel.jsx`

1. `PublicRoute` en `App.jsx` detecta `preapproval_id` y lo reenvía:

```javascript
const mpPreapprovalId = params.get('preapproval_id');
if (user && userRole === 'owner') {
  const redirect = mpPreapprovalId
    ? `/admin?preapproval_id=${mpPreapprovalId}`
    : '/admin';
  return <Navigate to={redirect} replace />;
}
```

2. `AdminPanel.jsx` lo recoge y activa:

```javascript
const mpActivatedRef = useRef(false); // Previene doble ejecución en StrictMode

useEffect(() => {
  if (mpActivatedRef.current) return;
  const params = new URLSearchParams(window.location.search);
  const preapprovalId = params.get('preapproval_id');
  if (!preapprovalId || !user?.id) return;
  mpActivatedRef.current = true;

  fetch('/api/subscription/activate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      preapproval_id: preapprovalId, 
      user_id: user.id 
    }),
  })
    .then(r => r.json())
    .then(() => window.location.href = '/admin'); // Recarga SIN preapproval_id
}, [user]);
```

### Paso 5: Backend Activa la Suscripción

> Archivo: `backend/src/server/routes/subscription.ts`

`POST /api/subscription/activate` recibe `{ preapproval_id, user_id }`:

1. Busca el `business` por `owner_id = user_id`
2. Setea `subscription_plan = 'pro'` y `subscription_expires_at = NOW() + 35 días`
3. Hace upsert en `subscription_payments` (registro best-effort)
4. Retorna `{ success: true, plan: 'pro', expires_at: ... }`

> ⚠️ **No se verifica con la API de MP en la activación.** Se confía en que si MP redirigió al usuario con un `preapproval_id`, el pago se completó. El webhook se encarga de los cambios de estado posteriores.

---

## Manejo de URL de Retorno (back_url)

### ¿Cómo funciona el `back_url`?

Cuando redirigimos a MP, le pasamos:
```
back_url=https://tudominio.com/login
```

Después del checkout, **MP redirige al usuario a:**
```
https://tudominio.com/login?preapproval_id=2c93844895XXXXX
```

### ¿Qué pasa en `/login`?

```
┌─────────────────────────────────────────────────────┐
│  /login?preapproval_id=2c93844895XXXXX              │
│                                                      │
│  ¿El usuario tiene sesión activa?                   │
│                                                      │
│  ┌──── NO ─────┐          ┌──── SÍ ─────┐          │
│  │              │          │              │          │
│  │  Login.jsx   │          │  PublicRoute  │          │
│  │  se muestra  │          │  redirige a   │          │
│  │              │          │  /admin?      │          │
│  │  Usuario     │          │  preapproval  │          │
│  │  hace login  │          │  _id=XXX     │          │
│  │              │          │              │          │
│  │  Después del │          │  AdminPanel   │          │
│  │  login →     │          │  detecta el   │          │
│  │  activa PRO  │          │  param y      │          │
│  │              │          │  activa PRO   │          │
│  └──────────────┘          └──────────────┘          │
│                                                      │
│  Resultado: Plan PRO activado ✅                     │
└─────────────────────────────────────────────────────┘
```

### Parámetros que devuelve MP en la URL

| Tipo de Checkout | Parámetros devueltos |
|------------------|---------------------|
| **Suscripción (preapproval)** | Solo `preapproval_id` |
| **Pago único (checkout pro)** | `payment_id`, `status`, `external_reference`, `collection_id` |

> Nosotros usamos **suscripción**, así que solo recibimos `preapproval_id`.

---

## Rutas del Backend

> Archivo: `backend/src/server/routes/subscription.ts`
> Registrado en: `backend/src/server/index.ts` como `/api/subscription`

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/subscription/activate` | POST | **Activación principal** — recibe `{ preapproval_id, user_id }` |
| `/api/subscription/activate-redirect` | POST | Legacy/alternativo — recibe `{ business_id, payment_id, collection_id }` |
| `/api/subscription/status/:businessId` | GET | Consulta estado actual del plan y expiración |
| `/api/subscription/webhook` | POST | Webhook IPN de MercadoPago |

---

## Webhook de Mercado Pago

> Archivo: `backend/src/server/routes/subscription.ts`

`POST /api/subscription/webhook` maneja notificaciones IPN de MP:

### Flujo del Webhook:

```
MP envía POST → /api/subscription/webhook
Body: { type: "subscription_preapproval", data: { id: "preapproval_id" } }

1. Fetch a MP API:
   GET https://api.mercadopago.com/preapproval/{preapproval_id}
   Headers: Authorization: Bearer MP_ACCESS_TOKEN

2. Busca registro en subscription_payments por mp_preapproval_id

3. Si NO hay registro → Matchea por payer_email contra businesses.email
   → Crea registro de pago

4. Según el status:
   ├── "authorized" → subscription_plan = 'pro'
   │                   subscription_expires_at = next_payment_date (o +35 días)
   │
   ├── "cancelled"  → subscription_plan = 'free'
   │                   subscription_expires_at = null
   │
   └── "paused"     → subscription_plan = 'free'
                       subscription_expires_at = null

5. SIEMPRE retorna HTTP 200 a MP (incluso si hay errores)
```

### Configurar el Webhook en Mercado Pago:

En el panel de MP configurar:
- **URL:** `https://tudominio.com/api/subscription/webhook`
- **Eventos:** `subscription_preapproval`

---

## Paywall / Bloqueo por Suscripción

### AdminPanel.jsx

```javascript
const isSubscriptionActive = business?.subscription_expires_at
  && new Date(business.subscription_expires_at) > new Date();

const visibleTabs = (!isSubscriptionActive && userRole === 'owner')
  ? allTabs.filter((tab) => ['subscription', 'settings'].includes(tab.id))
  : allTabs;
```

Cuando la suscripción está inactiva, los owners solo ven las pestañas **"Suscripción"** y **"Configuración"**.

### ProfessionalPanel.jsx

Los profesionales verifican el estado de suscripción del negocio y muestran un mensaje de bloqueo si está inactiva.

### ClientBooking.jsx

Verifica `subscription_expires_at` antes de permitir que los clientes reserven turnos.

---

## Sistema de Trial Gratuito

Al registrarse, se otorgan **30 días de trial gratuito**:

> Archivo: `src/contexts/SupabaseAuthContext.jsx`

```javascript
subscription_plan: 'free',
subscription_expires_at: trialEnd.toISOString(), // +30 días desde el registro
```

Además el trigger de BD `set_free_trial()` actúa como red de seguridad.

El paywall solo verifica `subscription_expires_at > NOW()`, así que trial y PRO funcionan de forma idéntica — la única diferencia es la fuente de la fecha de expiración.

---

## Componentes del Frontend

| Componente | Archivo | Rol |
|------------|---------|-----|
| `AdminSubscription` | `src/components/admin/AdminSubscription.jsx` | Botón de suscribir, estado del plan, historial de pagos, `handleSubscribe()` con signOut+redirect |
| `AdminSettings` | `src/components/admin/AdminSettings.jsx` | Selector de país (afecta URL del plan MP), link secundario de suscripción |
| `AdminPanel` | `src/components/AdminPanel.jsx` | Activación de MP vía `useEffect`, filtrado de tabs por paywall |
| `Login` | `src/components/Login.jsx` | Detección de `preapproval_id` en login, llamada de activación |
| `App` (PublicRoute) | `src/App.jsx` | Reenvía `preapproval_id` de `/login` a `/admin` cuando el usuario ya está autenticado |
| `ProfessionalPanel` | `src/components/ProfessionalPanel.jsx` | Gate de suscripción del negocio para profesionales |
| `SupabaseAuthContext` | `src/contexts/SupabaseAuthContext.jsx` | Estado de auth, `refreshBusiness()`, setup de trial gratuito |

---

## Tabla de URLs Completa

| URL | Cuándo | Dirección |
|-----|--------|-----------|
| `https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=...&external_reference=BUSINESS_ID&back_url=ORIGIN/login` | Usuario se suscribe | App → MP |
| `https://ORIGIN/login?preapproval_id=XXXX` | MP redirige de vuelta | MP → App |
| `/admin?preapproval_id=XXXX` | PublicRoute reenvía (usuario ya logueado) | Redirect interno |
| `/admin` | Recarga completa post-activación (sin preapproval_id) | Interno |
| `https://api.mercadopago.com/preapproval/{id}` | Verificación del webhook | Backend → MP API |

---

## Decisiones de Diseño y Gotchas

### 1. `signOut()` antes de redirigir a MP
Asegura que `Login.jsx` se renderice (y no sea salteado por `PublicRoute` que redigiría a `/admin`).

### 2. `window.location.href` en vez de `navigate()`
Fuerza una recarga completa de la página para obtener datos frescos de la BD.

### 3. `useRef(false)` en AdminPanel
Previene la doble ejecución causada por React StrictMode en desarrollo.

### 4. Dos puntos de activación
Tanto `Login.jsx` como `AdminPanel.jsx` manejan la activación — cubre ambos escenarios: usuario logueado y no logueado al volver de MP.

### 5. Sin verificación de API en la activación
Se confía en el redirect de MP. El webhook se encarga de los cambios de estado futuros (cancelación, pausa, renovación).

### 6. Expiración de 35 días
Da margen para el ciclo de facturación mensual. Si el webhook renueva antes, la fecha se actualiza.

### 7. Sin localStorage para el flujo de pago
Todo el estado pasa a través de URL params + base de datos. Más robusto y no depende del storage del browser.

### 8. Service Worker no cachea MP
En `sw.js`, `mercadopago` está en la lista `NETWORK_ONLY` para evitar problemas de cache con el checkout.

---

## Diagrama de Secuencia Simplificado

```
Usuario          Frontend           MP               Backend           Supabase
  │                 │                │                  │                  │
  │ Click "Suscribir"               │                  │                  │
  │────────────────▶│                │                  │                  │
  │                 │ signOut()      │                  │                  │
  │                 │───────────────────────────────────────────────────▶│
  │                 │                │                  │                  │
  │                 │ redirect a MP  │                  │                  │
  │◀────────────────│───────────────▶│                  │                  │
  │                 │                │                  │                  │
  │ Completa pago en MP             │                  │                  │
  │────────────────────────────────▶│                  │                  │
  │                 │                │                  │                  │
  │ Redirect a /login?preapproval_id=XXX               │                  │
  │◀─────────────────────────────────│                  │                  │
  │                 │                │                  │                  │
  │ Hace login      │                │                  │                  │
  │────────────────▶│                │                  │                  │
  │                 │ POST /api/subscription/activate   │                  │
  │                 │─────────────────────────────────▶│                  │
  │                 │                │                  │ UPDATE businesses │
  │                 │                │                  │─────────────────▶│
  │                 │                │                  │ INSERT payment    │
  │                 │                │                  │─────────────────▶│
  │                 │                │                  │                  │
  │                 │ { success: true, plan: 'pro' }   │                  │
  │                 │◀─────────────────────────────────│                  │
  │                 │                │                  │                  │
  │ ¡Plan PRO activo! 🎉            │                  │                  │
  │◀────────────────│                │                  │                  │
```

---

## Resumen Rápido para Desarrolladores

```
1. AdminSubscription.jsx → signOut() + redirect a MP con back_url=/login
2. MP cobra → redirige a /login?preapproval_id=XXX
3. Login.jsx o AdminPanel.jsx → POST /api/subscription/activate
4. Backend → UPDATE businesses SET plan='pro', expires_at=+35d
5. Webhook → Maneja renovaciones, cancelaciones, pausas
```
