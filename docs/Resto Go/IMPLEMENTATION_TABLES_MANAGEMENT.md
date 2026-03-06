# Implementación del Sistema de Gestión de Mesas - Restogomax

## 📋 Resumen Ejecutivo

Se ha implementado un sistema completo de gestión de mesas basado en el modelo exitoso de RestoGo. El sistema permite:

✅ **Estados de Mesas**: Libre, Ocupada, Reservada  
✅ **Gestión de Reservas**: Registrar cliente, fecha y hora  
✅ **Automatización**: Mesas se marcan automáticamente como ocupadas al crear pedidos  
✅ **Vista en Tiempo Real**: Para administradores y mozos  
✅ **Sincronización en Vivo**: Cambios reflejados instantáneamente con Supabase Realtime  

---

## 🗄️ Cambios en la Base de Datos

### Tabla: `tables` (Nueva)

**Migración SQL**: `database/migrations/add_tables_management.sql`

#### Columnas:
| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | UUID | ID único (PK) |
| `restaurant_id` | UUID | Referencia al restaurante |
| `table_number` | TEXT | Número/identificador de la mesa (Ej: "1", "A1") |
| `status` | TEXT | Estado actual: `'libre'`, `'ocupada'`, `'reservada'` |
| `reserved_by` | TEXT | Nombre del cliente que reservó |
| `reservation_date` | TIMESTAMPTZ | Fecha y hora de la reserva |
| `is_active` | BOOLEAN | Compatibilidad legacy (true = ocupada) |
| `created_at` | TIMESTAMPTZ | Fecha de creación |
| `updated_at` | TIMESTAMPTZ | Última actualización |

#### Características:
- **Índices optimizados** para queries rápidas
- **Row Level Security (RLS)** habilitado para multi-tenancy
- **Trigger automático** para actualizar `updated_at`
- **Validación CHECK** en `status`
- **UNIQUE constraint** por (restaurant_id, table_number)

---

## 📁 Componentes Nuevos

### 1. **Hook: `useTablesSync`** 
**Archivo**: `src/hooks/useTablesSync.js`

Gestiona la sincronización en tiempo real de mesas del restaurante.

**Funciones principales**:
- `fetchTables()` - Carga mesas del restaurante
- `addTable(tableNumber)` - Agrega una nueva mesa
- `deleteTable(tableId)` - Elimina una mesa
- `updateTableStatus(tableId, status, reservedBy, reservationDate)` - Actualiza estado
- `toggleTableStatus(table)` - Alterna entre libre/ocupada (legacy)

**Suscripciones en tiempo real**:
```javascript
// Escucha cambios de INSERT, UPDATE, DELETE en la tabla 'tables'
// Actualiza automáticamente el estado local
```

---

### 2. **Componente: `TableStatusBadge`**
**Archivo**: `src/components/TableStatusBadge.jsx`

Badge visual reutilizable que muestra el estado de una mesa.

**Props**:
- `status` - Estado: 'libre' | 'ocupada' | 'reservada'
- `reservedBy` - Nombre del cliente (solo para reservadas)
- `className` - CSS adicionales

**Colores**:
- 🟢 Libre - Verde (CheckCircle2)
- 🔴 Ocupada - Rojo (XCircle)
- 🟡 Reservada - Amarillo (Clock)

---

### 3. **Componente: `ReservationManager`**
**Archivo**: `src/components/ReservationManager.jsx`

Panel grid de mesas para administrador. Permite:
- Hacer clic en una mesa para gestionar
- Cambiar estado (Libre → Ocupada → Reservada)
- Ingresar datos de reserva (nombre, fecha/hora)
- Liberar mesa después del pago

**Features**:
- Diálogo modal para editar
- Toast notifications
- Estados visuales claros
- Formulario de reserva integrado

---

### 4. **Componente: `WaiterTablesView`**
**Archivo**: `src/components/WaiterTablesView.jsx`

Vista de **solo lectura** para mozos. Muestra:
- Estado actual del salón en tiempo real
- Estadísticas: Libres | Ocupadas | Reservadas
- Grid visual con colores por estado
- Info del cliente para mesas reservadas

**Propósito**: Evitar que mozos sienten clientes en mesas reservadas

---

### 5. **Componente: `TablesManager`**
**Archivo**: `src/components/TablesManager.jsx`

Gestor completo con **dos pestañas**:

#### Pestaña 1: "Estado y Reservas"
- Renderiza `ReservationManager`
- Para operación diaria del administrador
- Gestión de reservas

#### Pestaña 2: "Configuración"
- Agregar mesas (bulkinsert hasta 100)
- Eliminar mesas
- Ver estado actual
- Campo para número inicial automático

---

## 🔄 Componentes Modificados

### 1. **AdminPanel.jsx**

**Cambios**:
```diff
+ import { Armchair } from 'lucide-react';
+ import TablesManager from './TablesManager';

// En el TabsList, agregar:
+ <TabTrigger value="tables" icon={Armchair} label="Mesas" />

// En TabsContent, agregar:
+ <TabsContent value="tables" className="bg-white p-6 rounded-xl shadow-sm">
+   <TablesManager restaurant={restaurant} />
+ </TabsContent>
```

**Nueva Pestaña**: "Mesas" entre "Cobros" y "Caja"

---

### 2. **WaiterPanel.jsx**

**Cambios**:
```diff
+ import { Armchair } from 'lucide-react';
+ import WaiterTablesView from './WaiterTablesView';

// En el grid de botones de navegación, agregar:
+ <button onClick={() => setView('table-status')}>
+   <Armchair className="w-4 h-4" />
+   Estado Mesas
+ </button>

// En las vistas condicionales, agregar:
+ {view === 'table-status' && (
+   <div className="p-1 animate-in fade-in">
+     <WaiterTablesView restaurant={restaurant} />
+   </div>
+ )}
```

**Nuevo botón de navegación**: "Estado Mesas" (Armchair icon)

---

### 3. **SalesForm.jsx**

**Cambios**:
```diff
// Después de crear la orden exitosamente:
+ // Actualizar el estado de la mesa a 'ocupada' automáticamente
+ try {
+   const { data: tableData } = await supabase
+     .from('tables')
+     .select('id')
+     .eq('restaurant_id', restaurant.id)
+     .eq('table_number', preSelectedTable)
+     .single();
+ 
+   if (tableData) {
+     await supabase
+       .from('tables')
+       .update({ status: 'ocupada', is_active: true })
+       .eq('id', tableData.id);
+   }
+ } catch (tableError) {
+   console.error("Error updating table status:", tableError);
+ }
```

**Automatización**: Al crear una orden, la mesa se marca automáticamente como ocupada

---

## 🔄 Flujo de Operación

### Flujo 1: Administrador Reserva Mesa
```
1. Admin entra a Panel Admin → "Mesas"
2. Hace clic en mesa "Libre"
3. Diálogo: ingresa nombre del cliente y fecha
4. Presiona "Guardar Reserva"
5. Mesa cambia a "Reservada" (Amarillo)
6. Sistema notifica (Toast)
```

### Flujo 2: Mozo Toma Pedido
```
1. Mozo selecciona mesa en SalesForm
2. Crea la orden (agrega items)
3. Presiona "Enviar Pedido"
4. ✅ Orden se registra
5. ✅ Mesa se marca automáticamente como "Ocupada" (Rojo)
6. Mozo puede verificar en "Estado Mesas" del WaiterPanel
```

### Flujo 3: Liberar Mesa
```
1. Tras cobro, Admin entra a "Mesas"
2. Hace clic en mesa "Ocupada"
3. Selecciona "Libre"
4. Mesa vuelve a disponible (Verde)
```

### Flujo 4: Mozo Verifica Disponibilidad
```
1. Mozo entra a WaiterPanel → "Estado Mesas"
2. Ve en tiempo real: Libres | Ocupadas | Reservadas
3. Evita sentar clientes en mesas reservadas
4. Vista se actualiza automáticamente (Realtime)
```

---

## 🎨 Interfaz Visual

### Colores y Estados:
- **🟢 LIBRE** - Verde claro (disponible)
- **🔴 OCUPADA** - Rojo claro (cliente present)
- **🟡 RESERVADA** - Amarillo claro (cliente previsto)

### Responsive Design:
- **Desktop**: Grid de 5 columnas
- **Tablet**: Grid de 4 columnas
- **Mobile**: Grid de 2 columnas

---

## 🔐 Seguridad

### Row Level Security (RLS):
Implementado en la tabla `tables` para garantizar:
- ✅ Usuarios solo ven mesas de su restaurante
- ✅ Usuarios solo insertan en su restaurante
- ✅ Usuarios solo actualizan sus propias mesas
- ✅ Usuarios solo eliminan sus propias mesas

**Query base**: Verifica que `restaurant_id` esté asociado al usuario

---

## 📊 Performance

### Optimizaciones:
1. **Índices en PostgreSQL**:
   - `idx_tables_restaurant_id` - Queries por restaurante
   - `idx_tables_status` - Queries por estado
   - `idx_tables_restaurant_status` - Queries combinadas

2. **Memoización en React**:
   - `useMemo` para groupedMenuItems en SalesForm
   - Renders evitados con dependencias correctas

3. **Realtime Subscriptions**:
   - Suscripción por restaurante (filtro)
   - Cleanup automático al desmontar
   - Debounce de actualizaciones

---

## ✅ Checklist de Instalación

Para implementar en tu ambiente:

- [ ] Ejecutar migración SQL: `add_tables_management.sql`
- [ ] Copiar `src/hooks/useTablesSync.js`
- [ ] Copiar componentes en `src/components/`:
  - [ ] `TableStatusBadge.jsx`
  - [ ] `ReservationManager.jsx`
  - [ ] `WaiterTablesView.jsx`
  - [ ] `TablesManager.jsx`
- [ ] Actualizar `src/components/AdminPanel.jsx`
- [ ] Actualizar `src/components/WaiterPanel.jsx`
- [ ] Actualizar `src/components/SalesForm.jsx`
- [ ] Probar en navegador (F5 para refrescar)
- [ ] Verificar Supabase Realtime está habilitado

---

## 🚀 Próximas Mejoras (Opcionales)

- [ ] Drag & drop para reasignar mozos a mesas
- [ ] QR code para auto-seleccionar mesa
- [ ] Historial de reservas (CRM)
- [ ] Recordatorios automáticos 24h antes
- [ ] Reportes de ocupación por horario
- [ ] Integración con WhatsApp para confirmaciones
- [ ] Cerrar mesas (estado nuevo)

---

## 📞 Soporte

**Errores comunes**:

1. **"Error: tabla 'tables' no existe"**
   → Ejecutar migración SQL primero

2. **"No veo cambios en tiempo real"**
   → Verificar Realtime subscriptions en Supabase está activo
   → Recargar página (F5)

3. **"Mozo no ve Estado Mesas"**
   → Verificar WaiterTablesView está importado correctamente
   → Revisar console para errores

---

**Implementado**: Febrero 4, 2026  
**Estado**: ✅ Completo y Funcional  
**Versión**: 1.0
