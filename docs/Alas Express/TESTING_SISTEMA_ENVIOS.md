# ✅ CHECKLIST DE PRUEBAS - SISTEMA DE ENVÍOS

## 📋 Estado de Implementación

### ✅ COMPLETADO:

#### 1. **Backend**
- ✅ MapboxService con 3 métodos:
  - GeocodificarDireccionAsync
  - CalcularRutaAsync
  - OptimizarRutaAsync (TSP)
- ✅ EmpresaDatos (entity, migration, endpoints)
- ✅ EnviosEndpoints (3 endpoints)
- ✅ ShipmentEndpoints_NEW con:
  - POST /api/shipments-new/optimizar-ruta
  - PUT /api/shipments-new/{id}/cambiar-estado
- ✅ Configuración Mapbox en appsettings.json

#### 2. **Frontend**
- ✅ EmpresaDatosService + DatosEmpresa.razor
- ✅ EnviosService + Envios.razor
- ✅ ShipmentService con OptimizarRutaAsync y CambiarEstadoAsync
- ✅ GestionEnvios.razor con:
  - Botón "Optimizar Ruta" (Admin, >1 envío)
  - Botones de estado (Iniciar Viaje, Entregar, Problema)
  - Integración Google Maps y Waze
- ✅ Bultos.razor con agrupación por PedidoId
- ✅ NavMenu actualizado

---

## 🧪 PLAN DE PRUEBAS

### Pre-requisitos:
- ✅ Backend: http://localhost:8080 (PID: 80769)
- ✅ Frontend: http://localhost:8081 (PID: 81016)
- ✅ Usuario Admin: admin@alas.com / admin123
- ✅ Usuario Conductor: conductor1@alas.com / conductor123

---

## 📝 Casos de Prueba

### 1. Configuración Inicial - Datos de Empresa

**Objetivo:** Configurar dirección y coordenadas de la empresa para optimización

**Pasos:**
1. Login como Admin
2. Ir a "Datos Empresa"
3. Completar:
   - Dirección completa
   - Coordenadas (usar geocodificación si está disponible)
   - CUIT, CBU, etc.
4. Guardar

**Resultado esperado:**
- ✅ Datos guardados correctamente
- ✅ Coordenadas válidas (latitud, longitud)

---

### 2. Creación de Pedidos con Direcciones

**Objetivo:** Tener pedidos listos para crear envíos

**Pasos:**
1. Login como Admin
2. Crear 2-3 pedidos diferentes con:
   - Cliente con dirección completa
   - Artículos con fotos
   - Estado: Aprobado
3. Ir a "Bultos" y verificar que se crearon automáticamente

**Resultado esperado:**
- ✅ Bultos agrupados por PedidoId
- ✅ Muestra cliente desde Pedido
- ✅ Separadores negros entre grupos

---

### 3. Planificación de Envíos

**Objetivo:** Crear envíos con geocodificación y cálculo de ruta Mapbox

**Pasos:**
1. Ir a "Envíos"
2. Ver listado de pedidos pendientes de envío
3. Seleccionar un pedido
4. Click "Crear Envío"
5. En el modal:
   - Verificar dirección empresa (origen)
   - Verificar dirección cliente (destino)
   - Seleccionar conductor (opcional)
   - Click "Calcular Ruta y Crear Envío"

**Resultado esperado:**
- ✅ Geocodificación exitosa de ambas direcciones
- ✅ Cálculo de ruta con Mapbox
- ✅ Muestra distancia (km) y tiempo estimado (min)
- ✅ Envío creado con coordenadas
- ✅ Bultos asociados cambian a "EnTransito"

---

### 4. Gestión de Envíos - Vista General

**Objetivo:** Ver envíos agrupados por conductor

**Pasos:**
1. Ir a "Gestión Envíos"
2. Verificar agrupación por conductor
3. Ver información de cada envío:
   - Cliente, dirección
   - Distancia, tiempo
   - Estado (badge con color)
   - Bultos asociados

**Resultado esperado:**
- ✅ Envíos agrupados correctamente
- ✅ Información completa visible
- ✅ Colores según estado:
  - Amarillo: Pending
  - Azul: InTransit
  - Verde: Delivered
  - Rojo: Cancelled

---

### 5. Optimización de Ruta (TSP)

**Objetivo:** Optimizar múltiples envíos para un conductor

**Pre-requisito:** 
- Crear 2+ envíos para el mismo conductor
- Login como Admin

**Pasos:**
1. En "Gestión Envíos"
2. Buscar conductor con 2+ envíos en estado Pending
3. Click "Optimizar Ruta" (botón amarillo en header del conductor)
4. Ver resultado del algoritmo TSP

**Resultado esperado:**
- ✅ Alerta muestra:
  - Mensaje de éxito
  - Distancia total (km)
  - Tiempo total (minutos)
- ✅ Campo OrdenOptimizado actualizado en BD
- ✅ Envíos reordenados en el listado (por orden óptimo)

**Verificación en BD:**
```sql
SELECT Id, DestinationAddress, OrdenOptimizado, DistanciaKm 
FROM Shipments 
WHERE ConductorId = X 
ORDER BY OrdenOptimizado;
```

---

### 6. Cambio de Estado - Iniciar Viaje

**Objetivo:** Cambiar envío de Pending a InTransit

**Pre-requisito:** 
- Envío en estado Pending
- Login como Admin

**Pasos:**
1. En "Gestión Envíos"
2. Buscar envío Pending (badge amarillo)
3. Click "🚚 Iniciar Viaje"
4. Confirmar en el diálogo

**Resultado esperado:**
- ✅ Alerta: "Viaje iniciado correctamente"
- ✅ Estado cambia a InTransit (badge azul)
- ✅ Bultos asociados cambian a "EnTransito"
- ✅ Botón "Iniciar Viaje" desaparece
- ✅ Aparecen botones "Entregar" y "Problema"

**Verificación en BD:**
```sql
SELECT Status FROM Shipments WHERE Id = 'XXX';
SELECT Estado FROM Bultos WHERE ShipmentId = 'XXX';
```

---

### 7. Cambio de Estado - Entregar

**Objetivo:** Marcar envío como entregado

**Pre-requisito:** 
- Envío en estado InTransit
- Login como Conductor o Admin

**Pasos:**
1. En "Gestión Envíos"
2. Buscar envío InTransit (badge azul)
3. Click "✓ Entregar"
4. Confirmar: "¿Marcar como entregado? Esta acción actualizará todos los bultos asociados."

**Resultado esperado:**
- ✅ Alerta: "Envío marcado como entregado. Bultos actualizados."
- ✅ Estado cambia a Delivered (badge verde)
- ✅ Bultos asociados cambian a "Entregado"
- ✅ FechaHoraEntrega registrada en bultos
- ✅ Botones de estado desaparecen

**Verificación en BD:**
```sql
SELECT Status FROM Shipments WHERE Id = 'XXX';
SELECT Estado, FechaHoraEntrega FROM Bultos WHERE ShipmentId = 'XXX';
```

---

### 8. Cambio de Estado - Reportar Problema

**Objetivo:** Cancelar envío por problema

**Pre-requisito:** 
- Envío en estado InTransit
- Login como Conductor o Admin

**Pasos:**
1. En "Gestión Envíos"
2. Buscar envío InTransit
3. Click "✗ Problema"
4. Confirmar: "¿Reportar problema?"
5. Ingresar motivo en prompt: "Cliente no disponible"
6. Confirmar

**Resultado esperado:**
- ✅ Alerta: "Envío cancelado. Bultos marcados como cancelados."
- ✅ Estado cambia a Cancelled (badge rojo)
- ✅ Bultos asociados cambian a "Cancelado"
- ✅ Motivo guardado (verificar en logs o campo si existe)

**Verificación en BD:**
```sql
SELECT Status FROM Shipments WHERE Id = 'XXX';
SELECT Estado FROM Bultos WHERE ShipmentId = 'XXX';
```

---

### 9. Integración Google Maps

**Objetivo:** Abrir navegación en Google Maps

**Pre-requisito:** 
- Envío con coordenadas origen y destino

**Pasos:**
1. En "Gestión Envíos"
2. Buscar envío cualquiera
3. Click botón "Google Maps" (azul)

**Resultado esperado:**
- ✅ Abre nueva pestaña con Google Maps
- ✅ URL contiene coordenadas origen y destino
- ✅ Muestra ruta en modo driving
- ✅ Si no hay coordenadas: alerta "No hay coordenadas disponibles"

---

### 10. Integración Waze

**Objetivo:** Abrir navegación en Waze

**Pre-requisito:** 
- Envío con coordenadas destino

**Pasos:**
1. En "Gestión Envíos"
2. Buscar envío cualquiera
3. Click botón "Waze" (verde)

**Resultado esperado:**
- ✅ Abre Waze (app o web)
- ✅ URL contiene coordenadas destino
- ✅ navigate=yes para inicio automático
- ✅ Si no hay coordenadas: alerta "No hay coordenadas de destino disponibles"

---

### 11. Control de Acceso por Rol

**Objetivo:** Verificar que botones se muestran según rol

**Pasos:**
1. **Como Admin:**
   - ✅ Ve botón "Optimizar Ruta" (si >1 envío)
   - ✅ Ve botón "Iniciar Viaje" (si Pending)
   - ✅ Ve botones "Entregar" y "Problema" (si InTransit)

2. **Como Conductor:**
   - ❌ NO ve botón "Optimizar Ruta"
   - ❌ NO ve botón "Iniciar Viaje"
   - ✅ Ve botones "Entregar" y "Problema" (si InTransit)

---

### 12. Filtrado y Ordenamiento

**Objetivo:** Verificar filtros funcionales

**Pasos:**
1. En "Gestión Envíos"
2. Probar filtro por conductor (dropdown)
3. Toggle "Ordenar por distancia"

**Resultado esperado:**
- ✅ Filtro por conductor funciona
- ✅ Ordenamiento por distancia reordena envíos
- ✅ Sin filtro muestra todos

---

## 🔍 Puntos de Atención

### Errores Comunes a Verificar:

1. **Mapbox API:**
   - ❌ Token inválido → Error 401
   - ❌ Sin coordenadas EmpresaDatos → Error optimización
   - ❌ Dirección no geocodificable → Verificar texto

2. **Estados:**
   - ❌ Cambio de estado sin confirmar → Verificar modal
   - ❌ Bultos no cambian estado → Revisar cascada en endpoint

3. **Permisos:**
   - ❌ Conductor puede optimizar → Ocultar botón
   - ❌ Conductor puede iniciar viaje → Ocultar botón

---

## 📊 Métricas de Éxito

- ✅ 0 errores de compilación
- ✅ 0 errores en consola del navegador
- ✅ 0 errores 500 en backend
- ✅ Todos los flujos completables sin errores
- ✅ Integración Mapbox funcional
- ✅ Cascada de estados correcta
- ✅ Control de acceso por rol correcto

---

## 🚀 Siguiente Fase (Futuro)

1. Mapbox autocomplete en Envios.razor
2. Visualización de ruta en mapa
3. Firma digital en entrega
4. Foto de prueba de entrega
5. Historial de entregas
6. Notificaciones push al cambiar estado
7. Dashboard con métricas de envíos

---

**Última actualización:** 26 Nov 2025
**Servicios:** Backend (80769) + Frontend (81016)
