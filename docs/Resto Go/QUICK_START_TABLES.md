# Guía Rápida: Sistema de Gestión de Mesas

## 🎯 ¿Qué se implementó?

Un sistema completo de mesas con estados (Libre 🟢 / Ocupada 🔴 / Reservada 🟡) que permite:
- Crear y gestionar mesas del restaurante
- Hacer reservas con cliente y horario
- Automatización: mesas se marcan como ocupadas al crear pedidos
- Vista en tiempo real para administrador y mozos

---

## 📦 Archivos Nuevos Creados

```
src/
├── hooks/
│   └── useTablesSync.js                    [Hook de sincronización]
└── components/
    ├── TableStatusBadge.jsx                [Badge visual de estado]
    ├── ReservationManager.jsx              [Panel gestor de reservas]
    ├── WaiterTablesView.jsx                [Vista para mozos]
    └── TablesManager.jsx                   [Gestor completo + tabs]

database/
└── migrations/
    └── add_tables_management.sql           [Crear tabla en Supabase]

IMPLEMENTATION_TABLES_MANAGEMENT.md         [Documentación completa]
```

---

## 🔧 Paso 1: Ejecutar Migración SQL

1. Abre Supabase Dashboard
2. Ve a SQL Editor
3. Copia todo el contenido de: `database/migrations/add_tables_management.sql`
4. Ejecuta el script
5. Verifica que la tabla `tables` aparezca en "Tables"

---

## 🎨 Paso 2: Verificar Archivos Creados

Los siguientes archivos YA EXISTEN en tu proyecto:

- ✅ `src/hooks/useTablesSync.js`
- ✅ `src/components/TableStatusBadge.jsx`
- ✅ `src/components/ReservationManager.jsx`
- ✅ `src/components/WaiterTablesView.jsx`
- ✅ `src/components/TablesManager.jsx`

---

## 🔄 Paso 3: Verificar Cambios en AdminPanel

Abre `src/components/AdminPanel.jsx` y verifica:

```jsx
// En imports (línea ~1-30):
import { Armchair } from 'lucide-react';  // ← Debe estar
import TablesManager from './TablesManager';  // ← Debe estar

// En TabsList (~línea 220):
<TabTrigger value="tables" icon={Armchair} label="Mesas" />  // ← Debe estar

// En TabsContent (~línea 295):
<TabsContent value="tables" className="bg-white p-6 rounded-xl shadow-sm">
  <TablesManager restaurant={restaurant} />
</TabsContent>  // ← Debe estar
```

✅ Si está todo → Siguiente paso  
❌ Si falta algo → Fue actualizado automáticamente, refresca el editor

---

## 🔄 Paso 4: Verificar Cambios en WaiterPanel

Abre `src/components/WaiterPanel.jsx` y verifica:

```jsx
// En imports (~línea 1-10):
import WaiterTablesView from './WaiterTablesView';  // ← Debe estar

// En el grid de botones (~línea 240):
<button onClick={() => setView('table-status')}>
  <Armchair className="w-4 h-4" />
  Estado Mesas
</button>  // ← Debe estar

// En las vistas (~línea 410):
{view === 'table-status' && (
  <div className="p-1 animate-in fade-in">
    <WaiterTablesView restaurant={restaurant} />
  </div>
)}  // ← Debe estar
```

✅ Si está todo → Siguiente paso  
❌ Si falta algo → Fue actualizado automáticamente

---

## 🔄 Paso 5: Verificar Cambios en SalesForm

Abre `src/components/SalesForm.jsx` y busca en `handleSubmit()` (~línea 200):

```jsx
if (error) throw error;

// Actualizar el estado de la mesa a 'ocupada' automáticamente
try {
  const { data: tableData } = await supabase
    .from('tables')
    .select('id')
    .eq('restaurant_id', restaurant.id)
    .eq('table_number', preSelectedTable)
    .single();

  if (tableData) {
    await supabase
      .from('tables')
      .update({ status: 'ocupada', is_active: true })
      .eq('id', tableData.id);
  }
} catch (tableError) {
  console.error("Error updating table status:", tableError);
}

// Create notification
```

✅ Si está → Listo!  
❌ Si falta → Fue actualizado automáticamente

---

## 🧪 Paso 6: Probar en el Navegador

### Para Administrador:

1. Ve a Admin Panel
2. Abre la pestaña **"Mesas"**
3. Deberías ver dos sub-pestañas:
   - ✅ "Estado y Reservas" → Grid de mesas
   - ✅ "Configuración" → Agregar/eliminar mesas

4. Prueba:
   - Haz clic en "Agregar Mesas" → Crea 5 mesas
   - Haz clic en una mesa → Diálogo abierto
   - Ingresa nombre cliente y fecha → Presiona "Guardar Reserva"
   - La mesa debe cambiar a amarillo (Reservada)

### Para Mozo:

1. Entra a WaiterPanel
2. Deberías ver 4 botones de navegación:
   - ✅ Órdenes (actual)
   - ✅ Mesas Asignadas (actual)
   - ✅ **Estado Mesas** ← NUEVO
   - ✅ Venta Rápida (actual)

3. Prueba:
   - Presiona "Estado Mesas"
   - Deberías ver grid de mesas con estados en tiempo real
   - Las mesas reservadas mostrarán en amarillo con nombre cliente

### Crear Orden (Prueba Automatización):

1. Mozo → Selecciona mesa
2. Agrega items a la orden
3. Presiona "Enviar Pedido"
4. Espera 2 segundos
5. Abre "Estado Mesas"
6. La mesa debe estar en ROJO (Ocupada)

✅ Si todo funciona → **¡IMPLEMENTACIÓN EXITOSA!**

---

## 🔧 Troubleshooting

### Problema: "Tabla 'tables' no existe"
**Solución**: Ejecutar migración SQL (Paso 1)

### Problema: Los cambios no aparecen
**Solución**: 
- Limpiar cache: Ctrl+Shift+Delete
- Recargar página: Ctrl+F5
- Reiniciar servidor dev: npm run dev

### Problema: No puedo agregar mesas
**Solución**:
- Verifica que restaurante.id esté cargado
- Abre console (F12) para ver errores
- Revisa que Supabase esté online

### Problema: Mozo no ve cambios en tiempo real
**Solución**:
- Verifica Realtime en Supabase está habilitado
- Recarga página (F5)
- Verifica que dos navegadores tengan abierto WaiterPanel

---

## 📊 Flujos de Uso

### Administrador - Hacer Reserva:
```
Admin Panel → Mesas → Estado y Reservas
→ Click mesa Libre → Agregar nombre y fecha → Guardar
→ Mesa cambia a Amarillo (Reservada)
```

### Mozo - Tomar Pedido:
```
WaiterPanel → Selecciona mesa → Agrega items → Enviar
→ Mesa se marca automáticamente como OCUPADA
→ Mozo verifica en "Estado Mesas" (debe estar Roja)
```

### Admin - Liberar Mesa:
```
Admin Panel → Mesas → Estado y Reservas
→ Click mesa Roja (Ocupada) → Selecciona "Libre"
→ Mesa cambia a Verde (Libre)
```

### Mozo - Verificar Disponibilidad:
```
WaiterPanel → "Estado Mesas"
→ Estadísticas: X Libres | Y Ocupadas | Z Reservadas
→ Evita sentar en Amarillas (Reservadas)
```

---

## 🎯 Próximos Pasos (Opcionales)

- [ ] Personalizar colores de estados
- [ ] Agregar estado "Cerrada" o "Limpiando"
- [ ] Historial de transacciones por mesa
- [ ] Reportes de ocupación
- [ ] Notificaciones cuando se libera mesa reservada
- [ ] QR code para auto-seleccionar mesa desde celular

---

## 📞 Contacto

**Documentación completa**: `IMPLEMENTATION_TABLES_MANAGEMENT.md`

¿Preguntas o errores? Revisa los logs del navegador (F12 → Console)

---

**Status**: ✅ Listo para usar  
**Última actualización**: Feb 4, 2026
