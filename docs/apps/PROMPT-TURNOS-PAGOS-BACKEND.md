# PROMPT: Sistema de Turnos Pagos — Deducción automática vía Backend API

## Contexto del Problema

En una app de gestión de turnos (appointments) con Supabase + Express backend + React frontend:

- Los clientes pueden comprar **paquetes de turnos pagos** (ej: 10 turnos prepagados)
- Al comprar, se crea un registro en `cash_movements` con `cantidad = N`, `client_id`, `professional_id`
- También se actualiza `clients.paid_appointments += N`
- Cuando un turno se **completa**, debe:
  1. Verificar si el cliente tiene turnos pagos activos (cantidad > 0) **para ese profesional específico**
  2. Si tiene → descontar 1 turno (`cantidad - 1`) y decrementar `clients.paid_appointments`
  3. Si NO tiene → crear un movimiento de caja (income) normal
- La caja solo debe mostrar pagos cuando `turnos_pagos == 0`

## Problema Raíz: RLS de Supabase

La tabla `cash_movements` tiene **RLS (Row Level Security)** activado con policy que requiere `authenticated` role + `business_id = user_business_id()`. Las queries desde el frontend con `supabase` client (anon key o authenticated) **fallan silenciosamente** — retornan arrays vacíos sin error.

**Solución**: Mover TODA la lógica de turnos pagos al **backend Express**, que usa `supabaseAdmin` (service role key, bypassa RLS).

## Arquitectura de la Solución

### Tablas involucradas (Supabase)

```sql
-- cash_movements: almacena paquetes de turnos Y movimientos de caja
-- Columnas clave: id, business_id, type, amount, description, 
--                 client_id, professional_id, appointment_id, cantidad, 
--                 payment_method, created_at

-- clients: tiene paid_appointments (integer) como contador global
-- Columnas clave: id, first_name, last_name, phone, email, paid_appointments

-- appointments: turnos (client_id puede ser NULL si el turno se creó sin seleccionar cliente del dropdown)
-- Columnas clave: id, business_id, client_id (nullable), professional_id, status, service_id,
--                 client_name (text), client_phone (text), client_email (text)
```

### Problema: client_id NULL en appointments

Cuando los turnos se crean desde el booking público (`ClientBooking`), el cliente escribe su nombre y teléfono como texto libre. Si el teléfono no matchea exactamente con un cliente existente, `client_id` queda **NULL**.

Además, los formatos de teléfono difieren:
- **Booking** guarda con prefijo país: `541112478564` (countryCode + localNumber)
- **Tabla clients** guarda sin prefijo: `1112478564` (como lo carga el admin)

Sin `client_id`, la lógica de turnos pagos no puede buscar el paquete → siempre crea income en caja.

**Solución**: Helper `resolveClientId()` que busca al cliente por teléfono (3 estrategias), nombre o email.

### Backend: 2 endpoints

#### 1. PUT `/api/appointments/:id` (Admin, con Bearer token)
- Middleware: `authMiddleware` (valida Bearer token via `supabaseAdmin.auth.getUser`)
- Usado por: `AdminAppointments.jsx`
- Lógica al completar:
  - Busca `cash_movements` con `client_id + professional_id + cantidad > 0`
  - Si encuentra → descuenta, decrementa `paid_appointments`
  - Si no → crea income en caja

#### 2. PUT `/api/appointments/:id/professional-status` (Profesional, sin Bearer)
- Sin authMiddleware (profesionales acceden via QR, no tienen sesión Supabase)
- Autentica via `access_code` en el body
- Usado por: `ProfessionalPanel.jsx`
- Misma lógica de turnos pagos

### Frontend: Solo llama al API

```jsx
// AdminAppointments.jsx — con Bearer token
const handleStatusChange = async (id, newStatus, paymentMethod) => {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  const res = await fetch(`/api/appointments/${id}`, {
    method: 'PUT',
    headers: { 
      'Content-Type': 'application/json', 
      'Authorization': `Bearer ${token}` 
    },
    body: JSON.stringify({ status: newStatus, payment_method: paymentMethod || 'cash' }),
  });
  if (!res.ok) {
    const errData = await res.json();
    throw new Error(errData.error || 'Error');
  }
  // refresh data...
};

// ProfessionalPanel.jsx — con access_code
const handleStatusChange = async (id, newStatus) => {
  const res = await fetch(`/api/appointments/${id}/professional-status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: newStatus,
      access_code: proData?.access_code,
      payment_method: 'cash',
    }),
  });
  if (!res.ok) {
    const errData = await res.json();
    throw new Error(errData.error || 'Error');
  }
  // refresh data...
};
```

### Backend: Helper resolveClientId()

```typescript
// Helper que resuelve client_id cuando es NULL en el appointment
// Busca en la tabla clients por teléfono, nombre o email
async function resolveClientId(appointment: any, businessId: string): Promise<string | null> {
  if (appointment.client_id) return appointment.client_id;

  // 1. Buscar por teléfono (más confiable) — 3 estrategias por diferencia de formatos
  if (appointment.client_phone) {
    const rawPhone = appointment.client_phone.replace(/[^0-9]/g, '');

    // 1a) Match exacto
    const { data: exact } = await supabaseAdmin
      .from('clients').select('id')
      .eq('business_id', businessId)
      .eq('phone', appointment.client_phone)
      .limit(1).maybeSingle();
    if (exact) {
      console.log('[RESOLVE CLIENT] Found by exact phone:', appointment.client_phone, '->', exact.id);
      return exact.id;
    }

    // 1b) Match por últimos 8 dígitos (cubre "541112478564" vs "1112478564")
    if (rawPhone.length >= 8) {
      const lastDigits = rawPhone.slice(-8);
      const { data: partial } = await supabaseAdmin
        .from('clients').select('id, phone')
        .eq('business_id', businessId)
        .ilike('phone', `%${lastDigits}%`)
        .limit(1).maybeSingle();
      if (partial) {
        console.log('[RESOLVE CLIENT] Found by phone suffix:', lastDigits, '->', partial.id);
        return partial.id;
      }
    }

    // 1c) ilike con dígitos completos
    const { data: ilike } = await supabaseAdmin
      .from('clients').select('id')
      .eq('business_id', businessId)
      .ilike('phone', `%${rawPhone}%`)
      .limit(1).maybeSingle();
    if (ilike) {
      console.log('[RESOLVE CLIENT] Found by ilike phone:', rawPhone, '->', ilike.id);
      return ilike.id;
    }
  }

  // 2. Buscar por nombre
  if (appointment.client_name) {
    const nameParts = appointment.client_name.trim().split(/\s+/);
    let query = supabaseAdmin.from('clients').select('id').eq('business_id', businessId);
    if (nameParts.length >= 2) {
      query = query.ilike('first_name', `%${nameParts[0]}%`)
                   .ilike('last_name', `%${nameParts.slice(1).join(' ')}%`);
    } else {
      query = query.or(`first_name.ilike.%${nameParts[0]}%,last_name.ilike.%${nameParts[0]}%`);
    }
    const { data } = await query.limit(1).maybeSingle();
    if (data) {
      console.log('[RESOLVE CLIENT] Found by name:', appointment.client_name, '->', data.id);
      return data.id;
    }
  }

  // 3. Buscar por email
  if (appointment.client_email) {
    const { data } = await supabaseAdmin
      .from('clients').select('id')
      .eq('business_id', businessId)
      .eq('email', appointment.client_email)
      .limit(1).maybeSingle();
    if (data) {
      console.log('[RESOLVE CLIENT] Found by email:', appointment.client_email, '->', data.id);
      return data.id;
    }
  }

  console.log('[RESOLVE CLIENT] Could not resolve client.');
  return null;
}
```

### Backend: Uso de resolveClientId en los endpoints

En ambos endpoints (admin y profesional), **después de hacer el update** del appointment y **antes de la lógica de turnos pagos**:

```typescript
// Resolver client_id si es null
let clientId = data.client_id;
if (!clientId) {
  clientId = await resolveClientId(data, businessId);
}
const professionalId = data.professional_id;

if (clientId && professionalId) {
  // ... lógica de turnos pagos ...
}
```

### Backend: Código de los endpoints

```typescript
// appointments.ts — Importar sin authMiddleware global
export const appointmentsRouter = Router();
// NO usar: appointmentsRouter.use(authMiddleware)
// En su lugar, agregar authMiddleware por ruta individual

// Endpoint profesional (ANTES de /:id para que Express lo matchee primero)
appointmentsRouter.put('/:id/professional-status', async (req: any, res) => {
  try {
    const { status, access_code } = req.body;
    if (!access_code) return res.status(401).json({ error: 'No access_code provided' });

    // Verificar profesional por código
    const { data: pro, error: proErr } = await supabaseAdmin
      .from('professionals')
      .select('id, name, business_id')
      .eq('access_code', access_code)
      .single();
    if (proErr || !pro) return res.status(401).json({ error: 'Invalid professional code' });

    // Update appointment
    const { data, error } = await supabaseAdmin
      .from('appointments')
      .update({ status })
      .eq('id', req.params.id)
      .eq('business_id', pro.business_id)
      .select(`*, service:services(id, name, price), professional:professionals(id, name), 
               client:clients(id, first_name, last_name, paid_appointments)`)
      .single();
    if (error) throw error;

    // Lógica de turnos pagos
    if (status === 'completed') {
      let hasPrepaidTurns = false;
      const clientId = data.client_id;
      const professionalId = data.professional_id;

      if (clientId && professionalId) {
        const { data: cashMovements } = await supabaseAdmin
          .from('cash_movements')
          .select('id, cantidad')
          .eq('client_id', clientId)
          .eq('professional_id', professionalId)
          .gt('cantidad', 0)
          .order('created_at', { ascending: true })
          .limit(1);

        if (cashMovements?.length > 0) {
          hasPrepaidTurns = true;
          const mov = cashMovements[0];
          // Descontar 1 turno
          await supabaseAdmin.from('cash_movements')
            .update({ cantidad: mov.cantidad - 1 }).eq('id', mov.id);
          // Decrementar paid_appointments
          const paidAppts = data.client?.paid_appointments || 0;
          if (paidAppts > 0) {
            await supabaseAdmin.from('clients')
              .update({ paid_appointments: paidAppts - 1 }).eq('id', clientId);
          }
        }
      }

      // Solo crear income si NO tiene turnos pagos
      if (!hasPrepaidTurns && data.service?.price) {
        await supabaseAdmin.from('cash_movements').insert({
          business_id: pro.business_id,
          type: 'income',
          payment_method: req.body.payment_method || 'cash',
          amount: data.service.price,
          description: `${data.service.name} | Profesional: ${data.professional?.name}`,
          professional_id: professionalId,
          appointment_id: data.id,
        });
      }
    }
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint admin (con authMiddleware)
appointmentsRouter.put('/:id', authMiddleware, async (req, res) => {
  // Misma lógica, pero usa req.businessId del middleware
  // ...
});
```

## Puntos Clave / Lecciones Aprendidas

1. **RLS silencioso**: Supabase con RLS no retorna error, retorna `[]`. Siempre verificar con `supabaseAdmin` cuando las queries retornan vacío inexplicablemente.

2. **Orden de rutas Express**: `/:id/professional-status` debe registrarse **ANTES** de `/:id`, de lo contrario Express matchea `/:id` primero.

3. **Autenticación dual**: Admin usa Bearer token (sesión Supabase), profesionales usan access_code (QR, sin sesión).

4. **authMiddleware por ruta**: No usar `router.use(authMiddleware)` global si hay rutas que no necesitan auth. Usar `router.put('/:id', authMiddleware, handler)` por ruta.

5. **Service Worker**: Si cachea archivos viejos, bumpar `CACHE_NAME` en `sw.js`.

6. **Deducción por profesional**: Los turnos pagos son por `client_id + professional_id`. Un cliente puede tener turnos pagos con un profesional pero no con otro.

7. **Descripción de paquetes**: Usar un formato consistente al crear paquetes: `"paquete de turnos pagos | NombreCliente"`.

8. **client_id NULL**: Los turnos creados desde booking público pueden tener `client_id = null` (el cliente escribe nombre/teléfono como texto libre, no selecciona del dropdown). Siempre usar `resolveClientId()` antes de la lógica de turnos pagos.

9. **Formatos de teléfono**: El booking guarda `541112478564` (con código país), la tabla clients guarda `1112478564` (sin código país). Matching por últimos 8 dígitos (`rawPhone.slice(-8)`) resuelve esta diferencia.

10. **Logs de resolución**: Los `console.log('[RESOLVE CLIENT]...')` son clave para debugging en producción. Siempre loguear qué estrategia encontró al cliente.

## Ejemplo de Logs en Producción (Caso Exitoso)

```
[RESOLVE CLIENT] Found by name: Susana Mattia -> 9d10480f-e23a-42ec-a93b-b334c07a51b5
[TURNOS PAGOS] Appointment completed. client_id: 9d10480f... (original: null) professional_id: ebcb33b1...
[TURNOS PAGOS] Query result: [{"id":"0f9b2bcc...","cantidad":2,"description":"paquete de turnos pagos | Susana Mattia"}]
[TURNOS PAGOS] Deducted. Mov ID: 0f9b2bcc... New cantidad: 1
[TURNOS PAGOS] Client paid_appointments decremented from 8 to 7
[TURNOS PAGOS] Skipped cash income - client has prepaid turns
```

## Cómo Testear

```bash
# Test endpoint profesional (sin auth):
curl -X PUT https://TU-URL.railway.app/api/appointments/APPOINTMENT_ID/professional-status \
  -H "Content-Type: application/json" \
  -d '{"status": "completed", "access_code": "ACCESS_CODE_DEL_PROFESIONAL"}'

# Test endpoint admin (con Bearer):
curl -X PUT https://TU-URL.railway.app/api/appointments/APPOINTMENT_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_ACCESS_TOKEN" \
  -d '{"status": "completed", "payment_method": "cash"}'
```

Verificar en los logs de Railway que aparezcan mensajes `[TURNOS PAGOS]` o `[PRO TURNOS PAGOS]`.

## Archivos Modificados

| Archivo | Cambio |
|---------|--------|
| `backend/src/server/routes/appointments.ts` | Nuevo endpoint `professional-status`, mejorado PUT `/:id`, authMiddleware por ruta |
| `src/components/admin/AdminAppointments.jsx` | `handleStatusChange` → `fetch('/api/appointments/:id')` con Bearer |
| `src/components/ProfessionalPanel.jsx` | `handleStatusChange` → `fetch('/api/appointments/:id/professional-status')` con access_code |
| `src/components/admin/AdminClients.jsx` | Descripción de paquetes normalizada a "paquete de turnos pagos" |
| `src/components/admin/AdminCashRegister.jsx` | Validación de turnos pagos solo por client_id + professional_id + cantidad > 0 |
| `public/sw.js` | Cache bumped a v4 |

## Checklist para Implementar en Otra App

1. [ ] Crear `resolveClientId()` helper en el backend (copiar función completa)
2. [ ] Crear endpoint PUT `/:id` con authMiddleware para admin
3. [ ] Crear endpoint PUT `/:id/professional-status` sin authMiddleware (auth por access_code)
4. [ ] Registrar la ruta `/professional-status` ANTES de `/:id` en el router
5. [ ] NO usar `router.use(authMiddleware)` global
6. [ ] En ambos endpoints: resolver client_id con `resolveClientId()` si es null
7. [ ] En ambos endpoints: buscar `cash_movements` con `client_id + professional_id + cantidad > 0`
8. [ ] Si tiene turnos pagos → descontar, decrementar `paid_appointments`, NO crear income
9. [ ] Si NO tiene → crear income en `cash_movements`
10. [ ] Frontend admin: llamar con `fetch + Bearer token`
11. [ ] Frontend profesional: llamar con `fetch + access_code`
12. [ ] Verificar que `supabaseAdmin` usa service role key (bypassa RLS)
13. [ ] Deployar y verificar logs `[RESOLVE CLIENT]` y `[TURNOS PAGOS]`
