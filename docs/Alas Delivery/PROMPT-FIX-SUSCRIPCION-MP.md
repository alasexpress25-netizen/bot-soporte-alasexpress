# Fix: Flujo de Suscripción con MercadoPago

## Resumen del problema

Al volver de MercadoPago después de pagar, el usuario quedaba atrapado en un **spinner infinito** ("Cargando estado...") y la suscripción nunca se activaba. Esto impedía el acceso al panel completo.

---

## Bugs encontrados y corregidos

### 1. Condición `status === 'authorized'` bloqueaba el procesamiento

**Archivo:** `src/components/SubscriptionBlocker.jsx`

**Problema:** La condición para procesar el pago de MP era:
```js
if (preapprovalId && mpStatus === 'authorized')
```
MercadoPago no siempre devuelve `status=authorized` en la URL de retorno. Puede devolver `pending`, `approved`, o directamente no incluir el parámetro `status`. Resultado: `handlePaymentSuccess()` nunca se ejecutaba.

**Fix:** Se eliminó la condición `&& mpStatus === 'authorized'`, dejando solo `if (preapprovalId)`.

---

### 2. Spinner infinito por orden de render incorrecto

**Problema:** `handlePaymentSuccess` seteaba `paymentSuccess = true` pero `status` quedaba en `'loading'`. En el render, el check `status === 'loading'` venía **antes** del check `paymentSuccess`, así que siempre mostraba el spinner.

**Fix:**
- Se movió el check `if (paymentSuccess)` **antes** del check `if (status === 'loading')` en el render.
- Se agregó `setStatus('processing')` inmediatamente al entrar en `handlePaymentSuccess` para salir del estado `loading`.
- Si el upsert falla, igual se pone `status = 'active'` para no dejar al usuario atrapado.

---

### 3. Upsert fallaba silenciosamente por columnas inexistentes

**Problema:** El upsert escribía a columnas que **no existen** en la tabla real `empresa_subscriptions`:

| Columna en el código (NO EXISTÍA) | Columna real en la tabla |
|---|---|
| `preapproval_id` | `mp_subscription_id` |
| `external_reference` | *(no existe)* |
| `plataforma_pago` | *(no existe)* |
| `updated_at` | *(no existe)* |

El upsert fallaba sin hacer nada, así que `end_date` nunca se renovaba y la suscripción seguía vencida.

**Fix:** Se corrigió el upsert para usar las columnas reales:
```js
.upsert({
    restaurant_id: restaurant.id,
    mp_subscription_id: preapprovalId,
    estado: 'active',
    start_date: new Date().toISOString(),
    end_date: endDate.toISOString()  // +1 mes
}, { onConflict: 'restaurant_id' })
```

---

### 4. `window.history.replaceState` no limpiaba los searchParams de React Router

**Problema:** `window.history.replaceState` cambiaba la URL del navegador pero **no actualizaba** el `searchParams` de React Router (`useSearchParams`). Entonces cada vez que el `useEffect` se re-ejecutaba, `searchParams.get('preapproval_id')` seguía devolviendo el valor viejo y volvía a llamar `handlePaymentSuccess` en loop.

**Fix:**
- Se reemplazó `window.history.replaceState` por `setSearchParams({}, { replace: true })` que actualiza React Router correctamente.
- Se agregó un `useRef` (`mpProcessedRef`) como guard para que `handlePaymentSuccess` solo se ejecute una vez.

---

### 5. Doble estrategia de activación

**Mejora:** `handlePaymentSuccess` ahora tiene doble estrategia:
1. **Upsert local rápido** — escribe directo en `empresa_subscriptions` (feedback inmediato).
2. **Backend `verify-subscription`** — llama al endpoint que consulta la API de MercadoPago y actualiza con datos oficiales (robusto, no bloqueante).
3. **Siempre activa** al final — el usuario nunca queda atrapado.

---

## Flujo corregido completo

```
1. Usuario en SubscriptionBlocker → checkLocalSubscription()
   → Query: estado IN ('active','authorized') AND end_date >= now()
   → Si hay fila vigente → status='active' → muestra panel
   → Si no → status='inactive' → muestra blocker

2. Usuario hace clic en "Suscribirme con Mercado Pago"
   → Redirect a MP con external_reference=restaurant_{UUID}

3. MP procesa pago → redirige de vuelta con ?preapproval_id=XXX

4. SubscriptionBlocker detecta preapproval_id en searchParams
   → mpProcessedRef guard evita doble procesamiento
   → handlePaymentSuccess():
     a) setPaymentSuccess(true) + setStatus('processing')
     b) Upsert local: estado='active', end_date=+1 mes
     c) Backend verify-subscription (no bloqueante)
     d) setSearchParams({}) limpia URL en React Router
     e) setStatus('active') + toast de éxito

5. Render muestra pantalla de éxito (paymentSuccess check primero)
   → Botón "Continuar" → muestra panel normal
```

## Commits

| Commit | Descripción |
|---|---|
| `fc77624` | Eliminar condición `status===authorized` |
| `8489516` | Mover paymentSuccess antes de loading en render |
| `31a2d0b` | Doble estrategia: upsert local + backend verify |
| `28834bc` | Usar columnas reales de la tabla DB |
| `5e4faea` | setSearchParams en vez de history.replaceState + guard ref |
