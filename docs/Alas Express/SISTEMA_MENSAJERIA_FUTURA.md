# 🚚 SISTEMA DE MENSAJERÍA Y ENVÍOS - ROADMAP FUTURO

**Fecha de Creación:** 26 de Noviembre de 2025  
**Estado:** Planificado - Próxima Implementación

---

## 🎯 Visión General

Implementar un **nuevo tipo de empresa: Mensajería/Envíos** (TipoNegocio = 4) donde los clientes puedan:
- Solicitar cotizaciones de viajes/fletes
- Ver presupuestos en tiempo real
- Aprobar pedidos de envío
- Hacer tracking en tiempo real

---

## 📋 Funcionalidades Planeadas

### 1. **Sistema de Cotizaciones para Clientes**

**Página:** `/solicitar-cotizacion` (Cliente)

**Características:**
- Formulario con Mapbox para seleccionar:
  - Dirección de origen (autocomplete con dropdown)
  - Dirección de destino (autocomplete con dropdown)
  - Peso aproximado del paquete
  - Dimensiones (opcional)
  - Fecha y hora deseada del envío
  - Observaciones especiales

- Cálculo automático con Mapbox:
  - Distancia en kilómetros
  - Tiempo estimado de viaje
  - **Precio estimado** (basado en tabla de tarifas por km)

- Botones:
  - "Calcular Presupuesto" → muestra preview del costo
  - "Solicitar Envío" → crea PedidoEnvio con estado "PendienteAprobacion"

---

### 2. **Gestión de Solicitudes de Envío (Admin)**

**Página:** `/gestion-solicitudes-envio` (Administrador)

**Características:**
- Tabla responsive con:
  - ID Solicitud
  - Cliente (nombre, teléfono)
  - Origen → Destino
  - Distancia (km)
  - Precio calculado
  - Estado (PendienteAprobacion, Aprobado, Rechazado)
  - Fecha solicitud

- Acciones por fila:
  - **Ver Detalle** → modal con:
    - Mapa mostrando ruta (Mapbox)
    - Información completa del cliente
    - Detalle de paquete (peso, dimensiones)
    - Botón "Abrir en Google Maps"
    - Botón "Abrir en Waze"
  - **Aprobar** → cambia estado a "Aprobado", crea Shipment automáticamente
  - **Rechazar** → cambia estado a "Rechazado", notifica al cliente
  - **Ajustar Precio** → permite cambiar precio antes de aprobar

- Filtros:
  - Por estado (Pendiente, Aprobado, Rechazado)
  - Por fecha
  - Por cliente

---

### 3. **Sistema de Asignación de Conductor**

**Integrado en:** `/gestion-solicitudes-envio`

**Flujo:**
1. Admin aprueba solicitud de envío
2. Sistema crea automáticamente:
   - Shipment con estado "Pending"
   - Bulto asociado (si aplica)
3. Admin asigna conductor:
   - Dropdown con conductores disponibles
   - Muestra vehículo asignado
   - Botón "Asignar Conductor"
4. Sistema:
   - Envía notificación push al conductor
   - Envía notificación push al cliente
   - Cambia estado de Shipment a "InTransit"

---

### 4. **Tracking en Tiempo Real (Cliente)**

**Página:** `/mis-envios` (Cliente)

**Características:**
- Listado de envíos solicitados:
  - ID Envío
  - Origen → Destino
  - Estado (Pendiente, En Tránsito, Entregado)
  - Conductor asignado (nombre, teléfono)
  - Vehículo (patente)
  - Fecha estimada de entrega

- Card expandible por envío:
  - **Mapa en tiempo real** (si está en tránsito)
  - **Timeline de estados:**
    - ✅ Solicitud creada
    - ✅ Aprobada por administrador
    - ✅ Conductor asignado
    - 🚚 En tránsito (ubicación actual)
    - 📦 Entregado
  - Botones:
    - "Ver Ruta en Google Maps"
    - "Ver Ruta en Waze"
    - "Contactar Conductor" (abre WhatsApp o llamada)

---

### 5. **Portal del Conductor (App Móvil Simulada)**

**Página:** `/conductor/mis-viajes` (Conductor)

**Características:**
- Listado de viajes asignados:
  - Origen → Destino
  - Cliente (nombre, teléfono)
  - Distancia y tiempo estimado
  - Estado actual

- Acciones:
  - **Iniciar Viaje** → cambia estado a "InTransit"
  - **Ver Ruta** → abre Google Maps/Waze
  - **Reportar Problema** → notifica a admin
  - **Finalizar Entrega** → marca como "Delivered"
    - Captura firma del receptor (opcional)
    - Captura foto del paquete entregado

---

## 🗄️ Cambios en Base de Datos

### Nueva Tabla: `PedidoEnvio`

```sql
CREATE TABLE PedidosEnvio (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    EmpresaId INTEGER NOT NULL,
    ClienteId INTEGER NOT NULL,
    
    -- Direcciones con Mapbox
    DireccionOrigenTexto TEXT NOT NULL,
    LatitudOrigen REAL NOT NULL,
    LongitudOrigen REAL NOT NULL,
    
    DireccionDestinoTexto TEXT NOT NULL,
    LatitudDestino REAL NOT NULL,
    LongitudDestino REAL NOT NULL,
    
    -- Paquete
    PesoKg REAL,
    Dimensiones TEXT,
    Observaciones TEXT,
    
    -- Cálculos
    DistanciaKm REAL NOT NULL,
    TiempoEstimadoMinutos INTEGER NOT NULL,
    PrecioCalculado REAL NOT NULL,
    PrecioFinal REAL, -- Ajustado por admin
    
    -- Fechas
    FechaHoraSolicitud TEXT NOT NULL,
    FechaHoraDeseada TEXT,
    FechaHoraAprobacion TEXT,
    
    -- Estado
    Estado INTEGER NOT NULL, -- 0=PendienteAprobacion, 1=Aprobado, 2=Rechazado, 3=EnCurso, 4=Finalizado
    
    -- Relación con Shipment (creado al aprobar)
    ShipmentId TEXT,
    
    FOREIGN KEY (EmpresaId) REFERENCES Empresas(Id),
    FOREIGN KEY (ClienteId) REFERENCES Clientes(Id),
    FOREIGN KEY (ShipmentId) REFERENCES Shipments(Id)
);
```

### Nueva Tabla: `TarifasEnvio`

```sql
CREATE TABLE TarifasEnvio (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    EmpresaId INTEGER NOT NULL,
    
    -- Rango de distancia
    DistanciaMinKm REAL NOT NULL,
    DistanciaMaxKm REAL NOT NULL,
    
    -- Precios
    PrecioBase REAL NOT NULL, -- Precio fijo base
    PrecioPorKm REAL NOT NULL, -- Precio adicional por km
    
    -- Fechas
    FechaVigenciaDesde TEXT NOT NULL,
    FechaVigenciaHasta TEXT,
    
    Activo INTEGER DEFAULT 1,
    
    FOREIGN KEY (EmpresaId) REFERENCES Empresas(Id)
);
```

### Agregar a tabla `Empresas`:

```sql
ALTER TABLE Empresas ADD COLUMN TarifaBaseEnvios REAL DEFAULT 500.0;
ALTER TABLE Empresas ADD COLUMN TarifaPorKm REAL DEFAULT 50.0;
```

---

## 📡 Endpoints Necesarios

### Backend - Controladores Nuevos

**`/api/pedidos-envio`** (CRUD completo)
- `POST /api/pedidos-envio/cotizar` - Calcular cotización
- `POST /api/pedidos-envio/solicitar` - Crear solicitud de envío
- `GET /api/pedidos-envio` - Listar (admin)
- `GET /api/pedidos-envio/mis-solicitudes` - Listar propios (cliente)
- `PUT /api/pedidos-envio/{id}/aprobar` - Aprobar y crear Shipment
- `PUT /api/pedidos-envio/{id}/rechazar` - Rechazar solicitud
- `PUT /api/pedidos-envio/{id}/precio` - Ajustar precio (admin)

**`/api/tarifas-envio`** (Gestión de tarifas)
- `GET /api/tarifas-envio` - Listar tarifas vigentes
- `POST /api/tarifas-envio` - Crear nueva tarifa
- `PUT /api/tarifas-envio/{id}` - Actualizar tarifa
- `DELETE /api/tarifas-envio/{id}` - Desactivar tarifa

**`/api/conductor/viajes`** (Portal del conductor)
- `GET /api/conductor/viajes/mis-asignados` - Viajes asignados a conductor
- `PUT /api/conductor/viajes/{id}/iniciar` - Iniciar viaje
- `PUT /api/conductor/viajes/{id}/finalizar` - Finalizar entrega
- `POST /api/conductor/viajes/{id}/reportar-problema` - Reportar incidencia

---

## 🎨 Mockups de Pantallas

### Pantalla de Cotización (Cliente)

```
┌────────────────────────────────────────────────┐
│  📦 Solicitar Envío                            │
├────────────────────────────────────────────────┤
│                                                │
│  Dirección de Origen *                         │
│  [🔍 Buscar dirección...]       [📍 GPS]       │
│  ↓ (Dropdown con resultados Mapbox)           │
│                                                │
│  Dirección de Destino *                        │
│  [🔍 Buscar dirección...]       [📍 GPS]       │
│  ↓ (Dropdown con resultados Mapbox)           │
│                                                │
│  Peso Estimado (kg):  [_____]                  │
│  Dimensiones:         [_____]  (opcional)      │
│                                                │
│  Fecha Deseada:  [___________]   Hora: [____]  │
│                                                │
│  Observaciones:                                │
│  [_______________________________________]     │
│                                                │
│  ┌─────────────────────────────────────────┐  │
│  │ 📊 Presupuesto Estimado                 │  │
│  │                                         │  │
│  │  Distancia:      15.3 km                │  │
│  │  Tiempo:         28 minutos             │  │
│  │  Precio Base:    $500                   │  │
│  │  Precio por Km:  $765 (15.3 x $50)     │  │
│  │  ───────────────────────────────        │  │
│  │  TOTAL:          $1,265                 │  │
│  └─────────────────────────────────────────┘  │
│                                                │
│  [Calcular Presupuesto]  [Solicitar Envío] ✅  │
└────────────────────────────────────────────────┘
```

### Gestión de Solicitudes (Admin)

```
┌──────────────────────────────────────────────────────────────────┐
│  📋 Gestión de Solicitudes de Envío                              │
├──────────────────────────────────────────────────────────────────┤
│  Filtros:  [Estado ▼] [Fecha] [Cliente]          [Buscar...]    │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ID  │ Cliente      │ Origen → Destino      │ Km   │ Precio     │
│  ────┼──────────────┼───────────────────────┼──────┼────────   │
│  1   │ Juan Pérez   │ Colón 123 → San M...  │ 15.3 │ $1,265     │
│      │ 📞 351-123   │                       │      │ [Ver][✅][❌]│
│  ────┼──────────────┼───────────────────────┼──────┼────────   │
│  2   │ María Gómez  │ Av. Vélez → Villa...  │ 23.7 │ $1,685     │
│      │ 📞 351-456   │                       │      │ [Ver][✅][❌]│
│  ────┼──────────────┼───────────────────────┼──────┼────────   │
│                                                                  │
│  « Página 1 de 3 »                                               │
└──────────────────────────────────────────────────────────────────┘
```

### Tracking de Envío (Cliente)

```
┌────────────────────────────────────────────────┐
│  🚚 Mis Envíos                                 │
├────────────────────────────────────────────────┤
│                                                │
│  ┌─────────────────────────────────────────┐  │
│  │ 📦 Envío #E-0001    ✅ EN TRÁNSITO      │  │
│  │                                         │  │
│  │ Origen:   Av. Colón 1234, Córdoba       │  │
│  │ Destino:  San Martín 789, Villa María   │  │
│  │                                         │  │
│  │ 🚗 Conductor: Carlos López              │  │
│  │    📞 351-789-4561                      │  │
│  │    🚐 Vehículo: ABC-123                 │  │
│  │                                         │  │
│  │ [🗺️ Ver en Google Maps] [🚙 Waze]      │  │
│  │ [📞 Contactar Conductor]                │  │
│  │                                         │  │
│  │ ── Timeline ──────────────────          │  │
│  │ ✅ Solicitud creada (10:30)             │  │
│  │ ✅ Aprobada (10:45)                     │  │
│  │ ✅ Conductor asignado (11:00)           │  │
│  │ 🚚 En tránsito (11:15) ← AHORA          │  │
│  │ ⏳ Entrega estimada: 11:45              │  │
│  └─────────────────────────────────────────┘  │
│                                                │
│  ┌─────────────────────────────────────────┐  │
│  │ 📦 Envío #E-0002    ✅ ENTREGADO        │  │
│  │ (detalles colapsados...)                │  │
│  └─────────────────────────────────────────┘  │
└────────────────────────────────────────────────┘
```

---

## 🔄 Flujo Completo del Sistema

### Flujo Cliente → Admin → Conductor → Entrega

```mermaid
graph TD
    A[Cliente solicita cotización] --> B{Mapbox calcula ruta}
    B --> C[Sistema muestra precio estimado]
    C --> D{Cliente acepta?}
    D -->|No| A
    D -->|Sí| E[Crea PedidoEnvio estado Pendiente]
    E --> F[Notificación push a Admin]
    F --> G{Admin revisa solicitud}
    G -->|Rechaza| H[Notifica cliente rechazo]
    G -->|Ajusta precio| I[Modifica PrecioFinal]
    I --> J[Aprueba solicitud]
    G -->|Aprueba directo| J
    J --> K[Crea Shipment automático]
    K --> L[Admin asigna conductor]
    L --> M[Notificación push a Conductor]
    M --> N[Notificación push a Cliente]
    N --> O[Conductor ve viaje en su panel]
    O --> P[Conductor inicia viaje]
    P --> Q[Estado cambia a InTransit]
    Q --> R[Cliente ve tracking en tiempo real]
    R --> S[Conductor llega a destino]
    S --> T[Conductor marca como entregado]
    T --> U[Cliente recibe notificación final]
    U --> V[Sistema guarda evidencia]
```

---

## 🛠️ Tecnologías y Servicios

### Mapbox API
- **Geocoding:** Convertir direcciones en coordenadas
- **Directions:** Calcular rutas óptimas
- **Distance Matrix:** Calcular distancias y tiempos

### OneSignal
- Notificaciones push para:
  - Admin (nueva solicitud)
  - Cliente (aprobación, conductor asignado, en camino, entregado)
  - Conductor (nuevo viaje asignado, cambios en ruta)

### Twilio SMS (Opcional)
- Envío de SMS con código de verificación al recibir
- Alertas críticas (conductor no disponible, retrasos)

### SignalR (Futuro)
- Tracking en tiempo real con WebSockets
- Actualización de ubicación del conductor cada 30 segundos

---

## 📊 Métricas y Reportes

### Dashboard Administrativo
- Total de solicitudes pendientes
- Total de envíos en tránsito
- Total de envíos entregados (hoy/semana/mes)
- Ingresos generados por envíos
- Conductores más activos
- Clientes frecuentes
- Distancia total recorrida
- Mapa de calor de zonas con más envíos

---

## 🔐 Seguridad y Validaciones

### Validaciones del Sistema
- Verificar que origen y destino son diferentes
- Validar que las coordenadas sean válidas
- Evitar solicitudes duplicadas (mismo origen/destino en 5 minutos)
- Verificar disponibilidad de conductores antes de asignar

### Permisos
- **Cliente:** Solo puede ver/crear sus propias solicitudes
- **Admin:** Puede ver/aprobar/rechazar todas las solicitudes
- **Conductor:** Solo puede ver viajes asignados a él

---

## 📅 Cronograma Estimado

### Fase 1: Base de Datos y Backend (2-3 días)
- Crear tablas PedidosEnvio y TarifasEnvio
- Implementar endpoints de cotización
- Integrar cálculos con Mapbox API
- Sistema de aprobación de solicitudes

### Fase 2: Frontend Cliente (2 días)
- Página de cotización con Mapbox
- Página de tracking de envíos
- Notificaciones push

### Fase 3: Frontend Admin (2 días)
- Gestión de solicitudes pendientes
- Asignación de conductores
- Ajuste de precios

### Fase 4: Portal Conductor (1-2 días)
- Lista de viajes asignados
- Inicio/finalización de viajes
- Captura de evidencia

### Fase 5: Testing y Refinamiento (1 día)
- Pruebas end-to-end
- Corrección de bugs
- Optimización de performance

**TOTAL ESTIMADO:** 8-10 días de desarrollo

---

## ✅ Checklist de Implementación

### Backend
- [ ] Crear migración para PedidosEnvio
- [ ] Crear migración para TarifasEnvio
- [ ] Implementar PedidoEnvioEndpoints.cs
- [ ] Implementar TarifaEnvioEndpoints.cs
- [ ] Integrar Mapbox API para cálculos
- [ ] Sistema de notificaciones push mejorado
- [ ] Validaciones de negocio

### Frontend
- [ ] Crear PedidoEnvioService.cs
- [ ] Crear página SolicitarCotizacion.razor
- [ ] Crear página GestionSolicitudesEnvio.razor
- [ ] Crear página MisEnvios.razor
- [ ] Crear página MisViajes.razor (conductor)
- [ ] Integrar Mapbox en formularios
- [ ] Componente de Timeline de estado
- [ ] Botones Waze/Google Maps

### Testing
- [ ] Test de cotización
- [ ] Test de aprobación/rechazo
- [ ] Test de asignación de conductor
- [ ] Test de tracking en tiempo real
- [ ] Test de notificaciones push

---

## 🚀 Próximos Pasos Inmediatos

1. **Terminar sistema actual de envíos** desde pedidos (26/11/2025)
2. **Crear este documento** como referencia futura ✅ (26/11/2025)
3. **Planificar sprint** para sistema de mensajería (próxima semana)
4. **Diseñar mockups detallados** con feedback del usuario
5. **Comenzar desarrollo** siguiendo el roadmap

---

**Fin del Documento** - Sistema Mensajería/Envíos Futuro 🚚
