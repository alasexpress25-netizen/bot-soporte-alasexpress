# PROMPT: Actualizar TODOS los roles/paneles para Realtime + Pantalla en Reposo

## Problema
Cuando una tablet o celular entra en modo reposo (pantalla apagada), el websocket de Supabase Realtime se desconecta. Al volver a encender la pantalla, los datos quedan desactualizados y no se reciben nuevas comandas/pedidos/notificaciones hasta que el usuario refresca manualmente.

## Solución: 3 capas de protección

Cada componente que usa datos en tiempo real debe implementar estas 3 capas:

### 1. Wake Lock API (evitar que la pantalla se apague)
```jsx
useEffect(() => {
  let wakeLock = null;
  const requestWakeLock = async () => {
    try {
      if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    } catch (e) { console.log('Wake Lock no disponible:', e); }
  };
  requestWakeLock();
  const handleVis = () => { if (document.visibilityState === 'visible') requestWakeLock(); };
  document.addEventListener('visibilitychange', handleVis);
  return () => {
    document.removeEventListener('visibilitychange', handleVis);
    if (wakeLock) wakeLock.release().catch(() => {});
  };
}, []);
```

### 2. Visibility Change (refetch al volver a primer plano)
```jsx
const lastFetchRef = useRef(Date.now());

useEffect(() => {
  const handleVisibility = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastFetchRef.current > 5000) {
      fetchData(); // tu función de fetch principal
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);
  return () => document.removeEventListener('visibilitychange', handleVisibility);
}, [fetchData]);
```

### 3. Polling de respaldo cada 30 segundos
```jsx
useEffect(() => {
  if (!restaurant) return;
  const interval = setInterval(() => { fetchData(); }, 30000);
  return () => clearInterval(interval);
}, [restaurant, fetchData]);
```

### Requisitos técnicos adicionales
- La función `fetchData` debe ser `useCallback` para evitar re-renders infinitos
- Actualizar `lastFetchRef.current = Date.now()` al final de cada fetch exitoso
- Importar `useCallback` y `useRef` de React

---

## Estado actual por componente (YA APLICADO en esta app)

| Componente | Archivo | Realtime WS | Polling 30s | Visibility | Wake Lock |
|---|---|:---:|:---:|:---:|:---:|
| KitchenPanel | `src/components/KitchenPanel.jsx` | ✅ | ✅ | ✅ | ✅ |
| WaiterPanel | `src/components/WaiterPanel.jsx` | ✅ | ✅ | ✅ | ✅ |
| CashierPanel | `src/components/CashierPanel.jsx` | ✅ | ✅ | ✅ | ✅ |
| CashRegister | `src/components/CashRegister.jsx` | ✅ | ✅ | ✅ | — |
| AdminDelivery | `src/components/AdminDelivery.jsx` | ✅ | ✅ | ✅ | ✅ |
| DriverPanel | `src/components/DriverPanel.jsx` | ✅ | ✅ | ✅ | — |

---

## Componentes que NECESITAN estas mejoras en otras apps

### ✅ YA TIENEN Realtime WS pero les FALTA polling + visibility + wake lock:

#### 1. AdminPanel (notificaciones del admin)
**Archivo:** `src/components/AdminPanel.jsx`
**Qué tiene:** Supabase channel para `notifications` table
**Qué falta:**
- Extraer `fetchNotifications` como `useCallback`
- Agregar `lastFetchRef`
- Agregar polling cada 30s
- Agregar visibility change listener
- Agregar Wake Lock
- Importar `useCallback, useRef`

#### 2. ClientView (vista del cliente escaneando QR)
**Archivo:** `src/components/ClientView.jsx`
**Qué tiene:** Supabase channel para `orders` table filtrado por mesa
**Qué falta:**
- Extraer `fetchMyOrders` como `useCallback`
- Agregar `lastFetchRef`
- Agregar polling cada 30s (el cliente tiene el celular y puede bloquearlo)
- Agregar visibility change listener
- NO necesita Wake Lock (es el celular del cliente, no debemos mantener su pantalla encendida)
- Importar `useCallback, useRef`

---

## Ejemplo completo de migración (patrón a seguir)

### ANTES (solo realtime):
```jsx
import React, { useState, useEffect } from 'react';

const MiPanel = ({ restaurant }) => {
  const [data, setData] = useState([]);

  const fetchData = async () => {
    const { data } = await supabase.from('mi_tabla').select('*').eq('restaurant_id', restaurant.id);
    if (data) setData(data);
  };

  useEffect(() => {
    if (!restaurant) return;
    fetchData();
    const channel = supabase
      .channel(`mi_panel_${restaurant.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mi_tabla', filter: `restaurant_id=eq.${restaurant.id}` },
        () => { fetchData(); }
      ).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [restaurant]);
```

### DESPUÉS (realtime + polling + visibility + wake lock):
```jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';

const MiPanel = ({ restaurant }) => {
  const [data, setData] = useState([]);
  const lastFetchRef = useRef(Date.now());

  const fetchData = useCallback(async () => {
    if (!restaurant) return;
    const { data } = await supabase.from('mi_tabla').select('*').eq('restaurant_id', restaurant.id);
    if (data) setData(data);
    lastFetchRef.current = Date.now();
  }, [restaurant]);

  // Realtime subscription
  useEffect(() => {
    if (!restaurant) return;
    fetchData();
    const channel = supabase
      .channel(`mi_panel_${restaurant.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'mi_tabla', filter: `restaurant_id=eq.${restaurant.id}` },
        () => { fetchData(); }
      ).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [restaurant, fetchData]);

  // Polling de respaldo cada 30s
  useEffect(() => {
    if (!restaurant) return;
    const interval = setInterval(() => { fetchData(); }, 30000);
    return () => clearInterval(interval);
  }, [restaurant, fetchData]);

  // Refetch al volver a primer plano
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchRef.current > 5000) {
        fetchData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [fetchData]);

  // Wake Lock (SOLO para paneles de staff, NO para clientes)
  useEffect(() => {
    let wakeLock = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
      } catch (e) { console.log('Wake Lock no disponible:', e); }
    };
    requestWakeLock();
    const handleVis = () => { if (document.visibilityState === 'visible') requestWakeLock(); };
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      document.removeEventListener('visibilitychange', handleVis);
      if (wakeLock) wakeLock.release().catch(() => {});
    };
  }, []);
```

---

## Notas importantes

1. **Wake Lock** solo se aplica a paneles de staff (cocina, mozo, caja, delivery, conductor, admin). NO al ClientView porque es el celular del cliente.
2. **Polling 30s** es una red de seguridad. El 99% del tiempo el realtime funciona. Pero si falla, 30s es el máximo delay.
3. **Visibility change con debounce de 5s** evita fetch dobles si el usuario está cambiando entre apps rápidamente.
4. **useCallback** en fetchData es obligatorio para evitar loops infinitos en los useEffect que dependen de la función.
5. La **API Wake Lock** está soportada en Chrome 84+, Edge 84+, Samsung Internet 14.0+, Opera 70+. No está soportada en Firefox ni Safari < 16.4. Es progresiva: si no está disponible, simplemente no hace nada.
6. En **Android WebView / PWA**, el Wake Lock funciona perfectamente en tablets con Chrome.
