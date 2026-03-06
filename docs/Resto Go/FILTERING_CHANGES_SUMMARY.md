# 📋 Resumen de Cambios - Sistema de Filtrado Delivery/Mostrador

## 🎯 Objetivo
Permitir que el administrador configure qué items del menú se muestran en:
- **Delivery** (pedidos a domicilio) 🚗
- **Mostrador** (ventas en local) 🏪

## 📊 Cambios Realizados

### 1️⃣ Base de Datos
| Archivo | Cambio | Descripción |
|---------|--------|-------------|
| `database/migrations/add_show_in_columns.sql` | ✨ Nuevo | Migración para agregar columnas `show_in_delivery` y `show_in_counter` |

**Columnas agregadas a `menu_items`:**
```sql
show_in_delivery BOOLEAN DEFAULT true   -- Mostrar en pedidos delivery
show_in_counter BOOLEAN DEFAULT true    -- Mostrar en mostrador
```

### 2️⃣ Frontend - Administración

| Archivo | Cambio | Descripción |
|---------|--------|-------------|
| `src/components/MenuAdmin.jsx` | 🔄 Actualizado | Agregados checkboxes para editar visibilidad |

**Nuevos campos en diálogo de edición:**
```
Mostrar en:
☑ Delivery 🚗
☑ Mostrador 🏪
```

**Indicadores en lista:**
```
Nombre del Item
Subcategoria • Asignado a: Cocina
✓ Delivery • ✓ Mostrador
```

### 3️⃣ Backend - Filtrado de Delivery

| Archivo | Cambio | Descripción |
|---------|--------|-------------|
| `chat-platform/src/server/repositories/deliveryRepository.ts` | 🔄 Actualizado | `getMenuItems()` filtra por `show_in_delivery = true` |
| `chat-platform/src/server/repositories/deliveryRepository.ts` | ✨ Nuevo | `getMenuItemsForCounter()` - items para mostrador |
| `chat-platform/src/server/repositories/deliveryRepository.ts` | ✨ Nuevo | `getMenuItemsForKitchen()` - todos los items |

**Interfaz actualizada:**
```typescript
interface MenuItem {
    // ...campos existentes...
    show_in_delivery?: boolean;  // ✨ Nuevo
    show_in_counter?: boolean;   // ✨ Nuevo
}
```

### 4️⃣ Frontend - Filtrado en Mostrador/Counter

| Archivo | Cambio | Descripción |
|---------|--------|-------------|
| `src/components/AdminQuickSale.jsx` | 🔄 Actualizado | Filtra por `show_in_counter = true` |
| `src/components/WaiterQuickSale.jsx` | 🔄 Actualizado | Filtra por `show_in_counter = true` |
| `src/components/SalesForm.jsx` | 🔄 Actualizado | Filtra por `show_in_counter = true` |
| `src/components/ClientView.jsx` | 🔄 Actualizado | Filtra por `show_in_counter = true` |

## 🔄 Flujo de Filtrado

```
┌─────────────────────────────────────────────────────────────┐
│                     MENÚ DE ITEMS                           │
└─────────────────────────────────────────────────────────────┘
         │
         ├─ COCINA (Todas las órdenes)
         │  └─ Recibe items de Delivery + Mostrador
         │
         ├─ DELIVERY 🚗
         │  └─ .eq('show_in_delivery', true)
         │
         ├─ MOSTRADOR 🏪
         │  ├─ AdminQuickSale      → .eq('show_in_counter', true)
         │  ├─ WaiterQuickSale     → .eq('show_in_counter', true)
         │  ├─ SalesForm           → .eq('show_in_counter', true)
         │  └─ ClientView          → .eq('show_in_counter', true)
         │
         └─ MOZOS
            └─ Usa mostrador filters (mostrador)
```

## 📝 Datos Existentes

✅ **Compatibilidad hacia atrás garantizada:**
- Todos los items existentes: `show_in_delivery = true` (por defecto)
- Todos los items existentes: `show_in_counter = true` (por defecto)
- Items seguirán funcionando como antes hasta ser editados

## 🎮 Interfaz de Usuario

### Antes (Sin filtrado)
```
Menú Admin
├─ Item 1  (disponible en todos lados)
├─ Item 2  (disponible en todos lados)
└─ Item 3  (disponible en todos lados)
```

### Después (Con filtrado)
```
Menú Admin
├─ Item 1  ✓ Delivery • ✓ Mostrador  (editar)
├─ Item 2  ✗ Delivery • ✓ Mostrador  (editar) ← Solo mostrador
└─ Item 3  ✓ Delivery • ✗ Mostrador  (editar) ← Solo delivery
```

## 🧪 Casos de Uso

### Caso 1: Bebida solo en Mostrador
```
Cerveza Fría
Subcategoría: Bebidas
Asignado a: Mozos
✓ Mostrador 🏪 ✗ Delivery 🚗
```
↓ Resultado:
- ✅ Aparece en AdminQuickSale, WaiterQuickSale, ClientView
- ❌ NO aparece en Delivery

### Caso 2: Pizza solo en Delivery
```
Pizza Muzzarella
Subcategoría: Masas
Asignado a: Cocina
✓ Delivery 🚗 ✗ Mostrador 🏪
```
↓ Resultado:
- ✅ Aparece en Delivery
- ❌ NO aparece en Mostrador
- ✅ La cocina sigue recibiendo ambos pedidos

### Caso 3: Item en Ambos
```
Hamburguesa Premium
Subcategoría: Carnes
Asignado a: Cocina
✓ Delivery 🚗 ✓ Mostrador 🏪
```
↓ Resultado:
- ✅ Aparece en Delivery
- ✅ Aparece en Mostrador
- ✅ La cocina recibe ambos

## 🔍 Verificación Post-Implementación

```bash
# 1. Verifica la migración se ejecutó
SELECT * FROM menu_items LIMIT 1;
# Debe mostrar columnas: show_in_delivery, show_in_counter

# 2. Verifica valores por defecto
SELECT COUNT(*) FROM menu_items WHERE show_in_delivery = true;  -- Todos
SELECT COUNT(*) FROM menu_items WHERE show_in_counter = true;   -- Todos

# 3. Prueba filtrado
SELECT * FROM menu_items 
WHERE show_in_delivery = true AND restaurant_id = '...';
```

## 📁 Archivos Modificados Resumen

```
✨ 1 Archivo Nuevo
   database/migrations/add_show_in_columns.sql

🔄 6 Archivos Actualizados
   src/components/MenuAdmin.jsx
   src/components/AdminQuickSale.jsx
   src/components/WaiterQuickSale.jsx
   src/components/SalesForm.jsx
   src/components/ClientView.jsx
   chat-platform/src/server/repositories/deliveryRepository.ts
```

## 🚀 Próximos Pasos

1. ✅ Ejecutar migración en Supabase
2. ✅ Desplegar cambios de código
3. ✅ Probar en desarrollo
4. ✅ Probar en producción
5. 📝 Comunicar a restaurantes

## 💡 Ventajas

- ✅ Control granular de items por ubicación
- ✅ Sin cambios en lógica de cocina/mazos
- ✅ Compatible con datos existentes
- ✅ Interfaz intuitiva
- ✅ Índices en DB para performance
- ✅ Documentación completa
