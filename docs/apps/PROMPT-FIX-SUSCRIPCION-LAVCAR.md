# Fix: Flujo de Suscripción con MercadoPago — LavCar

## Resumen del problema

Al pagar la suscripción en MercadoPago, el usuario era redirigido de vuelta a la app con un `preapproval_id` en la URL:

```
https://lav-pro-production.up.railway.app/login?preapproval_id=405d41f0814347ddafc0ebf9b3fbae91
```

Pero la app **ignoraba completamente** ese parámetro. La suscripción nunca se activaba, los campos `suscripcionActiva`, `suscripcionFechaInicio`, `suscripcionFechaFin` y `mpSubscriptionId` quedaban en `NULL`/`FALSE` en la tabla `empresas`.

Además, los botones de suscripción redirigían al checkout de **otra aplicación** ("Resto Go Max") en vez de LavCar.

---

## Bugs encontrados y corregidos

### 1. IDs de plan de MercadoPago apuntaban a otra aplicación

**Archivo:** `server/routes/suscripcion.routes.js` (líneas 10-19)

**Problema:** En el servidor de producción (Railway), las variables de entorno `MP_SUBSCRIPTION_MONTHLY` y/o `MP_PLAN_MENSUAL_ID` estaban configuradas con el ID `52d08133f25641d4bb693fc1de6f3458`, que pertenece a la app **"Resto Go Max"** de otra cuenta de MercadoPago. Resultado: al hacer clic en "Suscribirse Mensual", el usuario veía el checkout de otra app, con otro precio y otro nombre.

**IDs correctos (hardcodeados como fallback):**
| Plan | `preapproval_plan_id` |
|---|---|
| Mensual | `6616e80e74b94709a683405224de52c1` |
| Semestral | `46ab9da807c6405c9f7d7e243f540d77` |

**Fix:** Verificar y corregir las variables de entorno en Railway. Los valores por defecto en el código ya eran correctos.

---

### 2. No existía endpoint para activar suscripción por `preapproval_id`

**Archivo:** `server/routes/suscripcion.routes.js`

**Problema:** Cuando MercadoPago redirigía al usuario de vuelta con `?preapproval_id=XXX`, no había ningún endpoint en el backend que recibiera ese ID, consultara la API de MP y activara la suscripción. El flujo de activación dependía **exclusivamente** del webhook de MP (`POST /webhook/mercadopago`), que podía fallar o llegar tarde.

**Fix:** Se creó el endpoint `POST /api/suscripciones/activar-por-preapproval` que:

1. Recibe `{ preapprovalId, email, empresaId }` del frontend
2. Consulta la API de MercadoPago (`GET /preapproval/{id}`) para validar el pago
3. Verifica que el status sea `authorized`, `active` o `pending`
4. Busca la empresa por **4 criterios** (en orden de prioridad):
   - `empresaId` (UUID) — si viene del frontend
   - `email` del login — el que ingresa el usuario
   - `external_reference` de MP — puede ser el `empresaId`
   - `payer_email` de MP — el email del pagador en MercadoPago
5. Determina el tipo de plan (mensual/semestral) comparando con `MP_PLAN_IDS`
6. Calcula `fechaInicio` (hoy) y `fechaFin` (+1 mes o +6 meses)
7. Actualiza la empresa:
   ```js
   await empresa.update({
     suscripcionActiva: true,
     suscripcionTipo: tipoPlan,
     suscripcionFechaInicio: fechaInicio,
     suscripcionFechaFin: fechaFin,
     mpSubscriptionId: preapprovalId
   });
   ```

---

### 3. Frontend Login no detectaba el `preapproval_id` de la URL

**Archivo:** `client/src/pages/Login.js`

**Problema:** La página de login no leía los query params de la URL. Cuando MP redirigía a `/login?preapproval_id=XXX`, el parámetro era completamente ignorado. El usuario veía el login normal, y al ingresar, si no tenía suscripción activa, era enviado a `/suscripcion` de nuevo (loop infinito).

**Fix:** Se agregó detección del `preapproval_id` con `useSearchParams`:

```js
const [searchParams] = useSearchParams();

useEffect(() => {
  const mpPreapprovalId = searchParams.get('preapproval_id');
  if (mpPreapprovalId) {
    setPreapprovalId(mpPreapprovalId);
    toast.success('¡Pago detectado! Ingresá con tu email y contraseña para activar tu suscripción');
  }
}, [searchParams]);
```

---

### 4. No había feedback visual del pago detectado

**Archivo:** `client/src/pages/Login.js`

**Problema:** El usuario volvía de MP y veía el mismo formulario de login sin ninguna indicación de que su pago fue procesado. No sabía qué hacer.

**Fix:** Se agregaron 3 elementos de UX:

| Elemento | Descripción |
|---|---|
| **Banner verde** | Bloque `bg-green-50` con ícono de check que dice "Pago detectado — Ingresá con tu email y contraseña para activar tu suscripción" |
| **Botón verde** | El botón cambia de `btn-primary` (azul, "Ingresar") a `btn-success` (verde, "Ingresar y Activar Suscripción") |
| **Spinner con texto** | Durante la activación muestra "Activando suscripción..." en vez de "Ingresando..." |

---

### 5. No existía el método `activarPorPreapproval` en el API del frontend

**Archivo:** `client/src/services/api.js`

**Problema:** No había función para llamar al nuevo endpoint desde el frontend.

**Fix:** Se agregó:
```js
export const suscripcionAPI = {
  // ...existentes...
  activarPorPreapproval: (data) => api.post('/suscripciones/activar-por-preapproval', data),
};
```

---

### 6. `handleSubmit` no procesaba la suscripción antes del login

**Archivo:** `client/src/pages/Login.js`

**Problema:** Al hacer submit del form, solo ejecutaba `login(email, password)`. Si la suscripción no estaba activa, devolvía `requiresSuscripcion: true` y redirigía a `/suscripcion`. El `preapproval_id` se perdía.

**Fix:** Se modificó `handleSubmit` para que, si existe `preapprovalId`, **primero** llame al endpoint de activación y **después** haga el login:

```js
// 1. Activar suscripción con el preapproval_id
if (preapprovalId) {
  setActivatingSubscription(true);
  await suscripcionAPI.activarPorPreapproval({ preapprovalId, email });
  setActivatingSubscription(false);
}

// 2. Login normal (ahora la suscripción ya está activa)
const result = await login(email, password);
// → result.requiresSuscripcion será false → navega a /admin/dashboard
```

---

## Flujo corregido completo

```
1. Usuario se registra en /registro
   → Se crea Empresa con suscripcionActiva=false
   → Redirige a /suscripcion

2. Página /suscripcion → GET /api/suscripciones/planes
   → Backend responde con URLs de MP (IDs correctos)
   → Usuario hace clic en "Suscribirse Mensual"
   → window.open() abre MercadoPago en nueva pestaña

3. Usuario paga en MercadoPago
   → MP redirige a: /login?preapproval_id=XXX

4. Login detecta preapproval_id en la URL
   → Muestra banner verde "Pago detectado"
   → Botón cambia a verde "Ingresar y Activar Suscripción"

5. Usuario ingresa email + contraseña → Submit
   a) POST /api/suscripciones/activar-por-preapproval
      → Backend consulta MP API con el preapproval_id
      → Busca empresa por UUID / email / external_ref / payer_email
      → Actualiza: suscripcionActiva=true, fechas, mpSubscriptionId
      → Toast: "¡Suscripción mensual activada exitosamente!"
   b) POST /api/auth/login
      → suscripcionActiva ya es true
      → Devuelve token completo (no requiresSuscripcion)
      → Navega a /admin/dashboard

6. (Respaldo) Webhook POST /api/suscripciones/webhook/mercadopago
   → MP envía notificación asíncrona
   → Actualiza suscripción si no fue activada por el paso 5
```

---

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `server/routes/suscripcion.routes.js` | Nuevo endpoint `POST /activar-por-preapproval` con búsqueda por 4 criterios |
| `client/src/pages/Login.js` | Detección de `preapproval_id`, banner visual, activación pre-login |
| `client/src/services/api.js` | Nuevo método `activarPorPreapproval()` en `suscripcionAPI` |

---

## Variables de entorno a verificar en Railway

| Variable | Valor correcto | Acción |
|---|---|---|
| `MP_ACCESS_TOKEN` | Tu access token de MercadoPago de LavCar | Verificar que NO sea el de Resto Go Max |
| `MP_PLAN_MENSUAL_ID` | `6616e80e74b94709a683405224de52c1` | Eliminar si existe con otro valor, o corregir |
| `MP_PLAN_SEMESTRAL_ID` | `46ab9da807c6405c9f7d7e243f540d77` | Eliminar si existe con otro valor, o corregir |
| `MP_SUBSCRIPTION_MONTHLY` | *(eliminar)* | El código ya tiene el fallback correcto |
| `MP_SUBSCRIPTION_SEMESTRAL` | *(eliminar)* | El código ya tiene el fallback correcto |
