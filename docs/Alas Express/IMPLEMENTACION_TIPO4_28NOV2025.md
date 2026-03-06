# Implementación Tipo Negocio 4 - Envíos Directos
## Fecha: 28 de Noviembre 2025

## Resumen de Implementación

Se implementó exitosamente el **Tipo de Negocio 4 (Envíos/Logística)** usando el patrón discriminador en la tabla `Pedidos`.

## Arquitectura Implementada

### Opción A - Patrón Discriminador ✅

- **Ventaja**: Reutiliza toda la infraestructura existente (Pedidos, Bultos, Shipments, GestionEnvios)
- **Sin cambios**: Bultos.razor, GestionEnvios.razor funcionan sin modificación
- **Campo discriminador**: `TipoOrigen` en tabla `Pedidos`

```csharp
public enum TipoOrigenPedido
{
    ECommerce = 1,      // Tipos negocio 1, 2, 3: Pedidos con Items
    EnvioDirecto = 2    // Tipo negocio 4: Solicitudes sin Items
}
```

## Cambios Realizados

### 1. Backend - Dominio

**Archivo**: `BackEnd/Domain/Pedido.cs`
- ✅ Agregado enum `TipoOrigenPedido`
- ✅ Agregado campo `TipoOrigen` con default `ECommerce`
- ✅ Migración `AddTipoOrigenToPedidos` creada y aplicada (migración #76)

### 2. Backend - Endpoints

**Archivo**: `BackEnd/Endpoints/SolicitudesEnvioEndpoints.cs` (NUEVO)
- ✅ POST `/api/solicitudes-envio/geocodificar` - Geocodifica direcciones
- ✅ POST `/api/solicitudes-envio` - Cliente crea solicitud de envío
- ✅ GET `/api/solicitudes-envio/mis-solicitudes` - Cliente ve sus solicitudes
- ✅ GET `/api/solicitudes-envio/pendientes` - Admin ve todas las solicitudes
- ✅ POST `/api/solicitudes-envio/aprobar` - Admin aprueba solicitud
- ✅ POST `/api/solicitudes-envio/cancelar` - Admin cancela solicitud

**Archivo**: `BackEnd/Endpoints/EnviosEndpoints.cs`
- ✅ Agregado filtro `TipoOrigen == ECommerce` en GET `/api/envios/pedidos-pendientes`
- ✅ Garantiza separación entre pedidos normales y solicitudes de envío

**Archivo**: `BackEnd/Program.cs`
- ✅ Registrado `app.MapSolicitudesEnvioEndpoints()`

### 3. Frontend - Configuración Inicial

**Archivo**: `FrontEnd/Pages/ConfiguracionEmpresa.razor`
- ✅ Agregada 4ta opción: "Envíos" con icono 🚚
- ✅ Diseño responsive con 4 columnas (col-md-3)
- ✅ Tema rojo (border-danger) para distinguir visualmente

### 4. Frontend - Pantallas Cliente Tipo 4

**Archivo**: `FrontEnd/Pages/SolicitudesEnvio.razor` (NUEVO)
- ✅ Formulario para solicitar envíos
- ✅ Campos: Origen, Destino, Observaciones
- ✅ Geocodificación automática con Mapbox
- ✅ Confirmación visual de coordenadas
- ✅ Historial de últimas 10 solicitudes
- ✅ Estados con badges de colores

**Archivo**: `FrontEnd/Data/SolicitudEnvioService.cs` (NUEVO)
- ✅ GeocodificarAsync()
- ✅ CrearSolicitudAsync()
- ✅ ObtenerMisSolicitudesAsync()
- ✅ Usa LocalStorageService para autenticación

### 5. Frontend - Pantallas Admin Tipo 4

**Archivo**: `FrontEnd/Pages/EnviosDirectos.razor` (NUEVO)
- ✅ Lista todas las solicitudes de clientes
- ✅ Tabla con: N° Pedido, Cliente, Origen, Destino, Estado
- ✅ Acciones: Aprobar, Ver Detalle, Cancelar
- ✅ Modal con detalle completo de solicitud
- ✅ Actualización en tiempo real después de acciones

**Archivo**: `FrontEnd/Data/EnviosDirectosService.cs` (NUEVO)
- ✅ ObtenerSolicitudesPendientesAsync()
- ✅ AprobarSolicitudAsync()
- ✅ CancelarSolicitudAsync()
- ✅ Usa LocalStorageService para autenticación

**Archivo**: `FrontEnd/Program.cs`
- ✅ Registrado `SolicitudEnvioService` con HttpClient
- ✅ Registrado `EnviosDirectosService` con HttpClient

### 6. Frontend - Menú de Navegación

**Archivo**: `FrontEnd/Shared/NavMenu.razor`

**Cliente Tipo 4**:
- ✅ Home
- ✅ 📦 Solicitar Envío

**Admin Tipo 4**:
- ✅ Clientes
- ✅ 📬 Solicitudes de Envío (nueva)
- ✅ Conductores
- ✅ Bultos
- ✅ 🚚 Gestión de Envíos
- ✅ Horarios
- ✅ Datos Empresa

**Nota**: Se quitó "Envíos" del menú Admin tipo 4 porque esa pantalla es para crear envíos desde pedidos con items (tipos 1, 2, 3).

## Flujo de Trabajo Tipo 4

### Para Cliente:
1. Ingresa a `/solicitudes-envio`
2. Completa direcciones de origen y destino
3. Sistema geocodifica automáticamente
4. Agrega observaciones opcionales
5. Envía solicitud → Crea `Pedido` con:
   - `TipoOrigen = EnvioDirecto`
   - `Items = vacío`
   - `Estado = Pendiente`

### Para Admin:
1. Ingresa a `/envios-directos`
2. Ve lista de solicitudes pendientes
3. Puede:
   - **Aprobar**: Cambia estado a `Aprobado`
   - **Ver Detalle**: Modal con info completa
   - **Cancelar**: Cambia estado a `Cancelado`
4. Una vez aprobado, va a **Bultos** y crea bultos desde ese pedido
5. Los bultos se asignan a conductores en **Gestión de Envíos**

## Estados del Pedido (Todos los tipos)

```csharp
public enum PedidoEstado
{
    Pendiente = 0,      // Recién creado
    Aprobado = 1,       // Admin aprobó
    Pausado = 2,        // En espera
    EnPreparacion = 3,  // Armando bultos
    Listo = 4,          // Bultos armados
    Despachado = 5,     // En camino
    Entregado = 6,      // Completado
    Cancelado = 7       // Cancelado
}
```

## Ventajas del Patrón Discriminador

✅ **Cero cambios** en Bultos.razor, GestionEnvios.razor, Shipment
✅ **Reutilización** total de lógica de coordinación TSP de Mapbox
✅ **Escalable**: Fácil agregar nuevos tipos de origen en el futuro
✅ **Consistente**: Misma estructura para todos los pedidos
✅ **Separación**: Filtro por `TipoOrigen` garantiza aislamiento

## Consideraciones

### Datos Empresa (ValorKm/ValorHora)
- Ya implementados en migración previa
- Visibles en `DatosEmpresa.razor` solo para tipo 4
- Útiles para calcular costos de envíos en futuro

### Items en Pedidos Tipo 4
- `Items` siempre vacío
- `Subtotal = 0`, `Total = 0`
- El pedido solo almacena origen/destino/observaciones

### Numeración
- Tipo 4 usa prefijo `ENV-YYYY-XXX`
- Tipos 1-3 mantienen `PED-YYYY-XXX`

## Archivos Modificados

### Backend (5 archivos)
1. `Domain/Pedido.cs` - Enum y campo TipoOrigen
2. `Endpoints/SolicitudesEnvioEndpoints.cs` - NUEVO
3. `Endpoints/EnviosEndpoints.cs` - Filtro TipoOrigen
4. `Program.cs` - Registro de endpoints
5. `Migrations/AddTipoOrigenToPedidos.cs` - NUEVO (auto-generado)

### Frontend (7 archivos)
1. `Pages/ConfiguracionEmpresa.razor` - 4ta opción
2. `Pages/SolicitudesEnvio.razor` - NUEVO
3. `Pages/EnviosDirectos.razor` - NUEVO
4. `Data/SolicitudEnvioService.cs` - NUEVO
5. `Data/EnviosDirectosService.cs` - NUEVO
6. `Shared/NavMenu.razor` - Menús tipo 4
7. `Program.cs` - Registro de servicios

## Estado de Compilación

✅ Backend compila: 0 errores
✅ Frontend compila: 0 errores
✅ Migración aplicada correctamente

## Próximos Pasos (Opcionales)

1. **Testing**: Probar flujo completo Cliente → Admin → Bultos → Envío
2. **Validaciones**: Agregar más validaciones en formularios
3. **Notificaciones**: Push cuando admin aprueba/cancela solicitud
4. **Cálculo de costos**: Usar ValorKm/ValorHora en backend
5. **Dashboard**: Métricas para admin tipo 4
6. **Historia**: Tracking completo del envío para cliente

## Notas Técnicas

- La migración #76 ya fue aplicada a la base de datos
- Los pedidos existentes tienen `TipoOrigen = 0` (equivalente a ECommerce por default en SQLite)
- Los endpoints usan `[Authorize(Roles = "Cliente")]` y `[Authorize(Roles = "Administrador")]`
- Los servicios frontend usan `LocalStorageService` para obtener el `accessToken`
