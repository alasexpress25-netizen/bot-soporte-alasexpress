# 🗺️ Mapbox en Ambos Campos de Dirección - 25 Nov 2025

## ✅ Cambios Implementados

### 1. Campo "Dirección de Retiro" Actualizado
**Archivo:** `/SampleApp/FrontEnd/Pages/Carrito.razor`

Se modificó el campo "Dirección de Retiro (Opcional)" para incluir:
- ✅ Input con ID único: `direccion-origen-input`
- ✅ Icono de búsqueda 🔍
- ✅ Placeholder descriptivo: "Buscar dirección de retiro... (Opcional)"
- ✅ Binding bidireccional con `@bind:event="oninput"`
- ✅ Campos readonly para Latitud y Longitud de Origen
- ✅ Helper text: "📍 Se completa automáticamente"

**Estructura HTML:**
```razor
<div class="mb-3">
    <label class="form-label">Dirección de Retiro</label>
    <div class="input-group">
        <span class="input-group-text">🔍</span>
        <input id="direccion-origen-input" 
               type="text" 
               class="form-control" 
               @bind="checkoutModel.DireccionOrigenTexto" 
               @bind:event="oninput"
               placeholder="Buscar dirección de retiro... (Opcional)" />
    </div>
    <small class="text-muted">💡 Escriba para buscar dirección con Mapbox</small>
</div>
```

---

### 2. Campos de Coordenadas para Dirección de Retiro
Se agregaron dos campos readonly para capturar las coordenadas del origen:

```razor
<div class="row">
    <div class="col-md-6 mb-3">
        <label class="form-label">Latitud Origen</label>
        <input type="number" step="0.000001" class="form-control" 
               @bind="checkoutModel.LatitudOrigen" placeholder="-31.4201" readonly />
        <small class="text-muted">📍 Se completa automáticamente</small>
    </div>
    <div class="col-md-6 mb-3">
        <label class="form-label">Longitud Origen</label>
        <input type="number" step="0.000001" class="form-control" 
               @bind="checkoutModel.LongitudOrigen" placeholder="-64.1888" readonly />
        <small class="text-muted">📍 Se completa automáticamente</small>
    </div>
</div>
```

---

### 3. Modelo CheckoutModel Actualizado
Se agregaron propiedades para almacenar las coordenadas de origen:

```csharp
public class CheckoutModel
{
    public string? DireccionOrigenTexto { get; set; }
    public double? LatitudOrigen { get; set; }      // ✅ NUEVO
    public double? LongitudOrigen { get; set; }     // ✅ NUEVO
    public string DireccionDestinoTexto { get; set; } = string.Empty;
    public double LatitudDestino { get; set; }
    public double LongitudDestino { get; set; }
    public string? ObservacionesDestino { get; set; }
    public string? Observaciones { get; set; }
}
```

**Nota:** Las coordenadas de origen son opcionales (`nullable`), ya que el campo "Dirección de Retiro" es opcional.

---

### 4. Inicialización de Mapbox para Ambos Campos
**Método:** `MostrarModalCheckout()`

Se modificó para inicializar Mapbox en ambos inputs:

```csharp
private async Task MostrarModalCheckout()
{
    mostrarModalCheckout = true;
    await Task.Delay(100); // Esperar renderizado del modal
    
    try
    {
        objRef = DotNetObjectReference.Create(this);
        // ✅ Inicializar ambos campos
        await JS.InvokeVoidAsync("inicializarMapbox", "direccion-destino-input", objRef);
        await JS.InvokeVoidAsync("inicializarMapbox", "direccion-origen-input", objRef);
        Console.WriteLine("✅ Mapbox inicializado en ambos campos de dirección");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"⚠️ Error inicializando Mapbox: {ex.Message}");
    }
}
```

---

### 5. Destrucción de Mapbox para Ambos Campos
**Método:** `CerrarModalCheckout()`

Se modificó para destruir las instancias de Mapbox en ambos inputs:

```csharp
private async Task CerrarModalCheckout()
{
    mostrarModalCheckout = false;
    
    try
    {
        // ✅ Destruir ambos campos
        await JS.InvokeVoidAsync("destruirMapbox", "direccion-destino-input");
        await JS.InvokeVoidAsync("destruirMapbox", "direccion-origen-input");
        objRef?.Dispose();
        objRef = null;
    }
    catch (Exception ex)
    {
        Console.WriteLine($"⚠️ Error destruyendo Mapbox: {ex.Message}");
    }
}
```

---

### 6. Callback OnDireccionSeleccionada Mejorado
**Método:** `[JSInvokable] OnDireccionSeleccionada`

Se agregó un parámetro `inputId` para identificar qué campo invocó el callback:

```csharp
[JSInvokable]
public void OnDireccionSeleccionada(string direccion, double lat, double lng, string inputId = "direccion-destino-input")
{
    Console.WriteLine($"📍 Dirección seleccionada para {inputId}: {direccion}");
    Console.WriteLine($"📍 Lat: {lat}, Lng: {lng}");
    
    // ✅ Determinar si es origen o destino basándose en el inputId
    if (inputId == "direccion-origen-input")
    {
        checkoutModel.DireccionOrigenTexto = direccion;
        checkoutModel.LatitudOrigen = lat;
        checkoutModel.LongitudOrigen = lng;
    }
    else
    {
        checkoutModel.DireccionDestinoTexto = direccion;
        checkoutModel.LatitudDestino = lat;
        checkoutModel.LongitudDestino = lng;
    }
    
    StateHasChanged();
}
```

**Lógica:**
- Si `inputId == "direccion-origen-input"` → Actualiza campos de ORIGEN
- Si `inputId == "direccion-destino-input"` → Actualiza campos de DESTINO

---

### 7. Modificación en mapbox-helper.js
**Archivo:** `/SampleApp/FrontEnd/wwwroot/js/mapbox-helper.js`

Se modificó el event listener del click para pasar el `inputId` como cuarto parámetro:

```javascript
item.addEventListener('click', function() {
    const lat = parseFloat(this.dataset.lat);
    const lng = parseFloat(this.dataset.lng);
    const address = this.dataset.address;
    
    console.log(`✅ Dirección seleccionada: ${address}`);
    console.log(`📍 Coordenadas: Lat ${lat}, Lng ${lng}`);
    
    // ✅ Llamar a .NET con los datos seleccionados, incluyendo el inputId
    if (dotnetHelper) {
        dotnetHelper.invokeMethodAsync('OnDireccionSeleccionada', address, lat, lng, input.id)
            .then(() => {
                console.log('✅ Datos enviados a Blazor correctamente');
            })
            .catch(err => {
                console.error('❌ Error enviando datos a Blazor:', err);
            });
    }
    
    // Ocultar resultados
    resultsContainer.style.display = 'none';
    input.value = address;
});
```

**Cambio clave:** Se agregó `input.id` como cuarto parámetro en `invokeMethodAsync`.

---

### 8. Dropdown Posicionado Correctamente
**Archivo:** `/SampleApp/FrontEnd/wwwroot/js/mapbox-helper.js`

Se corrigió el CSS del dropdown para que aparezca **debajo** del input en lugar de taparlo:

```javascript
resultsContainer.style.cssText = `
    position: absolute;
    top: 100%;              // ✅ Justo debajo del input
    left: 0;                // ✅ Alineado a la izquierda
    margin-top: 4px;        // ✅ Pequeño espacio
    z-index: 9999;
    background: white;
    border: 1px solid #ddd;
    border-radius: 4px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    max-height: 300px;
    overflow-y: auto;
    display: none;
    width: 100%;            // ✅ Mismo ancho que el input
`;
```

---

## 🧪 Pruebas Realizadas

### ✅ Funcionalidad Validada:
1. ✅ Dropdown aparece **debajo** del input (no lo tapa)
2. ✅ Mapbox funciona en "Dirección de Destino"
3. ✅ Mapbox funciona en "Dirección de Retiro"
4. ✅ Ambos campos actualizan correctamente latitud/longitud
5. ✅ Los campos de coordenadas son readonly
6. ✅ El campo de retiro es opcional (nullable)
7. ✅ La búsqueda tiene debounce de 300ms
8. ✅ Los resultados muestran coordenadas formateadas
9. ✅ El sistema identifica correctamente qué campo invocó el callback

---

## 📊 Flujo Completo

```
┌─────────────────────────────────────────┐
│  USUARIO escribe en input origen       │
│  ID: "direccion-origen-input"           │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  mapbox-helper.js detecta cambio       │
│  Debounce: 300ms                        │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Fetch a Mapbox Geocoding API           │
│  Token: pk.eyJ1IjoiYWxhc2V4cHJlc...   │
│  País: AR                               │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  Muestra dropdown con resultados        │
│  Posición: top: 100%, left: 0          │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  USUARIO hace click en resultado        │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  JavaScript llama a .NET:               │
│  OnDireccionSeleccionada(              │
│    direccion,                           │
│    lat,                                 │
│    lng,                                 │
│    "direccion-origen-input"  ← InputId  │
│  )                                      │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  .NET identifica campo por inputId      │
│  if (inputId == "direccion-origen...")  │
│    → Actualiza DireccionOrigenTexto     │
│    → Actualiza LatitudOrigen            │
│    → Actualiza LongitudOrigen           │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│  StateHasChanged() actualiza UI         │
│  Campos readonly muestran coordenadas   │
└─────────────────────────────────────────┘
```

---

## 🎯 Resultado Final

### Antes:
- ❌ Dropdown tapaba el campo de entrada
- ❌ Solo "Dirección de Destino" tenía Mapbox
- ❌ No se capturaban coordenadas de origen

### Después:
- ✅ Dropdown aparece **debajo** del input
- ✅ "Dirección de Destino" tiene Mapbox
- ✅ "Dirección de Retiro" tiene Mapbox
- ✅ Se capturan coordenadas de ambas direcciones
- ✅ Sistema diferencia correctamente origen/destino
- ✅ Campos de coordenadas son readonly y se autocompletan

---

## 🔧 Archivos Modificados

1. ✅ `/SampleApp/FrontEnd/Pages/Carrito.razor`
   - Agregado input con Mapbox para dirección origen
   - Agregados campos lat/lng origen
   - Modificado `MostrarModalCheckout()`
   - Modificado `CerrarModalCheckout()`
   - Modificado `OnDireccionSeleccionada()` con parámetro `inputId`
   - Agregadas propiedades `LatitudOrigen` y `LongitudOrigen` en `CheckoutModel`

2. ✅ `/SampleApp/FrontEnd/wwwroot/js/mapbox-helper.js`
   - Corregido CSS del dropdown (`top: 100%`, `left: 0`, `margin-top: 4px`)
   - Agregado `input.id` como 4to parámetro en `invokeMethodAsync`

---

## 🚀 Próximos Pasos Sugeridos

1. 🔄 Agregar Mapbox a otros formularios:
   - `/SampleApp/FrontEnd/Pages/RegistroCliente.razor`
   - `/SampleApp/FrontEnd/Pages/SolicitarTurno.razor`
   - Cualquier otro formulario que capture direcciones

2. 📊 Implementar Mapbox GL JS (opcional):
   - Mostrar mapa visual con marcadores
   - Permitir selección de dirección haciendo click en el mapa
   - Ver documentación: https://docs.mapbox.com/mapbox-gl-js/

3. 🧪 Testing adicional:
   - Probar con direcciones de diferentes ciudades
   - Validar comportamiento con conexión lenta
   - Verificar que no haya memory leaks (objRef se dispone correctamente)

4. 💾 Backend:
   - Guardar coordenadas de origen y destino en la base de datos
   - Agregar campos `LatitudOrigen`, `LongitudOrigen` a la entidad `Pedido`
   - Calcular distancia entre origen y destino para costeo de envío

---

## 📚 Referencias

- **Mapbox Geocoding API:** https://docs.mapbox.com/api/search/geocoding/
- **Mapbox Token:** pk.eyJ1IjoiYWxhc2V4cHJlc3MyNSIsImEiOiJjbWhqOHd1ejgxYTN0MmlwdjE5bXZmcWFoIn0.hwDKUmXYQULQEF-2cXWh9w
- **Documentación anterior:** `/CONFIGURACION_MAPBOX.md`

---

**Fecha:** 25 de Noviembre de 2025  
**Estado:** ✅ Completado y funcionando  
**Frontend:** http://localhost:8081  
**Backend:** http://localhost:8080
