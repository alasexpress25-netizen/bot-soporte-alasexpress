# 📚 Documentación Completa del Proyecto - Sistema Multi-Tenant
**Fecha:** 26 de Noviembre de 2025  
**Estado:** Producción - Funcionando ✅

---

## 🎯 Visión General del Sistema

Sistema **multi-tenant** que soporta 3 tipos de negocio:
1. **Artículos** (E-commerce)
2. **Servicios** (Salones de belleza, clínicas médicas)
3. **Ambas** (Mix de artículos + servicios)
4. **Envios/Mensajeria** (Implementando) <--- Esto estoy implementado, ya esta casi todo hecho, verificar, conductores, envios (Shipings), bultos, Clientes (Crear presupuesto, viaje), anexar mapbox, en parte ya agregado y agregar distancia, hora de llegada, y todo lo necesario para localizar y crear una buena app de mensajeria y reparto. mapbox-helper.js


### Tecnologías
- **Backend:** ASP.NET Core 9.0 (Minimal APIs)
- **Frontend:** Blazor Server
- **Base de Datos:** SQLite (Entity Framework Core)
- **Mapas:** Mapbox API
- **Notificaciones:** OneSignal (Push Notifications)
- **Almacenamiento:** Google Drive OAuth2

---

## 🏗️ Arquitectura del Sistema

### Backend (`/SampleApp/BackEnd/`)
```
BackEnd/
├── Domain/               # Entidades del dominio
├── Endpoints/            # Minimal APIs
├── Infrastructure/       # DbContext, repositorios
├── Migrations/          # Migraciones EF Core
├── Services/            # Servicios de negocio
└── Program.cs           # Configuración principal
```

### Frontend (`/SampleApp/FrontEnd/`)
```
FrontEnd/
├── Pages/               # Páginas Razor
├── Shared/              # Componentes compartidos
├── Services/            # Servicios cliente
├── Data/                # DTOs y servicios HTTP
└── wwwroot/
    ├── js/              # JavaScript (Mapbox, etc)
    └── css/             # Estilos
```

---

## 📊 Modelo de Datos

### **Empresa** (Multi-tenant principal)
```csharp
public class Empresa
{
    public int Id { get; set; }
    public string Nombre { get; set; }
    public string EmailAdmin { get; set; }
    public string CodigoEmpresa { get; set; }
    public TipoNegocio TipoNegocio { get; set; }
    
    // Configuración SMS (Twilio)
    public string? SmsAccountSid { get; set; }
    public string? SmsAuthToken { get; set; }
    public string? SmsFromNumber { get; set; }
    public bool SmsHabilitado { get; set; }
    
    // Google Drive OAuth
    public string? GoogleDriveRefreshToken { get; set; }
    public DateTime? GoogleDriveFechaAutorizacion { get; set; }
    
    // Configuración Regional ✅ NUEVO
    public string ZonaHoraria { get; set; } = "America/Argentina/Cordoba";
    public string CodigoPais { get; set; } = "AR";
    public string NombrePais { get; set; } = "Argentina";
    
    // Sistema de Tokens Multi-Rol ✅ NUEVO (26/11/2025)
    public string? TokenSeguridad { get; set; }    // Token Admin (XXYYYY formato)
    public string? TokenClientes { get; set; }     // Token Cliente (XX0001)
    public string? TokenProfesionales { get; set; } // Token Profesional (XX0002)
    public string? TokenConductores { get; set; }  // Token Conductor (XX0003)
}

public enum TipoNegocio
{
    Articulos = 1,
    Servicios = 2,
    Ambas = 3
}
```

### **Cliente**
```csharp
public class Cliente
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public string Nombre { get; set; }
    public string Apellido { get; set; }
    public string Email { get; set; }
    public string? Telefono { get; set; }
    public string? Direccion { get; set; }
    public string PasswordHash { get; set; }
    public DateTime FechaRegistro { get; set; }
    public bool Activo { get; set; }
    
    // OneSignal Push Notifications
    public string? OneSignalPlayerId { get; set; }
    public DateTime? OneSignalLastUpdate { get; set; }
}
```

### **Artículo** (E-commerce)
```csharp
public class Articulo
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public string CodigoArticulo { get; set; }
    public string Nombre { get; set; }
    public string? Descripcion { get; set; }
    public decimal Precio { get; set; }
    public int Stock { get; set; }
    public bool Activo { get; set; }
    public bool Visible { get; set; }
    
    // Fotos en Google Drive
    public ICollection<ArticuloFoto> Fotos { get; set; }
}

public class ArticuloFoto
{
    public int Id { get; set; }
    public int ArticuloId { get; set; }
    public string GoogleDriveFileId { get; set; }
    public string NombreArchivo { get; set; }
    public bool EsPrincipal { get; set; }
    public string? MiniaturaBase64 { get; set; }
    public int Orden { get; set; }
}
```

### **Pedido** (E-commerce)
```csharp
public class Pedido
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public string NumeroPedido { get; set; }
    public int ClienteId { get; set; }
    
    // Direcciones con Mapbox
    public string? DireccionOrigenTexto { get; set; }
    public double? LatitudOrigen { get; set; }
    public double? LongitudOrigen { get; set; }
    public string DireccionDestinoTexto { get; set; }
    public double LatitudDestino { get; set; }
    public double LongitudDestino { get; set; }
    
    public DateTime FechaCreacion { get; set; }
    public DateTime? FechaEntregaEstimada { get; set; }
    public PedidoEstado Estado { get; set; }
    
    public decimal Subtotal { get; set; }
    public decimal Descuento { get; set; }
    public decimal Total { get; set; }
    
    public ICollection<PedidoItem> Items { get; set; }
}

public enum PedidoEstado
{
    Pendiente = 0,
    Confirmado = 1,
    EnPreparacion = 2,
    EnCamino = 3,
    Entregado = 4,
    Cancelado = 5
}
```

### **Servicio** (Salones, Clínicas)
```csharp
public class Servicio
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public string Nombre { get; set; }
    public string? Descripcion { get; set; }
    public decimal Precio { get; set; }
    public int DuracionMinutos { get; set; }
    public bool Activo { get; set; }
    
    public ICollection<TurnoServicio> Turnos { get; set; }
}

public class TurnoServicio
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public int ServicioId { get; set; }
    public int ClienteId { get; set; }
    public int? ProfesionalId { get; set; }
    public DateTime FechaHoraInicio { get; set; }
    public DateTime FechaHoraFin { get; set; }
    public TurnoEstado Estado { get; set; }
}
```

### **Conductor** (Logística)
```csharp
public class Conductor
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public string Nombre { get; set; }
    public string Apellido { get; set; }
    public string Email { get; set; }
    public string? Telefono { get; set; }
    public string? NumeroLicencia { get; set; }
    public string PasswordHash { get; set; }
    public bool Activo { get; set; }
}
```

### **Shipment** (Envíos/Logística) ✅ YA EXISTE
```csharp
public class Shipment
{
    public Guid Id { get; set; }
    public int EmpresaId { get; set; }
    public string Sender { get; set; }
    public string Recipient { get; set; }
    public string OriginAddress { get; set; }
    public string DestinationAddress { get; set; }
    public decimal WeightKg { get; set; }
    public ShipmentStatus Status { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    
    // Relación con Conductor
    public int? ConductorId { get; set; }
    public Conductor? Conductor { get; set; }
    
    // Relación con Bultos
    public ICollection<Bulto> Bultos { get; set; }
}

public enum ShipmentStatus
{
    Pending = 0,
    InTransit = 1,
    Delivered = 2,
    Cancelled = 3
}
```

### **Bulto** (Paquetes)
```csharp
public class Bulto
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public int? PedidoId { get; set; }
    public int? ClienteId { get; set; }
    public string CodigoEtiqueta { get; set; } // QR/Código de barras
    
    public string? DestinoNombre { get; set; }
    public string? DestinoDireccion { get; set; }
    public string? DestinoTelefono { get; set; }
    
    public decimal? Peso { get; set; }
    public string? Dimensiones { get; set; }
    public Guid? ViajeId { get; set; }
    public BultoEstado Estado { get; set; }
    
    public DateTime? FechaHoraEntrega { get; set; }
    public string? ReceptorNombre { get; set; }
}

public enum BultoEstado
{
    Preparado = 0,
    EnTransito = 1,
    Entregado = 2,
    Cancelado = 3
}
```

### **HorarioEmpresa** (Disponibilidad)
```csharp
public class HorarioEmpresa
{
    public int Id { get; set; }
    public int EmpresaId { get; set; }
    public DayOfWeek DiaSemana { get; set; }
    public TimeSpan HoraInicio { get; set; }
    public TimeSpan HoraFin { get; set; }
    public bool Activo { get; set; }
}
```

---

## 🔐 Sistema de Autenticación

### Roles
```csharp
public enum Role
{
    Administrador = 1,
    Cliente = 2,
    Conductor = 3,
    Profesional = 4
}
```

### JWT Claims
```csharp
claims = [
    new Claim("EmpresaId", empresaId.ToString()),
    new Claim(ClaimTypes.Email, email),
    new Claim(ClaimTypes.Role, role),
    new Claim(ClaimTypes.NameIdentifier, userId.ToString())
];
```

### Endpoints Públicos
- `/api/auth/login` - Login
- `/api/auth/register-cliente` - Registro de cliente
- `/api/public/articulos` - Catálogo público

### Endpoints Protegidos
Requieren JWT con `[Authorize]`:
- `/api/pedidos` - Gestión de pedidos
- `/api/carrito` - Carrito de compras
- `/api/turnos` - Gestión de turnos
- `/api/conductores` - Solo Administrador
- `/api/articulos` - Solo Administrador (CRUD)

---

## 🛒 Sistema de Carrito (E-commerce)

### Flujo
1. Cliente agrega artículos al carrito
2. Cliente revisa carrito y cantidad
3. Cliente hace checkout:
   - Selecciona dirección de entrega (Mapbox)
   - Opcionalmente: Fecha/hora de entrega deseada ✅ NUEVO
   - Si no selecciona fecha/hora → usa `DateTime.Now` ✅ NUEVO
4. Sistema crea Pedido con estado "Pendiente"
5. Sistema envía notificación push al administrador
6. Administrador procesa el pedido

### Endpoints
- `GET /api/carrito` - Obtener carrito actual
- `POST /api/carrito/agregar` - Agregar artículo
- `PUT /api/carrito/actualizar/{id}` - Cambiar cantidad
- `DELETE /api/carrito/eliminar/{id}` - Quitar artículo
- `DELETE /api/carrito/vaciar` - Vaciar carrito
- `POST /api/carrito/confirmar` - Crear pedido

---

## 📅 Sistema de Turnos (Servicios)

### Flujo
1. Cliente ve servicios disponibles
2. Cliente solicita turno:
   - Selecciona servicio
   - Selecciona profesional (opcional)
   - Selecciona fecha/hora
3. Sistema verifica disponibilidad (horarios de empresa)
4. Sistema crea TurnoServicio
5. Profesional/Admin aprueba o rechaza

### Estados de Turno
```csharp
public enum TurnoEstado
{
    Solicitado = 0,
    Confirmado = 1,
    Cancelado = 2,
    Completado = 3
}
```

---

## 🗺️ Integración con Mapbox

### Implementación
**Archivo:** `/FrontEnd/wwwroot/js/mapbox-helper.js`

### Funciones Principales
```javascript
// Inicializar autocomplete de direcciones
window.inicializarMapbox(inputId, dotnetHelper, codigoPais)

// Buscar direcciones
buscarDireccionMapbox(query, resultsContainer, input, dotnetHelper, codigoPais)

// Seleccionar dirección
seleccionarDireccion(direccion, lat, lng)
```

### Configuración Regional Dinámica ✅ NUEVO
- El país se obtiene de la configuración de la empresa (`Empresa.CodigoPais`)
- Mapbox filtra resultados según el país configurado
- Permite búsquedas multi-país para expansión internacional

### API Endpoint
```
GET /api/configuracion/regional
Response:
{
  "zonaHoraria": "America/Argentina/Cordoba",
  "codigoPais": "AR",
  "nombrePais": "Argentina",
  "fechaHoraActual": "2025-11-25 15:30:00"
}
```

---

## 🌍 Sistema de Configuración Regional ✅ IMPLEMENTADO

### Características
- **Multi-país:** Soporte para AR, BR, CL, UY, MX, CO, US, etc.
- **Multi-zona horaria:** Buenos Aires, São Paulo, México DF, etc.
- **Configuración manual:** Admin configura en `/horarios-empresa`
- **Guardado en BD:** Persistente en tabla `Empresas`
- **Caché inteligente:** 24 horas sin llamadas repetitivas

### Uso en Pedidos
```csharp
// Backend: PedidoEndpoints.cs
var fechaCreacion = request.FechaHoraCliente ?? 
    TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, zonaHoraria);

// Frontend: Carrito.razor
FechaHoraCliente = checkoutModel.FechaEntregaDeseada.HasValue 
    ? fecha.Add(hora) 
    : DateTime.Now;
```

### Países Soportados
```csharp
AR - Argentina
BR - Brasil
CL - Chile
UY - Uruguay
PY - Paraguay
BO - Bolivia
PE - Perú
MX - México
CO - Colombia
US - Estados Unidos
```

### Zonas Horarias Comunes
```
America/Argentina/Buenos_Aires  (UTC-3)
America/Argentina/Cordoba       (UTC-3)
America/Sao_Paulo              (UTC-3)
America/Santiago               (UTC-3/-4)
America/Mexico_City            (UTC-6)
America/Bogota                 (UTC-5)
America/New_York               (UTC-5/-4)
```

### Servicio Global
**Archivo:** `/FrontEnd/Services/ConfiguracionRegionalService.cs`

```csharp
public class ConfiguracionRegionalService
{
    public async Task<ConfiguracionRegional> ObtenerConfiguracionAsync()
    public async Task<string> ObtenerCodigoPaisAsync()
    public async Task<string> ObtenerZonaHorariaAsync()
    public void InvalidarCache()
}
```

---

## 📸 Sistema de Fotos con Google Drive

### Flujo OAuth2
1. Admin va a `/configuracion/google-drive`
2. Click "Autorizar Google Drive"
3. Redirige a Google para autorizar
4. Google redirige a `/api/google-drive/callback`
5. Backend guarda `RefreshToken` en `Empresa`
6. Sistema puede subir fotos automáticamente

### Subida de Fotos
```csharp
// POST /api/articulos/{id}/fotos
// Sube archivo a Google Drive
// Genera miniatura base64
// Guarda en ArticuloFoto
```

### Permisos
- Carpeta: `MaderaCruzDeMalta_Articulos`
- Público: Solo lectura
- Admin: Lectura/Escritura

---

## 📲 Sistema de Notificaciones Push (OneSignal)

### Configuración
**Archivo:** `appsettings.json`
```json
{
  "OneSignal": {
    "AppId": "tu-app-id",
    "RestApiKey": "tu-rest-api-key"
  }
}
```

### Registro de Dispositivo
```javascript
// wwwroot/js/onesignal-init.js
OneSignal.User.addTag("role", "Cliente");
OneSignal.User.addTag("empresaId", empresaId);
```

### Envío de Notificaciones
```csharp
// NotificacionPushService.cs
await NotificarClientePedidoCreadoAsync(clienteId, numeroPedido);
await NotificarLogisticaPedidoNuevoAsync(empresaId, email, cliente, pedidoId);
```

### Tipos de Notificaciones
- Nuevo pedido (a admin/logística)
- Pedido confirmado (a cliente)
- Pedido en camino (a cliente)
- Pedido entregado (a cliente)
- Turno confirmado (a cliente)

---

## 💬 Sistema de SMS (Twilio) - Opcional

### Configuración por Empresa
Cada empresa configura sus propias credenciales Twilio:
```csharp
Empresa.SmsAccountSid = "AC...";
Empresa.SmsAuthToken = "...";
Empresa.SmsFromNumber = "+1234567890";
Empresa.SmsHabilitado = true;
```

### Envío de SMS
```csharp
// SmsService.cs
await EnviarSmsAsync(empresaId, numeroDestino, mensaje);
```

### Casos de Uso
- Confirmación de turno
- Recordatorio de turno
- Código de verificación
- Notificación de pedido

---

## 🔧 Endpoints Backend Completos

### Autenticación
- `POST /api/auth/login`
- `POST /api/auth/register-cliente`
- `POST /api/auth/change-password`

### Artículos
- `GET /api/articulos` (Admin)
- `GET /api/public/articulos` (Público)
- `POST /api/articulos`
- `PUT /api/articulos/{id}`
- `DELETE /api/articulos/{id}`
- `POST /api/articulos/{id}/fotos`
- `DELETE /api/articulos/{id}/fotos/{fotoId}`

### Carrito
- `GET /api/carrito`
- `POST /api/carrito/agregar`
- `PUT /api/carrito/actualizar/{id}`
- `DELETE /api/carrito/eliminar/{id}`
- `DELETE /api/carrito/vaciar`
- `POST /api/carrito/confirmar`

### Pedidos
- `GET /api/pedidos` (Admin - todos)
- `GET /api/pedidos/mis-pedidos` (Cliente - propios)
- `GET /api/pedidos/{id}`
- `PUT /api/pedidos/{id}/estado`

### Servicios
- `GET /api/servicios`
- `POST /api/servicios`
- `PUT /api/servicios/{id}`
- `DELETE /api/servicios/{id}`

### Turnos
- `GET /api/turnos`
- `POST /api/turnos/solicitar`
- `PUT /api/turnos/{id}/estado`
- `DELETE /api/turnos/{id}`

### Conductores
- `GET /api/conductores`
- `POST /api/conductores`
- `PUT /api/conductores/{id}`
- `DELETE /api/conductores/{id}`
- `POST /api/conductores/login`

### Bultos
- `GET /api/bultos`
- `POST /api/bultos`
- `GET /api/bultos/por-pedido/{pedidoId}`
- `PUT /api/bultos/{id}/entregar`
- `GET /api/bultos/qr/{codigo}`

### Horarios
- `GET /api/horarios`
- `POST /api/horarios`
- `PUT /api/horarios/{id}`
- `GET /api/horarios/feriados`
- `POST /api/horarios/feriados`

### Configuración ✅ NUEVO
- `GET /api/configuracion/regional`
- `GET /api/configuracion/regional/publico?empresaId={id}`
- `PUT /api/empresas/configuracion-regional`

### Google Drive
- `GET /api/google-drive/authorize`
- `GET /api/google-drive/callback`
- `GET /api/google-drive/status`

---

## 🎨 Páginas Frontend

### Públicas
- `/` - Home
- `/articulos` - Catálogo público
- `/auth-login` - Login ✅ CON VALIDACIÓN DE TOKENS POR ROL
- `/registro-cliente` - Registro

### Cliente
- `/home` - Dashboard cliente ✅ CON TOKENS VISIBLES (Admin, Cliente, Profesional, Conductor)
- `/mi-carrito` - Carrito de compras ✅ CON FECHA/HORA OPCIONAL
- `/mis-pedidos` - Historial de pedidos
- `/mis-turnos` - Turnos solicitados
- `/notificaciones` - Centro de notificaciones

### Administrador
- `/home` - Dashboard admin ✅ CON TOKENS VISIBLES
- `/articulos-admin` - Gestión de artículos
- `/pedidos-admin` - Gestión de pedidos
- `/clientes` - Gestión de clientes
- `/conductores` - Gestión de conductores ✅ CON PAGINACIÓN Y TABLE-RESPONSIVE
- `/servicios` - Gestión de servicios ✅ CON PAGINACIÓN Y TABLE-RESPONSIVE
- `/turnos` - Gestión de turnos ✅ CON PAGINACIÓN Y TABLE-RESPONSIVE
- `/bultos` - Gestión de bultos ✅ CON PAGINACIÓN Y TABLE-RESPONSIVE
- `/pedidos-servicio` - Gestión pedidos de servicio ✅ CON PAGINACIÓN Y TABLE-RESPONSIVE
- `/profesionales` - Gestión de profesionales ✅ CON PAGINACIÓN Y TABLE-RESPONSIVE
- `/horarios-empresa` - Config horarios + región ✅ CON CONFIG REGIONAL
- `/configuracion/google-drive` - OAuth Google Drive

### Conductor
- `/home` - Dashboard conductor
- `/mis-viajes` - Viajes asignados
- `/escanear-bulto` - Escaneo QR

---

## 🚀 Comandos de Desarrollo

### Backend
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet run --urls "http://localhost:8080"
```

### Frontend
```bash
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet run --urls "http://localhost:8081"
```

### Migraciones
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet ef migrations add NombreMigracion
dotnet ef database update
```

### Ver Base de Datos
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
sqlite3 app.db
.tables
SELECT * FROM Empresas;
.exit
```

---

## 📦 Últimas Implementaciones (25 Nov 2025)

### ✅ Sistema de Configuración Regional Completo
1. **Campos agregados a Empresa:**
   - `ZonaHoraria` (IANA timezone)
   - `CodigoPais` (ISO 3166-1 alpha-2)
   - `NombrePais`

2. **Migración aplicada:**
   ```bash
   20251125175532_AgregarConfiguracionRegionalEmpresa
   ```

3. **Endpoints creados:**
   - `GET /api/configuracion/regional`
   - `PUT /api/empresas/configuracion-regional`

4. **Frontend actualizado:**
   - `/horarios-empresa` con dropdowns de país y zona horaria
   - Hora actual se muestra en zona horaria configurada
   - `ConfiguracionRegionalService` global con caché de 24h

5. **Mapbox dinámico:**
   - `mapbox-helper.js` acepta `codigoPais` como parámetro
   - Búsquedas filtradas por país de la empresa

6. **Fecha/hora en pedidos:**
   - Cliente puede elegir fecha/hora de entrega (opcional)
   - Si no elige → usa `DateTime.Now`
   - Backend usa fecha del dispositivo del cliente
   - Fallback a conversión de zona horaria del servidor

### ✅ Carrito con Fecha/Hora de Entrega
- Campos opcionales: `FechaEntregaDeseada`, `HoraEntregaDeseada`
- Lógica inteligente: usa fecha elegida o `DateTime.Now`
- Tipo correcto: `TimeOnly` para `<input type="time">`

---

## 🎯 Próximos Pasos (Pendiente de Implementar)

### 1. Sistema de Envíos/Logística
**Objetivo:** Permitir que el sistema sea usado por empresas de envíos

**Cambios necesarios:**
1. Agregar `TipoNegocio.Envios = 4` al enum
2. Crear `ShipmentEndpoints.cs` para gestión de envíos
3. Crear página `/gestion-envios` para admin
4. Crear página `/solicitar-envio` para clientes
5. Integrar tracking con mapa en tiempo real
6. Asignar conductores a shipments
7. Estados: Pendiente → En Tránsito → Entregado

**Reutilización:**
- ✅ Ya existe: `Shipment`, `Bulto`, `Conductor`, `ShipmentStatus`
- ✅ Ya existe: Mapbox para rutas
- ✅ Ya existe: OneSignal para notificaciones
- ✅ Ya existe: Sistema multi-tenant

### 2. Mejoras Futuras
- Dashboard con gráficos (pedidos, ventas, turnos)
- Reportes PDF exportables
- Integración con pasarelas de pago (MercadoPago, Stripe)
- Chat en tiempo real (SignalR)
- App móvil (Blazor Hybrid o React Native)
- Escaneo de QR para bultos (cámara del dispositivo)

---

## 🗄️ Archivos de Configuración Importantes

### `/SampleApp/BackEnd/appsettings.json`
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Data Source=app.db"
  },
  "Jwt": {
    "Key": "tu-clave-super-secreta-de-al-menos-32-caracteres",
    "Issuer": "BackEnd",
    "Audience": "FrontEnd"
  },
  "OneSignal": {
    "AppId": "tu-onesignal-app-id",
    "RestApiKey": "tu-onesignal-rest-api-key"
  },
  "Mapbox": {
    "AccessToken": "pk.tu-mapbox-token"
  }
}
```

### `/SampleApp/FrontEnd/wwwroot/js/config.js`
```javascript
const MAPBOX_TOKEN = 'pk.tu-mapbox-token';
```

---

## 🔒 Seguridad Implementada

### Autenticación JWT
- Tokens con expiración de 7 días
- Claims: EmpresaId, Email, Role, UserId
- Validación en cada request protegido

### Multi-Tenant Seguro
- Todos los queries filtran por `EmpresaId`
- Usuario solo ve datos de su empresa
- JWT contiene `EmpresaId` inmutable

### Passwords
- Hashing con BCrypt
- Nunca se guardan en texto plano
- Validación de complejidad

### CORS
- Configurado para frontend en `localhost:8081`
- Producción: ajustar dominios permitidos

---

## 📱 Datos de Prueba

### Empresa
- Nombre: "Maderera Cruz de Malta"
- Email: admin@ejemplo.com
- Código: AUTO-GENERADO
- País: Argentina (AR)
- Zona Horaria: America/Argentina/Cordoba

### Usuario Admin
- Email: admin@ejemplo.com
- Password: [configurar al crear empresa]
- Role: Administrador

### Clientes de Prueba
- Crear via `/registro-cliente`
- Login via `/auth-login`

---

## 🆘 Solución de Problemas Comunes

### Error: "No se puede conectar al backend"
```bash
# Verificar que backend esté corriendo
ps aux | grep dotnet.*BackEnd

# Ver logs
tail -f /tmp/backend.log
```

### Error: "Mapbox no funciona"
1. Verificar token en `config.js`
2. Verificar token en `appsettings.json`
3. Verificar configuración de país en `/horarios-empresa`

### Error: "Notificaciones push no llegan"
1. Verificar OneSignal AppId y RestApiKey
2. Verificar que cliente tenga `OneSignalPlayerId` guardado
3. Ver logs del backend para errores de OneSignal

### Error: "Fotos no se suben"
1. Verificar OAuth de Google Drive en `/configuracion/google-drive`
2. Verificar que `GoogleDriveRefreshToken` esté en `Empresa`
3. Ver logs de errores de Google API

---

## 📈 Estado del Proyecto

### ✅ Completado y Funcionando
- [x] Sistema multi-tenant
- [x] Autenticación JWT con tokens por rol (Admin, Cliente, Profesional, Conductor)
- [x] Gestión de artículos
- [x] Carrito de compras
- [x] Sistema de pedidos
- [x] Gestión de servicios
- [x] Sistema de turnos
- [x] Gestión de conductores
- [x] Gestión de bultos
- [x] Integración Mapbox
- [x] Notificaciones push (OneSignal)
- [x] SMS opcional (Twilio)
- [x] Fotos en Google Drive
- [x] Configuración regional multi-país ✅
- [x] Fecha/hora de entrega opcional ✅
- [x] Zona horaria dinámica ✅
- [x] **Interfaz responsive (Mobile + Desktop)** ✅
- [x] **Menú hamburguesa en mobile con scroll completo** ✅
- [x] **Paginación profesional en 5 páginas** (Bultos, Servicios, Profesionales, PedidosServicio, Turnos) ✅
- [x] **Tablas con scroll horizontal** (table-responsive en todas las páginas) ✅

### 🚧 En Desarrollo
- [ ] Sistema de envíos/logística completo (próximo paso)
- [ ] Endpoints de Shipment
- [ ] Página de gestión de envíos
- [ ] Tracking en tiempo real con Mapbox

### 📋 Pendiente
- [ ] Dashboard con gráficos
- [ ] Reportes exportables
- [ ] Pasarelas de pago
- [ ] App móvil

---

## 🎨 Mejoras UX/UI - 26 de Noviembre 2025

### Sistema de Tokens Multi-Rol
**Formato:** `XXYYYY` donde XX = EmpresaId (padded), YYYY = código rol
- `010001` = Token Cliente de Empresa 1
- `010002` = Token Profesional de Empresa 1
- `010003` = Token Conductor de Empresa 1

**Características:**
- Generación automática en BD para empresas existentes
- Visualización en página `/home` con botones mostrar/ocultar/copiar
- Validación obligatoria en login (sin token no se puede ingresar)
- Backend endpoint: `/api/empresas/validar-token-rol`
- Roles soportados: Cliente, Profesional, Conductor, Admin

### Interfaz Responsive (Mobile + Desktop)

#### NavMenu.razor - Menú Lateral Responsive
**Mobile (≤991px):**
- Menú hamburguesa con ícono de 3 líneas
- Sidebar 85% de ancho (máx 320px)
- Overlay oscuro al abrir menú
- Scroll completo con `padding-bottom: 4rem`
- Scrollbar delgado semi-transparente
- `-webkit-overflow-scrolling: touch` para iOS

**Desktop (≥992px):**
- Sidebar fijo visible siempre
- Ancho: 230px
- Scroll automático con scrollbar personalizado
- `max-height: calc(100vh - 3.5rem)`

**Código Crítico:**
```csharp
// NavMenu.razor - Detección dinámica
protected override async Task OnAfterRenderAsync(bool firstRender)
{
    var currentRole = await LocalStorage.GetItemAsync("userRole");
    if (currentRole != userRole)
    {
        userRole = currentRole;
        StateHasChanged();
    }
    
    var width = await JS.InvokeAsync<int>("eval", "window.innerWidth");
    isMobile = width < 992;
}
```

**Fix Crítico - forceLoad:**
- ❌ ANTES: `Navigation.NavigateTo("/home", forceLoad: true)` → destruía estado Blazor
- ✅ AHORA: `Navigation.NavigateTo("/home", forceLoad: false)` → preserva componentes

**Fix Crítico - Case Sensitivity:**
- ❌ ANTES: `rolResult.Rol.ToLower()` → guardaba "cliente" (lowercase)
- ✅ AHORA: `rolResult.Rol` → mantiene "Cliente" (uppercase) matching NavMenu checks

### Paginación Profesional Bootstrap

**Páginas implementadas:**
1. Bultos.razor
2. Servicios.razor
3. Profesionales.razor
4. PedidosServicio.razor
5. Turnos.razor

**Características:**
- 10 items por página (configurable con `itemsPorPagina`)
- Botones « » (HTML entities `&laquo;` `&raquo;`)
- Indicador central "Página X de Y"
- Estado `disabled` en primera/última página
- Clase `justify-content-center` para centrado
- Aria-label para accesibilidad

**Código:**
```csharp
private int paginaActual = 1;
private int itemsPorPagina = 10;
private int totalPaginas => (int)Math.Ceiling((double)bultosFiltrados.Count() / itemsPorPagina);
private List<Bulto> bultosPaginados => 
    bultosFiltrados.Skip((paginaActual - 1) * itemsPorPagina).Take(itemsPorPagina).ToList();

private void PaginaAnterior()
{
    if (paginaActual > 1) paginaActual--;
}

private void PaginaSiguiente()
{
    if (paginaActual < totalPaginas) paginaActual++;
}
```

**HTML:**
```razor
<nav aria-label="Paginación de bultos" class="mt-4">
    <ul class="pagination justify-content-center mb-0">
        <li class="page-item @(paginaActual == 1 ? "disabled" : "")">
            <a class="page-link" @onclick="PaginaAnterior" @onclick:preventDefault>
                <span aria-hidden="true">&laquo;</span>
            </a>
        </li>
        <li class="page-item disabled">
            <span class="page-link">Página @paginaActual de @totalPaginas</span>
        </li>
        <li class="page-item @(paginaActual >= totalPaginas ? "disabled" : "")">
            <a class="page-link" @onclick="PaginaSiguiente" @onclick:preventDefault>
                <span aria-hidden="true">&raquo;</span>
            </a>
        </li>
    </ul>
</nav>
```

### Tablas con Scroll Horizontal (table-responsive)

**Patrón implementado en 5 páginas:**
```razor
<div class="table-responsive">
    <table class="table table-striped table-hover">
        <thead class="table-dark">
            <tr>
                <th>Columna 1</th>
                <th>Columna 2</th>
                <!-- más columnas -->
            </tr>
        </thead>
        <tbody>
            @foreach (var item in itemsPaginados)
            {
                <tr>
                    <td>@item.Propiedad1</td>
                    <td>@item.Propiedad2</td>
                </tr>
            }
        </tbody>
    </table>
</div>
```

**Características:**
- Bootstrap 5 `table-responsive` para scroll horizontal automático
- `table-hover` para highlighting de filas
- `table-dark` en `<thead>` para headers oscuros consistentes
- Funciona en mobile sin romper layout
- Sincronizado con paginación

### Archivos Modificados (26/11/2025)

**Backend:**
- `Program.cs` (líneas 452-485): Endpoint `/api/empresas/validar-token-rol` - retorna roles uppercase

**Frontend - Core:**
- `Login.razor`: Validación de tokens, fix case sensitivity (línea 183), forceLoad:false
- `AuthRedirector.razor`: Routing por roles, forceLoad:false en todas las navegaciones
- `Home.razor`: Display de 4 tokens con show/hide/copy, cards responsive

**Frontend - Navigation:**
- `NavMenu.razor`: Detección mobile/desktop dinámica, check userRole en cada render
- `NavMenu.razor.css`: Media queries 991px/992px, scroll completo, scrollbar customizado

**Frontend - Páginas con Paginación + Table-Responsive:**
- `Bultos.razor`: Paginación + table-responsive + table-dark headers
- `Servicios.razor`: Paginación + table-responsive + table-dark headers
- `Profesionales.razor`: Paginación + table-responsive + table-dark headers
- `PedidosServicio.razor`: Paginación + table-responsive + table-dark headers
- `Turnos.razor`: Paginación + table-responsive + table-dark headers

### Testing Checklist ✅

- [x] Login con token 010001 (Cliente) muestra menú Cliente correctamente
- [x] Login con token 010002 (Profesional) muestra menú Profesional
- [x] Login con token 010003 (Conductor) muestra menú Conductor
- [x] Menú hamburguesa visible en mobile (<992px)
- [x] Menú se puede scrollear completamente (Horarios, Cerrar Sesión visibles)
- [x] Sidebar fijo visible en desktop (≥992px)
- [x] Paginación funcionando en 5 páginas con « »
- [x] Tablas con scroll horizontal en pantallas estrechas
- [x] Headers oscuros (`table-dark`) en todas las tablas
- [x] Responsive sin errores de layout

---

## 📞 Contacto y Soporte

**Developer:** GitHub Copilot / Claude Sonnet 4.5  
**Fecha última actualización:** 26 de Noviembre de 2025  
**Versión:** 1.0.1

---

**Fin de la documentación** 📚
