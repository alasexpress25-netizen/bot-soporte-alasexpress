# 🚀 ROADMAP COMPLETO - Sistema de Turnos + Notificaciones Push + Billing

## 📋 TABLA DE CONTENIDOS
1. [Fase 1: Notificaciones Push](#fase-1-notificaciones-push)
2. [Fase 2: Sistema de Billing](#fase-2-sistema-de-billing)
3. [Fase 3: Marketing y Distribución](#fase-3-marketing-y-distribucion)
4. [Anexo Técnico](#anexo-tecnico)

---

## 📱 FASE 1: NOTIFICACIONES PUSH (PRIORIDAD MÁXIMA)

### ✅ DECISIÓN ESTRATÉGICA
- **Eliminado**: Twilio SMS (costos variables, dependencia externa)
- **Elegido**: Push Notifications con OneSignal (GRATIS hasta 10K usuarios)
- **Distribución**: PWA desde tu web (sin Google Play, sin trabas)

### 🎯 Objetivo
Cliente instala mini-app de notificaciones que:
- 🔔 Recibe notificaciones push instantáneas de turnos
- ⚡ Se comunica con backend principal
- 📲 Pide permisos: Internet + Notificaciones
- 🎨 Interfaz minimalista (solo notificaciones)

---

### 🛠️ IMPLEMENTACIÓN BACKEND (1 día)

#### 1️⃣ Instalar OneSignal SDK
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet add package OneSignal.CSharp.SDK --version 1.0.0
```

#### 2️⃣ Nueva Tabla en BD
```csharp
// Domain/ClienteNotificacion.cs
public class ClienteNotificacion
{
    public int Id { get; set; }
    public int ClienteId { get; set; }
    public Cliente Cliente { get; set; } = null!;
    
    public string OneSignalPlayerId { get; set; } = ""; // ID único del dispositivo
    public string Dispositivo { get; set; } = ""; // "Android", "iOS", "Web"
    public bool Habilitado { get; set; } = true;
    
    public DateTime FechaRegistro { get; set; } = DateTime.Now;
    public DateTime? UltimaNotificacion { get; set; }
}
```

#### 3️⃣ Migración
```bash
dotnet ef migrations add AddClienteNotificaciones
dotnet ef database update
```

#### 4️⃣ Servicio de Push Notifications
```csharp
// Services/NotificationPushService.cs
using OneSignal.CSharp.SDK;
using OneSignal.CSharp.SDK.Resources;
using OneSignal.CSharp.SDK.Resources.Notifications;

public class NotificationPushService
{
    private readonly OneSignalClient _oneSignalClient;
    private readonly AppDbContext _db;
    private readonly ILogger<NotificationPushService> _logger;
    private readonly string _appId;

    public NotificationPushService(
        IConfiguration config, 
        AppDbContext db,
        ILogger<NotificationPushService> logger)
    {
        _db = db;
        _logger = logger;
        _appId = config["OneSignal:AppId"] ?? "";
        var restApiKey = config["OneSignal:RestApiKey"] ?? "";
        
        _oneSignalClient = new OneSignalClient(restApiKey);
    }

    /// <summary>
    /// Registrar dispositivo del cliente
    /// </summary>
    public async Task<bool> RegistrarDispositivoAsync(
        int clienteId, 
        string playerId, 
        string dispositivo)
    {
        try
        {
            // Verificar si ya existe
            var existente = await _db.ClienteNotificaciones
                .FirstOrDefaultAsync(x => 
                    x.ClienteId == clienteId && 
                    x.OneSignalPlayerId == playerId);

            if (existente != null)
            {
                _logger.LogInformation("Dispositivo ya registrado: {PlayerId}", playerId);
                return true;
            }

            // Crear nuevo registro
            var notificacion = new ClienteNotificacion
            {
                ClienteId = clienteId,
                OneSignalPlayerId = playerId,
                Dispositivo = dispositivo,
                Habilitado = true,
                FechaRegistro = DateTime.Now
            };

            _db.ClienteNotificaciones.Add(notificacion);
            await _db.SaveChangesAsync();

            _logger.LogInformation(
                "Dispositivo registrado: Cliente {ClienteId}, PlayerId {PlayerId}", 
                clienteId, 
                playerId);

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al registrar dispositivo");
            return false;
        }
    }

    /// <summary>
    /// Desregistrar dispositivo (cuando desinstala app)
    /// </summary>
    public async Task<bool> DesregistrarDispositivoAsync(string playerId)
    {
        try
        {
            var notificacion = await _db.ClienteNotificaciones
                .FirstOrDefaultAsync(x => x.OneSignalPlayerId == playerId);

            if (notificacion != null)
            {
                _db.ClienteNotificaciones.Remove(notificacion);
                await _db.SaveChangesAsync();
                
                _logger.LogInformation("Dispositivo desregistrado: {PlayerId}", playerId);
            }

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al desregistrar dispositivo");
            return false;
        }
    }

    /// <summary>
    /// Enviar notificación: Turno confirmado
    /// </summary>
    public async Task<bool> EnviarTurnoConfirmadoAsync(
        int clienteId, 
        string clienteNombre,
        string servicio, 
        DateTime fechaHora,
        int turnoId)
    {
        try
        {
            var dispositivos = await _db.ClienteNotificaciones
                .Where(x => x.ClienteId == clienteId && x.Habilitado)
                .ToListAsync();

            if (!dispositivos.Any())
            {
                _logger.LogWarning("Cliente {ClienteId} sin dispositivos registrados", clienteId);
                return false;
            }

            var playerIds = dispositivos.Select(d => d.OneSignalPlayerId).ToList();

            var notification = new NotificationCreateBody
            {
                AppId = _appId,
                IncludePlayerIds = playerIds,
                Headings = new StringMap { En = "✅ Turno Confirmado" },
                Contents = new StringMap 
                { 
                    En = $"Hola {clienteNombre}!\n{servicio}\n{fechaHora:dd/MM/yyyy HH:mm}hs" 
                },
                Data = new Dictionary<string, object>
                {
                    { "tipo", "turno_confirmado" },
                    { "turnoId", turnoId },
                    { "fechaHora", fechaHora.ToString("o") }
                },
                SmallIcon = "ic_notification",
                LargeIcon = "ic_launcher",
                AndroidChannelId = "turnos",
                Priority = 10
            };

            var response = await _oneSignalClient.CreateNotificationAsync(notification);

            // Actualizar última notificación
            foreach (var dispositivo in dispositivos)
            {
                dispositivo.UltimaNotificacion = DateTime.Now;
            }
            await _db.SaveChangesAsync();

            _logger.LogInformation(
                "Push enviado: Cliente {ClienteId}, {Count} dispositivos", 
                clienteId, 
                dispositivos.Count);

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al enviar notificación de turno confirmado");
            return false;
        }
    }

    /// <summary>
    /// Enviar notificación: Turno cancelado
    /// </summary>
    public async Task<bool> EnviarTurnoCanceladoAsync(
        int clienteId,
        string clienteNombre, 
        DateTime fechaHora,
        int turnoId)
    {
        try
        {
            var dispositivos = await _db.ClienteNotificaciones
                .Where(x => x.ClienteId == clienteId && x.Habilitado)
                .ToListAsync();

            if (!dispositivos.Any()) return false;

            var playerIds = dispositivos.Select(d => d.OneSignalPlayerId).ToList();

            var notification = new NotificationCreateBody
            {
                AppId = _appId,
                IncludePlayerIds = playerIds,
                Headings = new StringMap { En = "❌ Turno Cancelado" },
                Contents = new StringMap 
                { 
                    En = $"Hola {clienteNombre},\nTu turno del {fechaHora:dd/MM/yyyy HH:mm}hs ha sido cancelado." 
                },
                Data = new Dictionary<string, object>
                {
                    { "tipo", "turno_cancelado" },
                    { "turnoId", turnoId },
                    { "fechaHora", fechaHora.ToString("o") }
                },
                AndroidChannelId = "turnos",
                Priority = 10
            };

            await _oneSignalClient.CreateNotificationAsync(notification);

            foreach (var dispositivo in dispositivos)
            {
                dispositivo.UltimaNotificacion = DateTime.Now;
            }
            await _db.SaveChangesAsync();

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al enviar notificación de turno cancelado");
            return false;
        }
    }

    /// <summary>
    /// Enviar notificación: Recordatorio 24hs antes
    /// </summary>
    public async Task<bool> EnviarRecordatorioAsync(
        int clienteId,
        string clienteNombre,
        string servicio,
        DateTime fechaHora,
        int turnoId)
    {
        try
        {
            var dispositivos = await _db.ClienteNotificaciones
                .Where(x => x.ClienteId == clienteId && x.Habilitado)
                .ToListAsync();

            if (!dispositivos.Any()) return false;

            var playerIds = dispositivos.Select(d => d.OneSignalPlayerId).ToList();

            var notification = new NotificationCreateBody
            {
                AppId = _appId,
                IncludePlayerIds = playerIds,
                Headings = new StringMap { En = "🔔 Recordatorio de Turno" },
                Contents = new StringMap 
                { 
                    En = $"Hola {clienteNombre}!\nMañana a las {fechaHora:HH:mm}hs tienes turno para {servicio}" 
                },
                Data = new Dictionary<string, object>
                {
                    { "tipo", "recordatorio" },
                    { "turnoId", turnoId },
                    { "fechaHora", fechaHora.ToString("o") }
                },
                AndroidChannelId = "turnos",
                Priority = 5
            };

            await _oneSignalClient.CreateNotificationAsync(notification);

            foreach (var dispositivo in dispositivos)
            {
                dispositivo.UltimaNotificacion = DateTime.Now;
            }
            await _db.SaveChangesAsync();

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al enviar recordatorio");
            return false;
        }
    }

    /// <summary>
    /// Toggle habilitar/deshabilitar notificaciones
    /// </summary>
    public async Task<bool> ToggleNotificacionesAsync(int clienteId, bool habilitado)
    {
        try
        {
            var dispositivos = await _db.ClienteNotificaciones
                .Where(x => x.ClienteId == clienteId)
                .ToListAsync();

            foreach (var dispositivo in dispositivos)
            {
                dispositivo.Habilitado = habilitado;
            }

            await _db.SaveChangesAsync();
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error al toggle notificaciones");
            return false;
        }
    }
}
```

#### 5️⃣ Endpoints para Push
```csharp
// Endpoints/NotificationPushEndpoints.cs
public static class NotificationPushEndpoints
{
    public static RouteGroupBuilder MapNotificationPushEndpoints(this RouteGroupBuilder group)
    {
        // POST - Registrar dispositivo del cliente
        group.MapPost("/register", async (
            NotificationPushRegisterRequest request,
            NotificationPushService pushService,
            AppDbContext db,
            HttpContext context) =>
        {
            var clienteIdClaim = context.User.FindFirst("ClienteId")?.Value;
            if (string.IsNullOrEmpty(clienteIdClaim) || !int.TryParse(clienteIdClaim, out int clienteId))
            {
                return Results.Unauthorized();
            }

            var success = await pushService.RegistrarDispositivoAsync(
                clienteId,
                request.PlayerId,
                request.Dispositivo
            );

            if (success)
            {
                return Results.Ok(new { message = "Dispositivo registrado exitosamente" });
            }

            return Results.BadRequest(new { error = "No se pudo registrar el dispositivo" });
        }).RequireAuthorization();

        // DELETE - Desregistrar dispositivo
        group.MapDelete("/unregister/{playerId}", async (
            string playerId,
            NotificationPushService pushService) =>
        {
            var success = await pushService.DesregistrarDispositivoAsync(playerId);

            if (success)
            {
                return Results.Ok(new { message = "Dispositivo desregistrado" });
            }

            return Results.BadRequest(new { error = "No se pudo desregistrar" });
        });

        // PUT - Habilitar/Deshabilitar notificaciones
        group.MapPut("/toggle", async (
            NotificationToggleRequest request,
            NotificationPushService pushService,
            HttpContext context) =>
        {
            var clienteIdClaim = context.User.FindFirst("ClienteId")?.Value;
            if (string.IsNullOrEmpty(clienteIdClaim) || !int.TryParse(clienteIdClaim, out int clienteId))
            {
                return Results.Unauthorized();
            }

            var success = await pushService.ToggleNotificacionesAsync(clienteId, request.Habilitado);

            if (success)
            {
                return Results.Ok(new { habilitado = request.Habilitado });
            }

            return Results.BadRequest(new { error = "No se pudo actualizar" });
        }).RequireAuthorization();

        // GET - Estado notificaciones del cliente
        group.MapGet("/estado", async (
            AppDbContext db,
            HttpContext context) =>
        {
            var clienteIdClaim = context.User.FindFirst("ClienteId")?.Value;
            if (string.IsNullOrEmpty(clienteIdClaim) || !int.TryParse(clienteIdClaim, out int clienteId))
            {
                return Results.Unauthorized();
            }

            var dispositivos = await db.ClienteNotificaciones
                .Where(x => x.ClienteId == clienteId)
                .ToListAsync();

            return Results.Ok(new
            {
                tieneDispositivos = dispositivos.Any(),
                cantidadDispositivos = dispositivos.Count,
                habilitado = dispositivos.Any() && dispositivos.All(d => d.Habilitado),
                ultimaNotificacion = dispositivos.Max(d => d.UltimaNotificacion)
            });
        }).RequireAuthorization();

        return group;
    }
}

// DTOs
public record NotificationPushRegisterRequest(string PlayerId, string Dispositivo);
public record NotificationToggleRequest(bool Habilitado);
```

#### 6️⃣ Integrar en TurnoServicioEndpoints
```csharp
// Modificar TurnoServicioEndpoints.cs

// Al crear turno (después de notificación in-app)
if (clienteTurno != null)
{
    try
    {
        await notificationPushService.EnviarTurnoConfirmadoAsync(
            clienteTurno.Id,
            $"{clienteTurno.Nombre} {clienteTurno.Apellido}",
            servicioNombre,
            turnoCreado.FechaHoraInicio,
            turnoCreado.Id
        );
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error al enviar push notification: {ex.Message}");
    }
}

// Al cancelar turno
await notificationPushService.EnviarTurnoCanceladoAsync(
    cliente.Id,
    $"{cliente.Nombre} {cliente.Apellido}",
    turno.FechaHoraInicio,
    turno.Id
);
```

#### 7️⃣ Configurar appsettings.json
```json
{
  "OneSignal": {
    "AppId": "tu-app-id-aqui",
    "RestApiKey": "tu-rest-api-key-aqui"
  }
}
```

#### 8️⃣ Registrar en Program.cs
```csharp
// Servicios
builder.Services.AddScoped<NotificationPushService>();

// Endpoints
app.MapGroup("/api/notifications/push")
    .WithTags("Push Notifications")
    .MapNotificationPushEndpoints();
```

---

### 📱 IMPLEMENTACIÓN PWA FRONTEND (2-3 días)

#### 1️⃣ Agregar OneSignal SDK
```html
<!-- FrontEnd/Pages/_Host.cshtml -->
<head>
    <!-- ... -->
    <script src="https://cdn.onesignal.com/sdks/OneSignalSDK.js" defer></script>
</head>
```

#### 2️⃣ JavaScript Interop para OneSignal
```javascript
// wwwroot/js/onesignal.js
window.OneSignalConfig = {
    appId: "TU_APP_ID_ONESIGNAL",
    notifyButton: {
        enable: false // Lo manejamos con popup custom
    },
    allowLocalhostAsSecureOrigin: true // Solo desarrollo
};

window.initOneSignal = async function() {
    return new Promise((resolve, reject) => {
        window.OneSignal = window.OneSignal || [];
        
        OneSignal.push(async function() {
            try {
                await OneSignal.init(window.OneSignalConfig);
                
                // Pedir permiso
                await OneSignal.showNativePrompt();
                
                // Obtener Player ID
                const playerId = await OneSignal.getUserId();
                
                if (playerId) {
                    resolve(playerId);
                } else {
                    reject("No se pudo obtener Player ID");
                }
            } catch (error) {
                reject(error);
            }
        });
    });
};

window.getOneSignalPlayerId = async function() {
    return await OneSignal.getUserId();
};

window.isNotificationEnabled = async function() {
    return await OneSignal.isPushNotificationsEnabled();
};
```

#### 3️⃣ Popup Instalación App
```razor
@* Pages/PopupInstalarNotificaciones.razor *@
@inject IJSRuntime JS
@inject HttpClient Http
@inject Blazored.LocalStorage.ILocalStorageService LocalStorage

@if (mostrarPopup && !yaRegistrado)
{
    <div class="modal show d-block" tabindex="-1" style="background: rgba(0,0,0,0.5);">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-primary text-white">
                    <h5 class="modal-title">
                        <i class="bi bi-bell-fill"></i> Recibí Notificaciones
                    </h5>
                    <button type="button" class="btn-close btn-close-white" @onclick="Cerrar"></button>
                </div>
                <div class="modal-body text-center">
                    <img src="/icon-192.png" alt="Notificaciones" style="width:120px;" class="mb-3"/>
                    <h6 class="fw-bold">¿Querés que te avisemos de tus turnos?</h6>
                    <p class="text-muted">Te notificaremos cuando:</p>
                    <ul class="text-start">
                        <li>✅ Se confirme tu turno</li>
                        <li>❌ Se cancele un turno</li>
                        <li>🔔 Recordatorio 24hs antes</li>
                    </ul>
                    <p class="text-muted small">Gratis • Sin publicidad • Seguro</p>
                </div>
                <div class="modal-footer justify-content-center">
                    <button @onclick="NoQuiero" class="btn btn-outline-secondary">
                        Ahora no
                    </button>
                    <button @onclick="SiQuiero" class="btn btn-primary btn-lg" disabled="@procesando">
                        @if (procesando)
                        {
                            <span class="spinner-border spinner-border-sm me-2"></span>
                        }
                        Activar Notificaciones
                    </button>
                </div>
            </div>
        </div>
    </div>
}

@code {
    [Parameter] public bool MostrarAutomaticamente { get; set; } = true;
    
    private bool mostrarPopup = false;
    private bool yaRegistrado = false;
    private bool procesando = false;

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender && MostrarAutomaticamente)
        {
            // Verificar si ya vio el popup
            var yaVio = await LocalStorage.GetItemAsync<bool>("vioPopupNotificaciones");
            
            // Verificar si ya tiene notificaciones habilitadas
            try
            {
                var response = await Http.GetFromJsonAsync<NotificationEstadoResponse>(
                    "http://localhost:8080/api/notifications/push/estado");
                
                yaRegistrado = response?.TieneDispositivos ?? false;
            }
            catch { }

            if (!yaVio && !yaRegistrado)
            {
                await Task.Delay(2000); // Esperar 2 seg
                mostrarPopup = true;
                StateHasChanged();
            }
        }
    }

    async Task SiQuiero()
    {
        procesando = true;
        try
        {
            // Inicializar OneSignal y obtener Player ID
            var playerId = await JS.InvokeAsync<string>("initOneSignal");

            if (!string.IsNullOrEmpty(playerId))
            {
                // Registrar en backend
                var response = await Http.PostAsJsonAsync(
                    "http://localhost:8080/api/notifications/push/register",
                    new { PlayerId = playerId, Dispositivo = "Web" });

                if (response.IsSuccessStatusCode)
                {
                    await LocalStorage.SetItemAsync("vioPopupNotificaciones", true);
                    mostrarPopup = false;
                    
                    // Mostrar mensaje de éxito
                    await JS.InvokeVoidAsync("alert", "¡Notificaciones activadas! 🔔");
                }
            }
        }
        catch (Exception ex)
        {
            await JS.InvokeVoidAsync("alert", $"Error: {ex.Message}");
        }
        finally
        {
            procesando = false;
        }
    }

    async Task NoQuiero()
    {
        await LocalStorage.SetItemAsync("vioPopupNotificaciones", true);
        mostrarPopup = false;
    }

    void Cerrar()
    {
        mostrarPopup = false;
    }

    public record NotificationEstadoResponse(
        bool TieneDispositivos, 
        int CantidadDispositivos, 
        bool Habilitado);
}
```

#### 4️⃣ Agregar Popup en Layout
```razor
@* Shared/MainLayout.razor *@
<div class="page">
    <div class="sidebar">
        <NavMenu />
    </div>

    <main>
        @Body
    </main>
</div>

@* Popup de notificaciones (solo para clientes logueados) *@
@if (esCliente)
{
    <PopupInstalarNotificaciones />
}

@code {
    private bool esCliente = false;

    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender)
        {
            var role = await LocalStorage.GetItemAsync<string>("userRole");
            esCliente = role == "Cliente";
            StateHasChanged();
        }
    }
}
```

#### 5️⃣ Manifest PWA
```json
// wwwroot/manifest.json
{
  "name": "Sistema de Turnos - Notificaciones",
  "short_name": "Mis Turnos",
  "description": "Recibí notificaciones de tus turnos",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#007bff",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ],
  "categories": ["productivity", "utilities"],
  "shortcuts": [
    {
      "name": "Mis Turnos",
      "url": "/portal-cliente",
      "icons": [{ "src": "/icon-96.png", "sizes": "96x96" }]
    }
  ]
}
```

#### 6️⃣ Service Worker Básico
```javascript
// wwwroot/service-worker.js
self.addEventListener('install', event => {
    console.log('Service Worker instalado');
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    console.log('Service Worker activado');
});

// OneSignal maneja las push notifications automáticamente
```

---

## 💳 FASE 2: SISTEMA DE BILLING (Después de Push)

### 🎯 Objetivo
Monetizar con suscripción mensual + trial gratuito de 7 días.

### 📊 Modelo de Negocio
- **Trial**: 7 días gratis (sin tarjeta)
- **Mensualidad**: $1,000 ARS/mes o $10 USD/mes
- **Métodos pago**: MercadoPago (ARG) / Stripe (Internacional)
- **Facturación**: Automática mensual

### 🗃️ Nuevas Tablas
```sql
CREATE TABLE EmpresaSuscripciones (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    EmpresaId INTEGER NOT NULL,
    Estado VARCHAR(20) NOT NULL, -- "trial", "activa", "vencida", "cancelada"
    FechaInicio DATETIME NOT NULL,
    FechaVencimiento DATETIME NOT NULL,
    MontoCobrado DECIMAL(10,2),
    MetodoPago VARCHAR(50), -- "mercadopago", "stripe"
    IdTransaccionExterna VARCHAR(255),
    UltimoPagoFecha DATETIME,
    ProximoCobroFecha DATETIME,
    FOREIGN KEY (EmpresaId) REFERENCES Empresas(Id)
);

CREATE TABLE HistorialPagos (
    Id INTEGER PRIMARY KEY AUTOINCREMENT,
    EmpresaId INTEGER NOT NULL,
    Monto DECIMAL(10,2) NOT NULL,
    Fecha DATETIME NOT NULL,
    MetodoPago VARCHAR(50),
    Estado VARCHAR(20), -- "exitoso", "fallido", "pendiente", "reembolsado"
    IdTransaccionExterna VARCHAR(255),
    Detalle TEXT,
    FOREIGN KEY (EmpresaId) REFERENCES Empresas(Id)
);
```

### 🛠️ BillingService
Ver archivo completo en sección anterior de este documento (líneas 500-800 aprox).

**Funcionalidades clave**:
- ✅ Crear trial automático al registrar empresa
- ✅ Validar estado suscripción en cada request
- ✅ Generar link de pago MercadoPago/Stripe
- ✅ Webhook para procesar pagos automáticos
- ✅ Bloqueo automático al vencer
- ✅ Desbloqueo inmediato al pagar

### 🚫 Middleware de Bloqueo
```csharp
// Verificar antes de cada endpoint
if (!await billingService.EmpresaActivaAsync(empresaId))
{
    return Results.Problem(
        statusCode: 402, // Payment Required
        title: "Suscripción vencida",
        detail: "Renueva tu suscripción para continuar usando el sistema"
    );
}
```

---

## 📣 FASE 3: MARKETING Y DISTRIBUCIÓN

### 🌐 Landing Page
**Sección en tu web principal**:
```html
<section class="cta-app">
    <div class="container">
        <h2>📱 Descargá Nuestra App</h2>
        <p class="lead">Recibí notificaciones instantáneas de tus turnos</p>
        
        <button id="install-pwa" class="btn-download">
            <i class="fas fa-mobile-alt"></i>
            Instalar App (2MB)
        </button>

        <div class="features-grid">
            <div class="feature">
                <i class="fas fa-bell"></i>
                <h4>Notificaciones Push</h4>
                <p>Confirmación, cancelación y recordatorios</p>
            </div>
            <div class="feature">
                <i class="fas fa-shield-alt"></i>
                <h4>Seguro y Privado</h4>
                <p>Tus datos protegidos siempre</p>
            </div>
            <div class="feature">
                <i class="fas fa-gift"></i>
                <h4>Gratis Siempre</h4>
                <p>Sin publicidad ni costos ocultos</p>
            </div>
        </div>
    </div>
</section>
```

### 📱 Instagram / Facebook Ads
**Creativos**:
- 📸 Screenshot app con notificación
- 🎥 Video 15seg: Cliente reserva turno → recibe notificación
- 📊 Carrusel: Problema → Solución → Instalación

**Copy**:
> "¿Olvidaste tu turno? 😱  
> Instalá nuestra app y recibí notificaciones automáticas.  
> ✅ Gratis  
> ✅ Sin publicidad  
> ✅ Solo 2MB  
> 👉 Link en bio"

**Targeting**:
- 📍 Ubicación: Tu ciudad/provincia
- 🎂 Edad: 18-55
- 💼 Intereses: Salud, belleza, servicios profesionales
- 💰 Presupuesto: $15-30 USD/día

**Resultados esperados**:
- 💰 $20 USD/día = ~1,000 personas alcanzadas
- 📲 CTR 3% = ~30 clicks
- 🎯 Conversión 20% = ~6 instalaciones/día
- 📈 180 instalaciones/mes

### 🔄 Ciclo de Adquisición
```
1. Cliente ve Ad en Instagram
   ↓
2. Click → Landing page
   ↓
3. Botón "Instalar" → PWA
   ↓
4. Permiso notificaciones → OneSignal
   ↓
5. Registro backend → Listo
```

---

## 📊 MÉTRICAS Y KPIs

### Fase 1 (Push Notifications)
- ✅ Tasa instalación: >30% de usuarios nuevos
- ✅ Notificaciones entregadas: >95%
- ✅ Tasa apertura: >40%
- ✅ Costo por usuario: $0 (gratis)

### Fase 2 (Billing)
- ✅ Trial → Pago: >15% conversión
- ✅ Churn mensual: <5%
- ✅ LTV (Lifetime Value): $50-100 USD
- ✅ MRR (Monthly Recurring Revenue): $X,XXX

---

## 📅 CRONOGRAMA ESTIMADO

| Semana | Tarea | Horas | Estado |
|--------|-------|-------|--------|
| **1** | Backend Push Notifications | 8h | ⏳ Pendiente |
| **1** | Frontend PWA + Popup | 12h | ⏳ Pendiente |
| **2** | Testing Push + Ajustes | 8h | ⏳ Pendiente |
| **2** | Landing page marketing | 6h | ⏳ Pendiente |
| **3** | Backend Billing + Webhook | 12h | ⏳ Pendiente |
| **3** | Frontend Billing + Bloqueo | 8h | ⏳ Pendiente |
| **4** | Testing completo + Deploy | 8h | ⏳ Pendiente |
| **4+** | Campañas marketing | Continuo | ⏳ Pendiente |

**TOTAL: ~60 horas (1.5 meses part-time)**

---

## 🎯 PRÓXIMA SESIÓN

### ✅ PASO 1: Limpiar SMS/Twilio (5 min)
- Eliminar SmsService.cs
- Eliminar SmsEndpoints.cs
- Eliminar referencias en TurnoServicioEndpoints
- Eliminar config Twilio de appsettings.json

### ✅ PASO 2: Implementar OneSignal Backend (2h)
- Instalar NuGet
- Crear ClienteNotificacion entity
- Crear NotificationPushService
- Crear endpoints
- Integrar en TurnoServicioEndpoints

### ✅ PASO 3: Probar con OneSignal Dashboard (30min)
- Crear cuenta OneSignal (gratis)
- Configurar app
- Enviar notificación de prueba
- Verificar llega correctamente

---

## 💡 NOTAS IMPORTANTES

### ✅ Ventajas de tu Decisión
1. **💰 Costo CERO**: OneSignal gratis vs Twilio $50-200/mes
2. **📈 Escalabilidad infinita**: 10,000 usuarios sin pagar más
3. **🎨 UX superior**: Notificaciones ricas vs SMS plano
4. **🔒 Sin vendor lock-in**: Puedes cambiar a Firebase/Azure fácil
5. **📊 Analytics incluidos**: Dashboard con métricas gratuito

### ⚠️ Consideraciones
1. **Cliente debe instalar**: Fricción inicial (mitigas con popup atractivo)
2. **iOS limitado**: Safari tiene restricciones PWA (pero funciona)
3. **Desarrollo extra**: 3-4 días vs 1 día SMS (pero vale la pena)

### 🚀 Estrategia de Transición
1. **Semana 1-2**: Implementar Push
2. **Semana 3**: Marketing inicial (orgánico)
3. **Semana 4**: Analizar métricas
4. **Mes 2**: Escalar con Ads pagos

---

## 🤝 COMPROMISOS

✅ **Guardado en**: `/workspaces/dotnet-codespaces/ROADMAP_PUSH_BILLING.md`  
✅ **Backup creado**: `backups/PROXIMOS_PASOS_backup_20251124_*.md`  
✅ **Sistema actual**: Funcionando sin SMS  
✅ **Próximo paso**: Limpieza SMS + Implementar OneSignal  

**¿Listo para empezar? 🚀**
