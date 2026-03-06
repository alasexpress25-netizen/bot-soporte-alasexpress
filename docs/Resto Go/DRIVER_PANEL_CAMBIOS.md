# PROMPT: Modificar DriverPanel para mostrar pedidos desde "ready_for_packing" y agregar botón "Recoger Pedido"

## Contexto

El DriverPanel (panel del conductor) actualmente solo muestra pedidos con estado `ready_for_pickup` y `out_for_delivery`. Esto es incorrecto porque:

- `ready_for_pickup` es un estado de **retiro en local (takeaway)**, no de delivery
- El conductor necesita ver los pedidos desde que la cocina termina (`ready_for_packing` = "Empaquetando"), para saber que debe acercarse al local
- El conductor necesita un botón "Recoger Pedido" que cambie el estado a `out_for_delivery` cuando retira el pedido del local
- Los pedidos de **retiro en local (takeaway)** NO deben aparecer en el panel del conductor

## Flujo correcto del conductor

```
ready_for_packing (cocina terminó) → conductor ve el pedido en "Listos para retirar"
        ↓ (conductor presiona "Recoger Pedido")
out_for_delivery (en camino) → conductor ve el pedido en "En camino"  
        ↓ (conductor presiona "Entregado")
delivered (entregado) → pedido desaparece del panel
```

## Cambios requeridos en `DriverPanel.jsx`

### 1. Agregar icono `PackageCheck` al import de lucide-react

```jsx
import { Bike, LogOut, MapPin, Phone, CheckCircle, Package, Clock, CreditCard, Banknote, RefreshCw, PackageCheck } from 'lucide-react';
```

### 2. En la función `fetchData` (o `fetchOrders`): cambiar el filtro de estados

Cambiar:
```jsx
.in('status', ['ready_for_pickup', 'out_for_delivery'])
```

Por:
```jsx
.in('status', ['ready_for_packing', 'out_for_delivery'])
```

Y después de obtener los datos, filtrar para excluir pedidos takeaway:

```jsx
if (ordersError) throw ordersError;

// Solo mostrar pedidos de delivery, NO retiro en local (takeaway)
const deliveryOnly = (ordersData || []).filter(o => 
  !o.order_mode?.includes('takeaway')
);
```

Usar `deliveryOnly` en lugar de `ordersData` al setear el estado.

### 3. En la suscripción realtime: cambiar los estados y filtrar takeaway

```jsx
// Ignorar pedidos de retiro en local (takeaway)
const isTakeaway = payload.new?.order_mode?.includes('takeaway');
if (payload.eventType === 'INSERT') {
  if (!isTakeaway && ['ready_for_packing', 'out_for_delivery'].includes(payload.new.status)) {
    setOrders(prev => [payload.new, ...prev]);
  }
} else if (payload.eventType === 'UPDATE') {
  if (!isTakeaway && ['ready_for_packing', 'out_for_delivery'].includes(payload.new.status)) {
    setOrders(prev => prev.map(o => o.id === payload.new.id ? payload.new : o));
  } else {
    setOrders(prev => prev.filter(o => o.id !== payload.new.id));
  }
}
```

### 4. Agregar función `markAsPickedUp` (antes de `markAsDelivered`)

```jsx
// Mark order as picked up from restaurant (ready_for_packing -> out_for_delivery)
const markAsPickedUp = async (order) => {
  try {
    const { error } = await supabase
      .from('delivery_orders')
      .update({ status: 'out_for_delivery' })
      .eq('id', order.id);

    if (error) throw error;

    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: 'out_for_delivery' } : o));
    toast({ title: '🚀', description: t('driver_picked_up') || 'Pedido recogido, en camino' });
  } catch (err) {
    console.error('Error marking picked up:', err);
    toast({ variant: 'destructive', title: t('error'), description: err.message });
  }
};
```

### 5. Cambiar el contador de stats

Cambiar:
```jsx
const readyCount = orders.filter(o => o.status === 'ready_for_pickup').length;
```

Por:
```jsx
const readyCount = orders.filter(o => o.status === 'ready_for_packing').length;
```

### 6. Actualizar el badge de estado

Cambiar:
```jsx
if (status === 'ready_for_pickup') {
  return { label: t('driver_ready_pickup'), color: '...', icon: Package };
}
```

Por:
```jsx
if (status === 'ready_for_packing') {
  return { label: t('driver_ready_pickup') || 'Listo para Retirar', color: 'bg-amber-100 text-amber-700', icon: PackageCheck };
}
```

### 7. Botón condicional según estado del pedido

Reemplazar el botón fijo de "Entregado" por lógica condicional:

```jsx
{order.status === 'ready_for_packing' ? (
  <Button
    className="flex-1 gap-2 bg-blue-600 hover:bg-blue-700 text-white"
    onClick={() => markAsPickedUp(order)}
  >
    <Package className="w-4 h-4" />
    {t('driver_pick_up') || 'Recoger Pedido'}
  </Button>
) : (
  <Button
    className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
    onClick={() => markAsDelivered(order)}
  >
    <CheckCircle className="w-4 h-4" />
    {t('delivered') || 'Entregado'}
  </Button>
)}
```

## Resumen visual del cambio

| Estado | Card | Acción del conductor |
|---|---|---|
| `ready_for_packing` | "Listos para retirar" | Botón azul **"Recoger Pedido"** → pasa a `out_for_delivery` |
| `out_for_delivery` | "En camino" | Botón verde **"Entregado"** → pasa a `delivered` |

## Claves de traducción necesarias (si no existen)

- `driver_picked_up` → "Pedido recogido, en camino"
- `driver_pick_up` → "Recoger Pedido"
