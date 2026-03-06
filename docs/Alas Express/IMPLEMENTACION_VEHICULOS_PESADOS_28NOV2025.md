# Implementación Sistema de Tipos de Vehículo y Rutas para Pesados
## Fecha: 28 de Noviembre 2025

## Estado: EN PROGRESO

## Objetivo
Agregar sistema de tipos de vehículos con dropdown y rutas especiales para vehículos pesados usando Mapbox Directions API con perfil `truck`.

---

## ✅ COMPLETADO

### 1. Backend - Dominio y Base de Datos

**Archivo**: `BackEnd/Domain/Conductor.cs`
```csharp
public enum TipoVehiculo {
    Moto = 1,
    Auto = 2,
    Camioneta = 3,
    CamionChico = 4,
    CamionMediano = 5,
    CamionGrandeConAcoplado = 6,
    CamionGrandeConAcopladoGrande = 7
}

// Campos en Conductor:
public TipoVehiculo TipoVehiculo { get; set; } = TipoVehiculo.Auto;
public string? VehiculoDescripcion { get; set; }
```

**Migración #77**: `AddTipoVehiculoToConductor`
- ✅ Renombró `VehiculoAsignado` → `VehiculoDescripcion`
- ✅ Agregó columna `TipoVehiculo` (INT, default 0 = equivale a Auto:2 en código)

### 2. Backend - Endpoints y DTOs

**Archivos actualizados**:
- `Program.cs`: DTOs `ConductorCreateRequest` y `ConductorUpdateAdminRequest`
- `BultoEndpoints.cs`: Cambiado `VehiculoAsignado` → `VehiculoDescripcion`
- `ShipmentEndpoints_NEW.cs`: Cambiado referencia al campo

**Cambios en DTOs**:
```csharp
public record ConductorCreateRequest(
    ...
    TipoVehiculo TipoVehiculo,
    string? VehiculoDescripcion,
    ...
);

public record ConductorUpdateAdminRequest(
    ...
    TipoVehiculo? TipoVehiculo,
    string? VehiculoDescripcion,
    ...
);
```

### 3. Frontend - Helper

**Archivo**: `FrontEnd/Data/TipoVehiculoHelper.cs` ✅ CREADO
```csharp
public enum TipoVehiculo {
    Moto = 1,
    Auto = 2,
    Camioneta = 3,
    CamionChico = 4,
    CamionMediano = 5,
    CamionGrandeConAcoplado = 6,
    CamionGrandeConAcopladoGrande = 7
}

public static class TipoVehiculoHelper {
    public static string ObtenerNombre(TipoVehiculo tipo)
    public static bool EsVehiculoPesado(TipoVehiculo tipo) // >= CamionMediano
    public static string ObtenerIcono(TipoVehiculo tipo)
    public static List<(TipoVehiculo, string, string)> ObtenerTodosLosTipos()
}
```

---

## ⏳ PENDIENTE

### 4. Frontend - ConductorService.cs

**Cambios necesarios**:
```csharp
// Clase Conductor
public TipoVehiculo TipoVehiculo { get; set; } = TipoVehiculo.Auto;
public string? VehiculoDescripcion { get; set; }
// ELIMINAR: public string? VehiculoAsignado { get; set; }

// ConductorCreateDto
public TipoVehiculo TipoVehiculo { get; set; } = TipoVehiculo.Auto;
public string? VehiculoDescripcion { get; set; }
// ELIMINAR: public string? VehiculoAsignado { get; set; }

// ConductorUpdateAdminDto
public TipoVehiculo? TipoVehiculo { get; set; }
public string? VehiculoDescripcion { get; set; }
// ELIMINAR: public string? VehiculoAsignado { get; set; }

// ConductorUpdateDto record
TipoVehiculo? TipoVehiculo,
string? VehiculoDescripcion,
// ELIMINAR: string? VehiculoAsignado,
```

### 5. Frontend - Conductores.razor

**Cambios en tabla (línea 74)**:
```razor
<!-- ANTES -->
<td>@(string.IsNullOrEmpty(conductor.VehiculoAsignado) ? "-" : conductor.VehiculoAsignado)</td>

<!-- DESPUÉS -->
<td>
    @TipoVehiculoHelper.ObtenerIcono(conductor.TipoVehiculo) 
    @TipoVehiculoHelper.ObtenerNombre(conductor.TipoVehiculo)
    @if (!string.IsNullOrEmpty(conductor.VehiculoDescripcion))
    {
        <small class="text-muted">(@conductor.VehiculoDescripcion)</small>
    }
</td>
```

**Cambios en Modal Edición (línea 138)**:
```razor
<!-- REEMPLAZAR input text por dropdown -->
<div class="col-md-6 mb-3">
    <label class="form-label">Tipo de Vehículo *</label>
    <select class="form-select" @bind="conductorEditando.TipoVehiculo">
        @foreach (var tipo in TipoVehiculoHelper.ObtenerTodosLosTipos())
        {
            <option value="@((int)tipo.Tipo)">@tipo.Icono @tipo.Nombre</option>
        }
    </select>
</div>
<div class="col-md-6 mb-3">
    <label class="form-label">Descripción del Vehículo (Opcional)</label>
    <input type="text" class="form-control" @bind="conductorEditando.VehiculoDescripcion" 
           placeholder="Ej: Fiat Ducato 2020, Patente ABC123" />
</div>
```

**Cambios en Modal Creación (línea 217)**:
```razor
<!-- Igual que modal edición, pero con nuevoConductor -->
<div class="col-md-6 mb-3">
    <label class="form-label">Tipo de Vehículo *</label>
    <select class="form-select" @bind="nuevoConductor.TipoVehiculo">
        @foreach (var tipo in TipoVehiculoHelper.ObtenerTodosLosTipos())
        {
            <option value="@((int)tipo.Tipo)">@tipo.Icono @tipo.Nombre</option>
        }
    </select>
</div>
<div class="col-md-6 mb-3">
    <label class="form-label">Descripción del Vehículo (Opcional)</label>
    <input type="text" class="form-control" @bind="nuevoConductor.VehiculoDescripcion" 
           placeholder="Ej: Fiat Ducato 2020" />
</div>
```

**Cambios en Filtro (línea 314)**:
```csharp
// REEMPLAZAR
(c.VehiculoAsignado?.ToLower().Contains(filtroLower) ?? false) ||

// POR
(c.VehiculoDescripcion?.ToLower().Contains(filtroLower) ?? false) ||
TipoVehiculoHelper.ObtenerNombre(c.TipoVehiculo).ToLower().Contains(filtroLower) ||
```

**Cambios en EditarConductor() método (línea 364)**:
```csharp
// REEMPLAZAR
VehiculoAsignado = conductor.VehiculoAsignado,

// POR
TipoVehiculo = conductor.TipoVehiculo,
VehiculoDescripcion = conductor.VehiculoDescripcion,
```

**Cambios en CrearNuevoConductor() método (línea 455)**:
```csharp
// REEMPLAZAR
VehiculoAsignado = string.IsNullOrWhiteSpace(nuevoConductor.VehiculoAsignado) ? null : nuevoConductor.VehiculoAsignado,

// POR
TipoVehiculo = nuevoConductor.TipoVehiculo,
VehiculoDescripcion = string.IsNullOrWhiteSpace(nuevoConductor.VehiculoDescripcion) ? null : nuevoConductor.VehiculoDescripcion,
```

**Cambios en Modelos (línea 541)**:
```csharp
// Clase ConductorCrearModel
public TipoVehiculo TipoVehiculo { get; set; } = TipoVehiculo.Auto;
public string? VehiculoDescripcion { get; set; }
// ELIMINAR: public string? VehiculoAsignado { get; set; }
```

**Agregar using en cabecera**:
```razor
@using FrontEnd.Data
```

---

### 6. Backend - MapboxService.cs

**Agregar método para rutas de vehículos pesados**:
```csharp
public async Task<(List<(double Lat, double Lon)>? waypoints, double distanciaKm, double duracionMinutos, string? error)> 
    ObtenerRutaPesadosAsync(
        List<(double lat, double lon)> puntos,
        double? alturaMaxMetros = null,
        double? pesoMaxToneladas = null,
        double? anchoMaxMetros = null)
{
    // Perfil: mapbox/driving (truck no disponible directamente, usar restricciones)
    // O usar mapbox/driving-traffic con parámetros de restricción
    
    string profile = "mapbox/driving-traffic"; // Mejor para camiones en tiempo real
    
    // Construir waypoints
    string waypointsStr = string.Join(";", puntos.Select(p => $"{p.lon},{p.lat}"));
    
    // URL con parámetros de restricción
    string url = $"https://api.mapbox.com/directions/v5/{profile}/{waypointsStr}";
    url += $"?access_token={_mapboxToken}";
    url += "&geometries=geojson";
    url += "&steps=true";
    url += "&alternatives=false";
    
    // Agregar restricciones si se especifican
    if (alturaMaxMetros.HasValue)
        url += $"&max_height={alturaMaxMetros.Value}";
    
    if (pesoMaxToneladas.HasValue)
        url += $"&max_weight={pesoMaxToneladas.Value * 1000}"; // API usa kg
    
    if (anchoMaxMetros.HasValue)
        url += $"&max_width={anchoMaxMetros.Value}";
    
    // Llamada HTTP y parseo de respuesta
    // ... (similar a método existente de TSP)
}
```

**Nota**: Mapbox no tiene perfil `truck` directo en Directions API v5 como en Navigation SDK. 
Se usa `driving-traffic` con parámetros de restricción.

---

### 7. Frontend - RutasVehiculoPesadoService.cs (NUEVO)

**Crear archivo**: `FrontEnd/Data/RutasVehiculoPesadoService.cs`
```csharp
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace FrontEnd.Data;

public class RutasVehiculoPesadoService
{
    private readonly HttpClient _http;
    private readonly LocalStorageService _localStorage;

    public RutasVehiculoPesadoService(HttpClient http, LocalStorageService localStorage)
    {
        _http = http;
        _localStorage = localStorage;
    }

    public async Task<RutaPesadoResponse?> ObtenerRutaParaVehiculoPesadoAsync(
        List<(double Lat, double Lon)> puntos,
        TipoVehiculo tipoVehiculo)
    {
        try
        {
            var token = await _localStorage.GetItemAsync("accessToken");
            if (string.IsNullOrEmpty(token)) return null;

            _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

            // Determinar restricciones según tipo de vehículo
            var restricciones = ObtenerRestriccionesPorTipo(tipoVehiculo);

            var request = new
            {
                Puntos = puntos,
                AlturaMaxMetros = restricciones.AlturaMax,
                PesoMaxToneladas = restricciones.PesoMax,
                AnchoMaxMetros = restricciones.AnchoMax
            };

            var response = await _http.PostAsJsonAsync("api/mapbox/ruta-pesados", request);
            
            if (response.IsSuccessStatusCode)
            {
                return await response.Content.ReadFromJsonAsync<RutaPesadoResponse>();
            }
            
            return null;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error obteniendo ruta para pesados: {ex.Message}");
            return null;
        }
    }

    private (double? AlturaMax, double? PesoMax, double? AnchoMax) ObtenerRestriccionesPorTipo(TipoVehiculo tipo)
    {
        return tipo switch
        {
            TipoVehiculo.CamionMediano => (3.5, 7.5, 2.5),
            TipoVehiculo.CamionGrandeConAcoplado => (4.0, 20.0, 2.5),
            TipoVehiculo.CamionGrandeConAcopladoGrande => (4.2, 30.0, 2.6),
            _ => (null, null, null)
        };
    }
}

public class RutaPesadoResponse
{
    public List<(double Lat, double Lon)> Waypoints { get; set; } = new();
    public double DistanciaKm { get; set; }
    public double DuracionMinutos { get; set; }
    public string? Error { get; set; }
}
```

**Registrar servicio** en `Program.cs`:
```csharp
builder.Services.AddHttpClient<RutasVehiculoPesadoService>(c =>
{
    c.BaseAddress = new Uri("http://localhost:8080/");
});
```

---

### 8. Frontend - GestionEnvios.razor

**Cambios en la card del conductor** (buscar donde se muestra el conductor):

```razor
<!-- DENTRO DEL CARD DE CONDUCTOR, DESPUÉS DEL NOMBRE -->
@if (TipoVehiculoHelper.EsVehiculoPesado(grupoConductor.TipoVehiculo))
{
    <div class="mt-2">
        <button class="btn btn-warning btn-sm w-100" @onclick="() => TrazarRutaPesados(grupoConductor)">
            <i class="bi bi-truck"></i> Trazar Ruta para Pesados
        </button>
    </div>
}
else
{
    <!-- Botones Waze y Google Maps existentes -->
}
```

**Agregar método en @code**:
```csharp
private async Task TrazarRutaPesados(GrupoConductor grupo)
{
    if (grupo.Envios.Count == 0) return;

    // Extraer puntos de todos los envíos del conductor
    var puntos = grupo.Envios
        .Select(e => (e.LatitudDestino, e.LongitudDestino))
        .ToList();

    // Llamar al servicio de rutas para pesados
    var resultado = await RutasVehiculoPesadoService.ObtenerRutaParaVehiculoPesadoAsync(
        puntos, 
        grupo.TipoVehiculo
    );

    if (resultado?.Waypoints?.Any() == true)
    {
        // Actualizar mapa con la ruta optimizada para pesados
        ActualizarMapaConRutaPesados(resultado.Waypoints);
        
        // Mostrar info
        await JSRuntime.InvokeVoidAsync("alert", 
            $"Ruta optimizada para vehículo pesado:\n" +
            $"Distancia: {resultado.DistanciaKm:F2} km\n" +
            $"Duración estimada: {resultado.DuracionMinutos:F0} min");
    }
    else
    {
        await JSRuntime.InvokeVoidAsync("alert", "Error al calcular ruta para vehículo pesado");
    }
}
```

**Agregar inyección de servicio**:
```razor
@inject RutasVehiculoPesadoService RutasVehiculoPesadoService
```

---

## 🚀 Resumen de Cambios por Hacer

1. **ConductorService.cs**: 4 clases, cambiar `VehiculoAsignado` → `TipoVehiculo` + `VehiculoDescripcion`
2. **Conductores.razor**: 7 secciones (tabla, 2 modales, filtro, 2 métodos, 1 modelo)
3. **MapboxService.cs**: Agregar método `ObtenerRutaPesadosAsync()` con restricciones
4. **RutasVehiculoPesadoService.cs**: Crear nuevo servicio
5. **GestionEnvios.razor**: Agregar botón condicional + método `TrazarRutaPesados()`
6. **Program.cs (Frontend)**: Registrar `RutasVehiculoPesadoService`

## 📋 Checklist de Testing

- [ ] Crear conductor con tipo de vehículo "Camión Mediano"
- [ ] Editar conductor existente y cambiar tipo de vehículo
- [ ] Verificar que dropdown muestre iconos correctamente
- [ ] Asignar envíos a conductor con vehículo pesado
- [ ] Verificar que aparezca botón "Ruta para Pesados" en vez de Waze/Google Maps
- [ ] Probar cálculo de ruta optimizada para pesados
- [ ] Verificar que vehículos ligeros (auto, moto) sigan mostrando botones normales

## 📚 Referencias de Mapbox

- **Directions API**: https://docs.mapbox.com/api/navigation/directions/
- **Vehicle restrictions**: `max_height`, `max_weight`, `max_width`
- **Navigation SDK Android**: VehicleType.TRUCK (para apps móviles futuras)
- **Zone Avoidance**: Beta feature para excluir zonas específicas
