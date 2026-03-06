# 🌍 Sistema de Configuración Regional - 25 Nov 2025

## 📋 Resumen

Se implementó un sistema de configuración regional multi-tenant que permite:
1. ✅ Guardar fecha/hora de pedidos en la zona horaria local de la empresa
2. ✅ Filtrar búsquedas de Mapbox por el país configurado en la empresa
3. ✅ Centralizar configuración regional (zona horaria, país) en la tabla `Empresas`

---

## 🎯 Problema Resuelto

### Antes:
- ❌ Los pedidos se guardaban con `DateTime.UtcNow` (hora UTC del servidor)
- ❌ Mapbox siempre buscaba en Argentina (`country=AR` hardcodeado)
- ❌ No había forma de configurar zona horaria por empresa

### Después:
- ✅ Los pedidos se guardan con la hora local de la empresa
- ✅ Mapbox busca en el país configurado de la empresa
- ✅ Cada empresa puede configurar su zona horaria y país

---

## 🗂️ Cambios Implementados

### 1. Modelo Empresa - Nuevos Campos

**Archivo:** `/BackEnd/Domain/Empresa.cs`

```csharp
// Configuración Regional - Multi-tenant
public string ZonaHoraria { get; set; } = "America/Argentina/Cordoba";  
public string CodigoPais { get; set; } = "AR";  
public string NombrePais { get; set; } = "Argentina";
```

**Zonas horarias válidas (Argentina):**
- `America/Argentina/Buenos_Aires`
- `America/Argentina/Cordoba`
- `America/Argentina/Mendoza`
- `America/Argentina/Tucuman`
- `America/Argentina/Ushuaia`

**Códigos de país válidos (ISO 3166-1 alpha-2):**
- `AR` - Argentina
- `BR` - Brasil
- `CL` - Chile
- `UY` - Uruguay
- `US` - Estados Unidos
- etc.

---

### 2. Migración de Base de Datos

**Migración:** `20251125175532_AgregarConfiguracionRegionalEmpresa`

```sql
ALTER TABLE "Empresas" ADD "ZonaHoraria" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Empresas" ADD "CodigoPais" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Empresas" ADD "NombrePais" TEXT NOT NULL DEFAULT '';
```

**Valores actuales en BD:**
```
Id: 1
Nombre: Maderera Cruz de Malta
ZonaHoraria: America/Argentina/Cordoba
CodigoPais: AR
NombrePais: Argentina
```

---

### 3. PedidoEndpoints - Fecha/Hora Local

**Archivo:** `/BackEnd/Endpoints/PedidoEndpoints.cs`

**Cambio principal:**
```csharp
// Obtener configuración regional de la empresa
var empresaConfig = await db.Empresas.FindAsync(empresaId);
var zonaHoraria = empresaConfig?.ZonaHoraria ?? "America/Argentina/Cordoba";

// Convertir DateTime.UtcNow a la zona horaria de la empresa
var timeZoneInfo = TimeZoneInfo.FindSystemTimeZoneById(zonaHoraria);
var fechaCreacionLocal = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, timeZoneInfo);

Console.WriteLine($"[PEDIDO] Creando pedido con zona horaria: {zonaHoraria}");
Console.WriteLine($"[PEDIDO] Fecha UTC: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}");
Console.WriteLine($"[PEDIDO] Fecha Local: {fechaCreacionLocal:yyyy-MM-dd HH:mm:ss}");

// Crear pedido con fecha local
var pedido = new Pedido
{
    // ...
    FechaCreacion = fechaCreacionLocal, // ✅ Hora local de la empresa
    // ...
};
```

**Logs esperados:**
```
[PEDIDO] Creando pedido con zona horaria: America/Argentina/Cordoba
[PEDIDO] Fecha UTC: 2025-11-25 18:00:00
[PEDIDO] Fecha Local: 2025-11-25 15:00:00  ← Córdoba UTC-3
```

---

### 4. ConfiguracionEndpoints - Nuevo Endpoint

**Archivo:** `/BackEnd/Endpoints/ConfiguracionEndpoints.cs` (NUEVO)

#### GET `/api/configuracion/regional` (Autenticado)
Obtiene la configuración regional de la empresa del usuario autenticado.

**Request:**
```http
GET /api/configuracion/regional
Authorization: Bearer <jwt_token>
```

**Response 200 OK:**
```json
{
  "zonaHoraria": "America/Argentina/Cordoba",
  "codigoPais": "AR",
  "nombrePais": "Argentina",
  "fechaHoraActual": "2025-11-25 15:30:45"
}
```

#### GET `/api/configuracion/regional/publico?empresaId=1` (Público)
Obtiene la configuración regional de una empresa específica (sin autenticación).

**Request:**
```http
GET /api/configuracion/regional/publico?empresaId=1
```

**Response 200 OK:**
```json
{
  "codigoPais": "AR",
  "nombrePais": "Argentina"
}
```

**Registrado en:** `/BackEnd/Program.cs` línea 1353
```csharp
app.MapConfiguracionEndpoints();
```

---

### 5. mapbox-helper.js - País Dinámico

**Archivo:** `/FrontEnd/wwwroot/js/mapbox-helper.js`

**Función modificada:**
```javascript
/**
 * @param {string} codigoPais - Código ISO del país (ej: 'AR', 'BR', 'US')
 */
window.inicializarMapbox = function(inputId, dotnetHelper, codigoPais = 'AR') {
    console.log(`🗺️ Inicializando Mapbox para input: ${inputId} con país: ${codigoPais}`);
    
    const input = document.getElementById(inputId);
    // Guardar código de país en el input como data attribute
    input.dataset.codigoPais = codigoPais;
    // ...
}

async function buscarDireccionMapbox(query, resultsContainer, input, dotnetHelper, codigoPais = 'AR') {
    console.log(`🔍 Buscando dirección: ${query} en país: ${codigoPais}`);
    
    // URL con país dinámico
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?` +
        `access_token=${MAPBOX_TOKEN}&` +
        `country=${codigoPais}&` + // ✅ País dinámico
        `language=es&` +
        `limit=5`;
}
```

**Uso:**
```javascript
// Antes (hardcodeado):
inicializarMapbox("direccion-destino-input", objRef);

// Ahora (dinámico):
inicializarMapbox("direccion-destino-input", objRef, "AR");
inicializarMapbox("direccion-destino-input", objRef, "BR"); // Brasil
inicializarMapbox("direccion-destino-input", objRef, "CL"); // Chile
```

---

### 6. Carrito.razor - Carga de Configuración

**Archivo:** `/FrontEnd/Pages/Carrito.razor`

**Cambios:**

1. **Nueva propiedad:**
```csharp
private string codigoPais = "AR"; // Código de país por defecto
```

2. **OnInitializedAsync actualizado:**
```csharp
protected override async Task OnInitializedAsync()
{
    await CargarCarrito();
    await CargarConfiguracionRegional(); // ✅ Nuevo
}
```

3. **Nuevo método CargarConfiguracionRegional:**
```csharp
private async Task CargarConfiguracionRegional()
{
    try
    {
        var token = await JS.InvokeAsync<string>("localStorage.getItem", "accessToken");
        if (string.IsNullOrEmpty(token))
        {
            Console.WriteLine("[CARRITO] ⚠️ No hay token, usando configuración por defecto");
            return;
        }

        using var httpClient = new HttpClient();
        httpClient.DefaultRequestHeaders.Authorization = 
            new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", token);
        
        var response = await httpClient.GetAsync("http://localhost:8080/api/configuracion/regional");
        
        if (response.IsSuccessStatusCode)
        {
            var configuracion = await response.Content.ReadFromJsonAsync<ConfiguracionRegional>();
            if (configuracion != null)
            {
                codigoPais = configuracion.CodigoPais;
                Console.WriteLine($"[CARRITO] ✅ Configuración regional cargada: {codigoPais}");
            }
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[CARRITO] ❌ Error: {ex.Message}");
    }
}
```

4. **MostrarModalCheckout actualizado:**
```csharp
private async Task MostrarModalCheckout()
{
    // ...
    objRef = DotNetObjectReference.Create(this);
    await JS.InvokeVoidAsync("inicializarMapbox", "direccion-destino-input", objRef, codigoPais); // ✅ Pasa país
    await JS.InvokeVoidAsync("inicializarMapbox", "direccion-origen-input", objRef, codigoPais);   // ✅ Pasa país
    Console.WriteLine($"✅ Mapbox inicializado con país: {codigoPais}");
}
```

5. **Nueva clase ConfiguracionRegional:**
```csharp
public class ConfiguracionRegional
{
    public string ZonaHoraria { get; set; } = string.Empty;
    public string CodigoPais { get; set; } = string.Empty;
    public string NombrePais { get; set; } = string.Empty;
    public string FechaHoraActual { get; set; } = string.Empty;
}
```

---

## 🔄 Flujo Completo

### Flujo 1: Creación de Pedido con Hora Local

```
┌─────────────────────────────────────────┐
│  Cliente hace checkout en Carrito       │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  POST /api/pedidos                      │
│  Token JWT con EmpresaId                │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  PedidoEndpoints.cs                     │
│  1. Obtiene EmpresaId del token         │
│  2. Busca Empresa en BD                 │
│  3. Lee empresa.ZonaHoraria             │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  TimeZoneInfo.FindSystemTimeZoneById    │
│  ("America/Argentina/Cordoba")          │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  ConvertTimeFromUtc(DateTime.UtcNow)    │
│  UTC:   2025-11-25 18:00:00             │
│  Local: 2025-11-25 15:00:00 (UTC-3)     │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  pedido.FechaCreacion = fechaLocal      │
│  Guarda en BD con hora de Córdoba       │
└─────────────────────────────────────────┘
```

### Flujo 2: Búsqueda de Dirección con País Dinámico

```
┌─────────────────────────────────────────┐
│  Usuario abre modal de checkout         │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Carrito.OnInitializedAsync()           │
│  Llama CargarConfiguracionRegional()    │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  GET /api/configuracion/regional        │
│  Response: { codigoPais: "AR" }         │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Guarda en: codigoPais = "AR"           │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Usuario clickea "Realizar Pedido"      │
│  MostrarModalCheckout()                 │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  inicializarMapbox(..., objRef, "AR")   │
│  JavaScript guarda en data attribute    │
│  input.dataset.codigoPais = "AR"        │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Usuario escribe "av colon 123"         │
│  Debounce 300ms → buscarDireccionMapbox │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Mapbox API con country=AR              │
│  Solo retorna direcciones de Argentina  │
└─────────────────────────────────────────┘
```

---

## 📊 Beneficios

### 1. Multi-Tenant Real
Cada empresa puede operar en su propia zona horaria y país:
```
Empresa A (Argentina, UTC-3):
  - Pedido creado: 2025-11-25 15:00:00
  - Mapbox busca en: country=AR

Empresa B (Brasil, UTC-3):
  - Pedido creado: 2025-11-25 15:00:00
  - Mapbox busca en: country=BR

Empresa C (México, UTC-6):
  - Pedido creado: 2025-11-25 12:00:00
  - Mapbox busca en: country=MX
```

### 2. Auditoría Correcta
Los pedidos se guardan con la hora del lugar donde ocurrió la transacción, no la hora del servidor.

### 3. UX Mejorada
Mapbox filtra direcciones por el país correcto, evitando resultados irrelevantes.

### 4. Escalabilidad
Sistema preparado para expansión internacional sin cambios de código.

---

## 🧪 Testing

### 1. Verificar Configuración Regional
```bash
curl -H "Authorization: Bearer <token>" \
  http://localhost:8080/api/configuracion/regional
```

**Respuesta esperada:**
```json
{
  "zonaHoraria": "America/Argentina/Cordoba",
  "codigoPais": "AR",
  "nombrePais": "Argentina",
  "fechaHoraActual": "2025-11-25 15:45:30"
}
```

### 2. Probar Pedido con Hora Local
1. Agregar artículos al carrito
2. Hacer checkout
3. Ver logs del backend:
```
[PEDIDO] Creando pedido con zona horaria: America/Argentina/Cordoba
[PEDIDO] Fecha UTC: 2025-11-25 18:00:00
[PEDIDO] Fecha Local: 2025-11-25 15:00:00
```

4. Verificar en BD:
```sql
SELECT Id, NumeroPedido, FechaCreacion FROM Pedidos ORDER BY Id DESC LIMIT 1;
```

### 3. Probar Mapbox con País
1. Abrir carrito
2. Hacer checkout
3. Ver console del navegador:
```
[CARRITO] ✅ Configuración regional cargada: AR
✅ Mapbox inicializado con país: AR
🗺️ Inicializando Mapbox para input: direccion-destino-input con país: AR
🔍 Buscando dirección: av colon en país: AR
```

4. Escribir dirección y verificar que resultados sean de Argentina

---

## 🔧 Configuración Manual

### Cambiar Zona Horaria de Empresa

```sql
-- Argentina - Buenos Aires (UTC-3)
UPDATE Empresas 
SET ZonaHoraria = 'America/Argentina/Buenos_Aires',
    CodigoPais = 'AR',
    NombrePais = 'Argentina'
WHERE Id = 1;

-- Brasil - São Paulo (UTC-3)
UPDATE Empresas 
SET ZonaHoraria = 'America/Sao_Paulo',
    CodigoPais = 'BR',
    NombrePais = 'Brasil'
WHERE Id = 1;

-- Chile - Santiago (UTC-3 / UTC-4)
UPDATE Empresas 
SET ZonaHoraria = 'America/Santiago',
    CodigoPais = 'CL',
    NombrePais = 'Chile'
WHERE Id = 1;

-- México - Ciudad de México (UTC-6)
UPDATE Empresas 
SET ZonaHoraria = 'America/Mexico_City',
    CodigoPais = 'MX',
    NombrePais = 'México'
WHERE Id = 1;
```

---

## 📝 Archivos Modificados

1. ✅ `/BackEnd/Domain/Empresa.cs` - Nuevos campos regionales
2. ✅ `/BackEnd/Migrations/20251125175532_AgregarConfiguracionRegionalEmpresa.cs` - Migración
3. ✅ `/BackEnd/Endpoints/PedidoEndpoints.cs` - Fecha local en pedidos
4. ✅ `/BackEnd/Endpoints/ConfiguracionEndpoints.cs` - Nuevo endpoint (NUEVO ARCHIVO)
5. ✅ `/BackEnd/Program.cs` - Registro de ConfiguracionEndpoints
6. ✅ `/FrontEnd/wwwroot/js/mapbox-helper.js` - País dinámico
7. ✅ `/FrontEnd/Pages/Carrito.razor` - Carga de configuración regional

---

## 🚀 Próximos Pasos

1. **Agregar configuración regional a otros formularios:**
   - `RegistroCliente.razor`
   - `SolicitarTurno.razor`
   - Cualquier otro formulario que use Mapbox

2. **Interfaz de administración:**
   - Crear página para que Admin configure zona horaria y país
   - Dropdown con zonas horarias disponibles
   - Dropdown con países soportados

3. **Validación:**
   - Validar que la zona horaria sea válida
   - Validar que el código de país sea ISO 3166-1 alpha-2

4. **I18n (Internacionalización):**
   - Usar el país configurado para formatear monedas
   - Usar el país configurado para formatear fechas
   - Traducciones según país

5. **Reportes:**
   - Mostrar todas las fechas en la zona horaria de la empresa
   - Agregar zona horaria a los reportes exportados

---

## 📚 Referencias

- **Zonas Horarias IANA:** https://en.wikipedia.org/wiki/List_of_tz_database_time_zones
- **Códigos de País ISO:** https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2
- **TimeZoneInfo .NET:** https://learn.microsoft.com/en-us/dotnet/api/system.timezoneinfo
- **Mapbox Geocoding API:** https://docs.mapbox.com/api/search/geocoding/

---

**Fecha:** 25 de Noviembre de 2025 - 18:05 hs  
**Estado:** ✅ Completado y funcionando  
**Backend:** http://localhost:8080  
**Frontend:** http://localhost:8081
