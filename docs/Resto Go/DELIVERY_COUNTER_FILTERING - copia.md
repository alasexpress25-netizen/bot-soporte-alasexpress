# Filtrado de Items por Ubicación (Delivery/Mostrador)

## 📋 Resumen de Cambios

Se ha implementado un sistema de filtrado para los items del menú, permitiendo que el administrador controle dónde mostrar cada item:
- **Delivery** 🚗 - Items disponibles solo para pedidos de delivery
- **Mostrador** 🏪 - Items disponibles solo para ventas en mostrador/counter

## 🔧 Cambios Realizados

### 1. **Base de Datos** (Supabase)
- Archivo: [`database/migrations/add_show_in_columns.sql`](database/migrations/add_show_in_columns.sql)
- Se agregaron 2 columnas a la tabla `menu_items`:
  - `show_in_delivery` (BOOLEAN, default: true)
  - `show_in_counter` (BOOLEAN, default: true)
- Se crearon índices para optimizar queries de filtrado

### 2. **Administración del Menú**
- Archivo: [`src/components/MenuAdmin.jsx`](src/components/MenuAdmin.jsx)
- Se agregaron checkboxes en el diálogo de edición para controlar:
  - ✓ Delivery 🚗
  - ✓ Mostrador 🏪
- Ahora muestra indicadores en la lista de items

### 3. **Backend - Repositorio de Delivery**
- Archivo: [`chat-platform/src/server/repositories/deliveryRepository.ts`](chat-platform/src/server/repositories/deliveryRepository.ts)
- Se actualizó `getMenuItems()` para filtrar solo items con `show_in_delivery = true`
- Se agregaron dos nuevas funciones:
  - `getMenuItemsForCounter()` - Items para mostrador
  - `getMenuItemsForKitchen()` - Todos los items

### 4. **Vistas del Cliente** - Filtrado por Mostrador

Se agregó filtrado `show_in_counter = true` en:

- **AdminQuickSale.jsx** - Venta rápida en mostrador
- **WaiterQuickSale.jsx** - Venta rápida para mozos
- **SalesForm.jsx** - Formulario de ventas
- **ClientView.jsx** - Vista de cliente para seleccionar items

### 5. **Delivery** - Filtrado Automático

- **AdminDelivery.jsx** - Ya consulta items de delivery correctamente
- El backend (`deliveryRepository.ts`) filtra automáticamente items con `show_in_delivery = true`

## 🚀 Instrucciones de Implementación

### Paso 1: Ejecutar la Migración en Supabase

1. Ir a Supabase → SQL Editor
2. Crear nueva query
3. Copiar el contenido de [`database/migrations/add_show_in_columns.sql`](database/migrations/add_show_in_columns.sql)
4. Ejecutar

```sql
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS show_in_delivery BOOLEAN DEFAULT true;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS show_in_counter BOOLEAN DEFAULT true;
```

### Paso 2: Desplegar los Cambios

Los cambios en código se aplican automáticamente al desplegar:

```bash
git add .
git commit -m "feat: add location-based menu filtering (delivery/counter)"
git push
```

## 📝 Cómo Usar

### Para el Administrador

1. **Editar un Item del Menú:**
   - Ir a Panel de Administración → Menú
   - Hacer clic en el botón ✏️ de edición
   - En el diálogo, marcar/desmarcar:
     - ✓ Delivery 🚗
     - ✓ Mostrador 🏪
   - Guardar cambios

2. **Resultado en la Lista:**
   - Debajo de cada item verá: `✓ Delivery • ✓ Mostrador`

### Para el Sistema

- **Delivery:** Solo muestra items con `show_in_delivery = true`
- **Mostrador/Counter:** Solo muestra items con `show_in_counter = true`
- **Por defecto:** Todos los items están habilitados en ambos lugares

## 🔄 Datos Existentes

Todos los items existentes en la base de datos:
- Tendrán automáticamente `show_in_delivery = true`
- Tendrán automáticamente `show_in_counter = true`

Esto asegura compatibilidad hacia atrás - los items que ya existen seguirán siendo visibles en ambos lugares hasta que el administrador los modifique.

## 📊 Estructura de Filtrado

```
Menú Items
    ├─ Para Cocina (siempre todos)
    │
    ├─ Para Delivery 🚗
    │   └─ WHERE show_in_delivery = true
    │
    ├─ Para Mostrador 🏪
    │   └─ WHERE show_in_counter = true
    │
    └─ Para Mozos
        └─ WHERE show_in_counter = true (mismo que mostrador)
```

## ✅ Verificación

Para verificar que todo funciona:

1. **En Supabase:**
   - Abre table `menu_items`
   - Verifica que las columnas `show_in_delivery` y `show_in_counter` existan

2. **En la App:**
   - Menu Admin debe mostrar los checkboxes
   - Al editar un item, puedes cambiar estas opciones
   - Los cambios se reflejan inmediatamente

3. **En AdminDelivery:**
   - Solo deben mostrarse items con `show_in_delivery = true`

4. **En Mostrador:**
   - AdminQuickSale, WaiterQuickSale, ClientView, SalesForm
   - Solo deben mostrar items con `show_in_counter = true`

## 🎯 Próximos Pasos (Opcional)

Para mayor control, podrías agregar:
- Configuración por zona/área del restaurante
- Horarios de disponibilidad
- Límites de cantidad
- Promociones específicas por ubicación
