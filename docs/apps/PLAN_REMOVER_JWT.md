# 🔧 PLAN: REMOVER JWT Y USAR AUTENTICACIÓN NATIVA DE BLAZOR

## 🎯 OBJETIVO
Eliminar JWT completamente y usar el sistema de autenticación nativo de Blazor Server basado en sesiones.

## ✅ VENTAJAS DEL NUEVO SISTEMA
- **Más simple**: No hay tokens que expirar/renovar
- **Más seguro**: Las sesiones se manejan en el servidor
- **Sin problemas de localStorage**: Todo en memoria del servidor
- **Notificaciones funcionan**: No necesitan token
- **Blazor nativo**: Usa las herramientas que Blazor ya tiene

## 📋 CAMBIOS A REALIZAR

### 1. Backend - Configurar autenticación por sesión
```csharp
// En Program.cs - ANTES del app.Build()
builder.Services.AddAuthentication("Cookies")
    .AddCookie("Cookies", options =>
    {
        options.LoginPath = "/login";
        options.ExpireTimeSpan = TimeSpan.FromDays(7);
        options.SlidingExpiration = true;
    });

builder.Services.AddAuthorization();
```

### 2. Backend - Eliminar JwtService
- ❌ Borrar `Domain/JwtService.cs`
- ❌ Eliminar todas las referencias a JWT

### 3. Backend - Nuevo LoginEndpoints
```csharp
app.MapPost("/api/auth/login", async (LoginRequest request, AppDbContext db, HttpContext httpContext) =>
{
    // Buscar usuario por email y password
    // Crear claims: Email, Role, EmpresaId, UserId
    // SignInAsync con ClaimsPrincipal
    // Retornar success
});

app.MapPost("/api/auth/logout", async (HttpContext httpContext) =>
{
    await httpContext.SignOutAsync("Cookies");
});
```

### 4. Frontend - Eliminar localStorage
- ❌ No más `localStorage.getItem('accessToken')`
- ✅ Usar `AuthenticationStateProvider` de Blazor
- ✅ Acceso al User desde `[CascadingParameter]`

### 5. Frontend - Nuevo AuthService
```csharp
public class AuthService
{
    private readonly HttpClient _http;
    
    public async Task<bool> LoginAsync(string email, string password, string role)
    {
        var response = await _http.PostAsJsonAsync("/api/auth/login", new { email, password, role });
        return response.IsSuccessStatusCode;
    }
}
```

### 6. Endpoints - Obtener usuario de HttpContext
```csharp
app.MapGet("/api/articulos", async (HttpContext httpContext, AppDbContext db) =>
{
    var userEmail = httpContext.User.FindFirst(ClaimTypes.Email)?.Value;
    var empresaId = int.Parse(httpContext.User.FindFirst("EmpresaId")?.Value);
    
    var articulos = await db.Articulos
        .Where(a => a.EmpresaId == empresaId)
        .ToListAsync();
    
    return Results.Ok(articulos);
}).RequireAuthorization(); // ← Esto valida automáticamente
```

### 7. PopupNotificaciones - SIN TOKEN
```csharp
private async Task ActivarNotificaciones()
{
    // NO necesita token - la cookie se envía automáticamente
    var request = new { PlayerId = deviceId, Dispositivo = "Web" };
    var response = await Http.PostAsJsonAsync("/api/notifications/push/register", request);
    
    if (response.IsSuccessStatusCode)
    {
        // CERRAR POPUP
        mostrarPopup = false;
        estaRegistrado = true;
        StateHasChanged();
    }
}
```

## 🚀 ORDEN DE IMPLEMENTACIÓN

### FASE 1: Backend (30 min)
1. Agregar Authentication/Authorization a Program.cs
2. Crear nuevo LoginEndpoints sin JWT
3. Modificar todos los endpoints para usar `HttpContext.User`
4. Agregar `RequireAuthorization()` a endpoints protegidos

### FASE 2: Frontend (20 min)
1. Eliminar toda referencia a localStorage JWT
2. Crear nuevo AuthService simple
3. Actualizar Login.razor para usar nuevo endpoint
4. Actualizar PopupNotificaciones (eliminar manejo de tokens)

### FASE 3: Testing (10 min)
1. Login como Admin → Verificar acceso
2. Login como Cliente → Activar notificaciones
3. Login como Conductor → Verificar acceso
4. Verificar que popup se cierra al registrar

## 📊 RESUMEN
- **Tiempo estimado**: 1 hora
- **Líneas a eliminar**: ~500 (JWT, localStorage, token handling)
- **Líneas a agregar**: ~200 (Auth cookies, claims)
- **Resultado**: Sistema MÁS SIMPLE y MÁS ROBUSTO

---

**¿Procedemos con la implementación?** 🚀
