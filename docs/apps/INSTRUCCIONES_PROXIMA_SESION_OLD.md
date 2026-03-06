# 📋 INSTRUCCIONES PARA PRÓXIMA SESIÓN - 30 NOV 2025

## 🎯 OBJETIVO PRINCIPAL
**Arreglar coordenadas 0,0 en Mapa para Camiones y completar testing del flujo tipo 4**

---

## 📖 CÓMO CARGAR EL CONTEXTO

**Paso 1:** Di esto a GitHub Copilot:

```
Hola GitHub Copilot, por favor lee estos 3 archivos en orden:

1. PROMPT_CONTEXTO_COMPLETO_29NOV2025.md - Contexto completo actualizado
2. INICIO_SESION_29NOV2025.md - Resumen de lo hecho el 29 Nov
3. Este archivo - INSTRUCCIONES_PROXIMA_SESION.md

Estoy listo para continuar con la implementación Cookie Authentication.
```

---

## 🔐 **PRIORIDAD CRÍTICA #1: COMPLETAR COOKIE AUTHENTICATION**

### **Estado Actual:**
- ✅ Backup creado: `BACKUP_ANTES_REMOVER_JWT_20251129_182244.tar.gz`
- 🔄 Implementación 50% completa
- ⏳ Estimado restante: 1.5 horas

### **Tareas Pendientes:**

#### **1. Backend - Completar (45 min):**

**a) Modificar Program.cs - Cookie Configuration:**
```csharp
// Buscar línea: builder.Services.AddAuthentication(JwtBearerDefaults...)
// Reemplazar con:
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "AlasExpressAuth";
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SlidingExpiration = true;
        options.LoginPath = "/login";
        options.LogoutPath = "/logout";
    });
```

**b) Modificar endpoint /api/auth/login:**
```csharp
// Reemplazar generación JWT con:
var claims = new List<Claim>
{
    new Claim(ClaimTypes.Email, user.Email),
    new Claim(ClaimTypes.Role, role),
    new Claim("EmpresaId", empresaId.ToString()),
    new Claim("UserId", user.Id.ToString())
};

var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
var principal = new ClaimsPrincipal(identity);

await httpContext.SignInAsync(
    CookieAuthenticationDefaults.AuthenticationScheme,
    principal,
    new AuthenticationProperties
    {
        IsPersistent = true,
        ExpiresUtc = DateTimeOffset.UtcNow.AddHours(8)
    }
);

return Results.Ok(new { success = true, role });
```

**c) Crear endpoint /api/auth/logout:**
```csharp
app.MapPost("/api/auth/logout", async (HttpContext httpContext) =>
{
    await httpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    return Results.Ok(new { success = true });
});
```

**d) Crear endpoint /api/auth/switch-role (testing):**
```csharp
app.MapPost("/api/auth/switch-role", async (SwitchRoleRequest request, AppDbContext db, HttpContext httpContext) =>
{
    var empresaId = httpContext.User.FindFirst("EmpresaId")?.Value;
    
    // Buscar usuario del nuevo rol
    dynamic? user = request.NewRole.ToLower() switch
    {
        "cliente" => await db.Clientes.FirstOrDefaultAsync(c => c.EmpresaId == int.Parse(empresaId)),
        "conductor" => await db.Conductores.FirstOrDefaultAsync(c => c.EmpresaId == int.Parse(empresaId)),
        "administrador" => await db.Empresas.FirstOrDefaultAsync(e => e.Id == int.Parse(empresaId)),
        _ => null
    };
    
    if (user == null) return Results.NotFound();
    
    await httpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    
    var claims = CrearClaims(user, request.NewRole);
    await httpContext.SignInAsync(...);
    
    return Results.Ok(new { success = true, newRole = request.NewRole });
});
```

**e) Eliminar JwtService.cs:**
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd/Domain
rm JwtService.cs
```

**f) Compilar y verificar:**
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet build
# Debe compilar sin errores
```

#### **2. Frontend - Limpiar (30 min):**

**a) Simplificar AuthService.cs:**
```csharp
// Remover TODO el código de tokens
// Dejar solo:
public async Task<bool> LoginAsync(string email, string password, string role)
{
    var response = await _http.PostAsJsonAsync("/api/auth/login", 
        new { email, password, role });
    return response.IsSuccessStatusCode;
}

public async Task LogoutAsync()
{
    await _http.PostAsync("/api/auth/logout", null);
}

public async Task<bool> SwitchRoleAsync(string newRole)
{
    var response = await _http.PostAsJsonAsync("/api/auth/switch-role", 
        new { newRole });
    return response.IsSuccessStatusCode;
}
```

**b) Actualizar Login.razor:**
```csharp
// Remover:
localStorage.setItem('accessToken', ...)
localStorage.setItem('userRole', ...)

// Dejar solo:
await AuthService.LoginAsync(email, password, role);
NavigationManager.NavigateTo("/");
```

**c) Actualizar PopupNotificaciones.razor:**
```csharp
// Remover:
request.Headers.Add("Authorization", $"Bearer {token}");

// HttpClient envía cookie automáticamente, no hacer nada
```

**d) Compilar y verificar:**
```bash
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet build
# Debe compilar sin errores
```

#### **3. Testing Completo (30 min):**

**Checklist:**
```
1. ⬜ Reiniciar Backend + Frontend
2. ⬜ Login como Cliente (admin@alas.com / admin123)
3. ⬜ Verificar cookie "AlasExpressAuth" en DevTools
4. ⬜ Activar notificaciones OneSignal
5. ⬜ Verificar popup SE CIERRA correctamente ✅
6. ⬜ Switch-Role a Conductor
7. ⬜ Verificar cookie actualizada
8. ⬜ Logout
9. ⬜ Verificar cookie borrada
10. ⬜ Refresh página → Verificar sesión persiste
```

**Comandos testing:**
```bash
# Reiniciar servicios
pkill -f "dotnet run"

cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
nohup dotnet run --urls "http://0.0.0.0:8080" > /tmp/backend.log 2>&1 &

cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
nohup dotnet run --urls "http://0.0.0.0:8081" > /tmp/frontend.log 2>&1 &

# Ver logs
tail -f /tmp/backend.log
tail -f /tmp/frontend.log
```

**URLs testing:**
- Login: http://localhost:8081/login
- Home: http://localhost:8081/
- DevTools: F12 → Application → Cookies → localhost

---

---

## 🎯 LO QUE LOGRAMOS EL 29 NOV 2025

### ✅ Flujo Automático Tipo 4 - COMPLETADO
- Cliente crea solicitud → Admin crea bulto con peso real → Sistema crea Shipment automáticamente
- Ubicación: `Program.cs` líneas 1878-1928
- Estado: ✅ FUNCIONA PERFECTAMENTE

### ✅ Sincronización Conductor - COMPLETADO
- Conductor asignado al bulto se sincroniza automáticamente con Shipment
- Ubicación: `Program.cs` líneas 2089-2103
- Estado: ✅ Conductor aparece correctamente en Gestión de Envíos

### ✅ Simplificación UI Solicitudes - COMPLETADO
- Eliminados botones innecesarios (Aprobar, Crear Envío)
- Solo 3 botones: Ver, Actualizar Precio, Cancelar
- Ubicación: `EnviosDirectos.razor`
- Estado: ✅ UI más limpia y clara

### ✅ Corrección Token Mapbox - COMPLETADO
- Cambio de "authToken" a "accessToken"
- Ubicación: `RutasVehiculoPesadoService.cs` línea 39
- Estado: ✅ Token se obtiene correctamente

### ⚠️ Coordenadas Mapbox - PENDIENTE
- Backend log muestra: `GET /directions/v5/mapbox/driving/0,0;0,0`
- Coordenadas en BD están correctas
- Problema: Frontend no carga coordenadas del Shipment
- Para resolver hoy: Revisar `ShipmentService` frontend

---

## 🔴 PRIORIDAD CRÍTICA - FIX COORDENADAS MAPBOX

### Problema
- Botón "Mapa para Camiones" en Gestión de Envíos envía coordenadas 0,0;0,0 a Mapbox
- Backend recibe: `GET /directions/v5/mapbox/driving/0,0;0,0`
- Mapbox responde: 422 Unprocessable Entity

### Diagnóstico ya realizado
✅ Coordenadas en BD están correctas (Pedido y Shipment)  
✅ URL se construye bien en `GestionEnvios.razor` línea 609  
❌ Frontend envía valores nulos/cero al servicio Mapbox

### Archivos a revisar

#### 1. ShipmentService.cs (Frontend)
**Ubicación:** `/workspaces/dotnet-codespaces/SampleApp/FrontEnd/Data/ShipmentService.cs`

**Qué verificar:**
```csharp
// Buscar método ObtenerEnviosAsync() o similar
// Confirmar que el DTO incluye:
public double? LatitudOrigen { get; set; }
public double? LongitudOrigen { get; set; }
public double? LatitudDestino { get; set; }
public double? LongitudDestino { get; set; }
```

#### 2. Endpoint GET Shipments (Backend)
**Ubicación:** Buscar en `Program.cs` o `ShipmentEndpoints_NEW.cs`

**Qué verificar:**
```csharp
// Debe incluir en el SELECT:
.Select(s => new {
    s.Id,
    s.LatitudOrigen,    // ⚠️ Verificar que está presente
    s.LongitudOrigen,   // ⚠️ Verificar que está presente
    s.LatitudDestino,   // ⚠️ Verificar que está presente
    s.LongitudDestino,  // ⚠️ Verificar que está presente
})
```

### Plan de acción paso a paso

1. **Verificar DTO en ShipmentService**
2. **Verificar endpoint backend GET shipments**
3. **Agregar logs de debugging en GestionEnvios.razor**
4. **Probar con Shipment ID: A4D8A3AE-8966-40EA-A94C-D0EDA56163E7**
5. **Verificar que coordenadas llegan correctamente: -34.6037,-58.3816 a -34.6083,-58.3712**

---

## 🔧 ESTADO DEL SISTEMA

### Verificar servicios:
```bash
ps aux | grep "dotnet run" | grep -v grep
curl -s http://localhost:8080/api/health
curl -s http://localhost:8081/ | head -10
```

### Si necesitas reiniciar:
```bash
# Detener
pkill -f "dotnet run" && sleep 3

# Iniciar Backend
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
nohup dotnet run --urls "http://0.0.0.0:8080" > /tmp/backend.log 2>&1 &

# Iniciar Frontend
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
nohup dotnet run --urls "http://0.0.0.0:8081" > /tmp/frontend.log 2>&1 &

# Ver logs
tail -f /tmp/backend.log
tail -f /tmp/frontend.log
```

---

## 🟡 PRIORIDAD ALTA - TESTING COMPLETO

### Flujo End-to-End Tipo 4
Una vez arregladas las coordenadas:

### 1. Crear nueva solicitud desde cliente

```
URL: http://localhost:8081/bultos
Usuario: admin@alas.com / admin123 (o logística)
Acción:
  1. Click "Nuevo Bulto"
  2. Seleccionar pedido ENV-2025-005 (ID 13)
  3. Código: BUL-TEST-001
  4. Destino: Plaza de Mayo
  5. Dirección: Hipólito Yrigoyen 480, CABA
  6. Localidad: CABA
  7. Peso Real: 16.2 kg ← IMPORTANTE
  8. Click "Guardar"
Resultado esperado: Bulto creado con PesoReal=16.2
```

### 3. Actualizar precio

```
URL: http://localhost:8081/envios-directos
Usuario: admin@alas.com / admin123
Acción:
  1. Buscar solicitud ENV-2025-005 (Estado: Aprobado)
  2. Click botón amarillo "Actualizar Precio" (calculadora)
  3. Confirmar en dialog
Resultado esperado:
  - Mensaje: "✅ Precio actualizado: $13,150.80 (Peso: 16.2 kg)"
  - Desglose: Anterior $12,351.47 → Nuevo $13,150.80 (+$799.33)
```

### 4. Verificar notificación en BD

```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
sqlite3 app.db << EOF
.mode column
.headers on
SELECT Id, ClienteId, Tipo, Mensaje, FechaCreacion 
FROM Notificaciones 
WHERE Tipo = 7 
ORDER BY Id DESC 
LIMIT 1;
EOF
```

Resultado esperado:
```
Tipo: 7 (Precio Actualizado)
Mensaje: "💰 Precio Final Actualizado: Tu envío ENV-2025-005..."
ClienteId: 3 (Bernardo)
```

### 5. Verificar push OneSignal (opcional)

**Requisito:** Dispositivo registrado en `ClienteNotificaciones` para clienteId=3

**Verificar registro:**
```bash
sqlite3 app.db "SELECT * FROM ClienteNotificaciones WHERE ClienteId = 3;"
```

**Si NO hay dispositivos:** 
- El sistema sigue funcionando (try-catch silencioso)
- Solo falta el push, pero la notificación BD se guarda correctamente

**Si SÍ hay dispositivo:**
- Cliente debe recibir push notification
- Título: "💰 Precio Final Actualizado"
- Contenido: Desglose peso/precio completo

---

## 🟢 PRIORIDAD MEDIA - MEJORAS UI

### Filtrar botones Maps/Waze por tipo vehículo

**Ubicación:** `GestionEnvios.razor`

**Regla de negocio:**
- **Maps/Waze:** Solo para Moto (1), Auto (2), Camioneta (3), Camión Chico (4), Camión Mediano (5)
- **Iniciar Viaje + Mapa Camiones:** Solo para Camión Mediano (5), Camión Grande (6), Con Acoplado (7), Semi (8)

**Código sugerido:**
```csharp
@{
    var tipoVehiculo = envio.Conductor?.TipoVehiculo ?? 0;
    var mostrarMapsWaze = tipoVehiculo >= 1 && tipoVehiculo <= 5;
    var mostrarMapaCamiones = tipoVehiculo >= 5 && tipoVehiculo <= 8;
}

@if (mostrarMapsWaze)
{
    <button class="btn btn-primary">Maps</button>
    <button class="btn btn-success">Waze</button>
}

@if (mostrarMapaCamiones)
{
    <button class="btn btn-warning">Mapa para Camiones</button>
    <button class="btn btn-info">Iniciar Viaje</button>
}
```

---

## 📊 DATOS DE PRUEBA

### Empresa Transporte Gargano (Tipo 4)
- **ID:** 13
- **Nombre:** Transporte Gargano
- **Usuario Admin:** se crea desde UI o existe en BD

### Solicitud funcional: ENV-2025-005
- **Número:** ENV-2025-005
- **Pedido ID:** 13
- **Cliente:** Bernardo De Yrigoyen (ID 3)
- **Estado:** 3 (EnPreparacion) ✅
- **Origen:** Av. 9 de Julio y Corrientes, CABA (-34.6037, -58.3816)
- **Destino:** Hipólito Yrigoyen 480, CABA (-34.6083, -58.3712)
- **Distancia:** 2.2 km
- **Peso estimado:** 15 kg
- **Peso real:** 16.2 kg (Bulto ENV-2025-005-B02)
- **Total:** $12,534.85

### Bulto funcional: ENV-2025-005-B02
- **Código:** ENV-2025-005-B02 ✅
- **PedidoId:** 13
- **PesoReal:** 16.2
- **ViajeId:** A4D8A3AE-8966-40EA-A94C-D0EDA56163E7
- **ConductorAsignado:** 2
- **Estado:** 1 (Asignado)

### Shipment creado automáticamente
- **ID:** A4D8A3AE-8966-40EA-A94C-D0EDA56163E7
- **PedidoId:** 13
- **EmpresaId:** 13
- **ConductorId:** 2 ✅
- **Status:** Pending
- **Coordenadas:** Correctas en BD ✅

### Conductor asignado
- **ID:** 2
- **Nombre:** Algún Locuelo
- **Vehículo:** Scania 3000
- **Tipo:** 6 (CamionGrandeConAcopladoGrande)

---

## 🚀 COMANDOS ÚTILES

### Iniciar servicios
```bash
# Backend (puerto 8080)
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet run --urls "http://0.0.0.0:8080" > /tmp/backend.log 2>&1 &

# Frontend (puerto 8081)
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet run --urls "http://0.0.0.0:8081" > /tmp/frontend.log 2>&1 &
```

### Verificar servicios
```bash
lsof -i :8080 -i :8081 2>/dev/null | grep LISTEN
```

### Ver logs
```bash
tail -f /tmp/backend.log
tail -f /tmp/frontend.log
```

### Base de Datos SQLite
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
sqlite3 app.db

# Queries útiles:
SELECT * FROM Pedidos WHERE TipoOrigen = 2;
SELECT * FROM Shipments WHERE PedidoId = 13;
SELECT * FROM Bultos WHERE PedidoId = 13;
SELECT Id, PedidoId, LatitudOrigen, LongitudOrigen, LatitudDestino, LongitudDestino FROM Shipments WHERE PedidoId = 13;
```

---

## 🎯 CRITERIOS DE ÉXITO

### Sesión será exitosa si:
✅ Coordenadas Mapbox funcionan correctamente  
✅ Ruta se muestra en mapa con restricciones vehiculares  
✅ Flujo completo tipo 4 funciona end-to-end  
✅ Tipos 1 y 3 siguen funcionando normal  
✅ UI de botones está limpia y clara  

### Bonus (si da el tiempo):
✅ Filtros de botones por tipo vehículo implementados  
✅ Validaciones adicionales en formularios  
✅ Refactoring de `Program.cs` (separar lógica tipo 4)  

---

## ⚠️ RECORDATORIOS IMPORTANTES

1. **NO romper flujo automático** - Está funcionando perfecto
2. **NO tocar sincronización conductor** - También funciona bien
3. **Verificar siempre tipos 1 y 3** - Deben seguir andando
4. **Commits frecuentes** - Guardar progreso cada cambio importante
5. **Testing manual** - Probar cada cambio inmediatamente

---

## 🐛 SI ALGO SE ROMPE

### Comandos de emergencia
```bash
# Detener servicios
pkill -f "dotnet run"

# Ver errores de compilación
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet build

cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet build

# Ver logs de errores
tail -n 100 /tmp/backend.log | grep -i error
tail -n 100 /tmp/frontend.log | grep -i error
```

### Restaurar si es necesario
```bash
# Hay backups en /workspaces/dotnet-codespaces/backups/
# O usar git para revertir cambios
git status
git diff
git restore <archivo>
```

---

## 🐛 SI ALGO NO FUNCIONA

### Backend no responde:
```bash
# Ver logs
tail -30 /tmp/backend.log

# Reiniciar
pkill -f "dotnet run.*8080"
cd SampleApp/BackEnd
dotnet run --urls "http://0.0.0.0:8080"
```

### Frontend no responde:
```bash
# Ver logs
tail -30 /tmp/frontend.log

# Reiniciar
pkill -f "dotnet run.*8081"
cd SampleApp/FrontEnd
dotnet run --urls "http://0.0.0.0:8081"
```

### Error de compilación:
```bash
cd SampleApp
dotnet clean
dotnet build
```

---

**Preparado por:** GitHub Copilot  
**Fecha:** 29 Noviembre 2025, 22:05 hrs  
**Para sesión:** 30 Noviembre 2025  
**Objetivo:** Fix coordenadas Mapbox + testing completo tipo 4

---

**¡Todo listo para continuar mañana!** 🚀
