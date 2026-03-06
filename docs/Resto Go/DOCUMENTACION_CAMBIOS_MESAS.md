
# Documentación del Sistema de Gestión de Mesas Activas y Reservas

## 1. RESUMEN EJECUTIVO

### ¿Qué cambió?
Se ha expandido el sistema de gestión de mesas para incluir un ciclo completo de estados (Libre, Ocupada, Reservada) y una interfaz dedicada para la gestión de reservas. Esto reemplaza el sistema binario anterior (Activa/Inactiva).

### ¿Por qué se hizo este cambio?
Para permitir a los restaurantes gestionar reservas anticipadas, tener una visión más clara de la disponibilidad del salón y automatizar el flujo de ocupación desde la toma del pedido.

---

## 2. CAMBIOS EN SUPABASE (Esquema de Base de Datos)

### Tabla: `tables`
Se agregaron columnas para soportar el nuevo flujo.

| Columna | Tipo | Nuevo/Existente | Descripción |
|---------|------|-----------------|-------------|
| `status` | `text` | **Nuevo** | Enum virtual: `'libre'`, `'ocupada'`, `'reservada'`. Reemplaza la lógica de `is_active`. |
| `reserved_by` | `text` | **Nuevo** | Nombre del cliente que hizo la reserva. |
| `reservation_date` | `timestamp` | **Nuevo** | Fecha y hora de la reserva. |
| `is_active` | `boolean` | Existente | Mantenido por compatibilidad, mapea a `status == 'ocupada'`. |

**Migración de Datos:**
Se ejecutó un script para migrar automáticamente el estado `is_active=true` a `status='ocupada'` y `is_active=false` a `status='libre'`.

---

## 3. NUEVOS COMPONENTES

### `ReservationManager.jsx`
Panel administrativo principal para el estado de mesas.
- **Grilla Visual:** Muestra todas las mesas con colores semánticos (Verde=Libre, Rojo=Ocupada, Amarillo=Reservada).
- **Acciones:** Al hacer clic en una mesa, se abre un diálogo que permite:
    - Cambiar estado manualmente.
    - Ingresar datos de reserva (Nombre, Fecha).
    - Liberar mesa.

### `TableStatusBadge.jsx`
Componente visual reutilizable que muestra el estado actual de la mesa con icono y color, además del nombre de la reserva si corresponde. Usado tanto en el Admin Panel como en el Waiter Panel.

### `WaiterTablesView.jsx`
Vista de solo lectura (informativa) para los mozos. Les permite ver qué mesas están reservadas para no sentar clientes allí por error.

---

## 4. ARCHIVOS MODIFICADOS

### `src/components/TablesManager.jsx`
- **Integración:** Ahora incluye pestañas (`Tabs`).
    - **Pestaña Estado:** Renderiza `ReservationManager` para la operación diaria.
    - **Pestaña Configuración:** Mantiene la funcionalidad original de agregar/eliminar mesas estructuralmente.

### `src/components/WaiterPanel.jsx`
- **Nueva Pestaña:** Se agregó la pestaña "Mesas" que renderiza `WaiterTablesView`.
- **Lógica:** Actualizada para contar mesas ocupadas basándose en el nuevo campo `status`.

### `src/components/SalesForm.jsx`
- **Automatización:** Al crear una nueva orden, el sistema ahora actualiza explícitamente el campo `status` a `'ocupada'`, asegurando que el mapa del salón refleje inmediatamente que hay clientes sentados.

### `src/hooks/useTablesSync.js`
- **Actualización:** El hook ahora gestiona los nuevos campos (`status`, `reserved_by`, `reservation_date`) y expone la función `updateTableStatus` para facilitar cambios de estado complejos.

---

## 5. FLUJO DE RESERVAS

1. **Crear Reserva:**
   - El administrador entra a la pestaña "Mesas".
   - Hace clic en una mesa "Libre".
   - Selecciona "Reservar" e ingresa el nombre del cliente y fecha.
   - La mesa pasa a estado amarillo ("Reservada").

2. **Ocupar Mesa:**
   - Cuando el cliente llega, el mozo toma el pedido.
   - Al enviar el pedido (`SalesForm`), la mesa pasa automáticamente a estado "Ocupada" (Rojo).
   - *Alternativa Manual:* El administrador puede hacer clic en la mesa reservada y pulsar "Ocupada" manualmente.

3. **Liberar Mesa:**
   - Tras el cobro (o manualmente desde el panel), la mesa se marca como "Libre" (Verde) para estar disponible de nuevo.
