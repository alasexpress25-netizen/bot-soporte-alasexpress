# 🗺️ CONFIGURACIÓN DE MAPBOX - Autocompletado de Direcciones

**Fecha:** 25 de Noviembre de 2025  
**Estado:** Implementado y listo para configurar

---

## 📌 ¿QUÉ SE IMPLEMENTÓ?

Sistema de autocompletado de direcciones usando **Mapbox Geocoding API** que permite:
- ✅ Búsqueda de direcciones en tiempo real (solo Argentina)
- ✅ Autocompletado con resultados mientras el usuario escribe
- ✅ Selección de dirección con **latitud y longitud automáticas**
- ✅ Sin necesidad de Google Maps API (alternativa más económica)
- ✅ Funciona en el modal de checkout del carrito

---

## 🔑 PASO 1: OBTENER TOKEN DE MAPBOX (5 minutos)

### 1. Crear Cuenta en Mapbox
1. Ve a: https://account.mapbox.com/auth/signup/
2. Crea una cuenta gratuita con tu email
3. Verifica tu email

### 2. Obtener Token Público
1. Una vez dentro, ve a: https://account.mapbox.com/access-tokens/
2. Verás un **Default public token** ya creado
3. Copia el token (empieza con `pk.eyJ...`)

**Token de ejemplo:**
```
pk.eyJ1IjoiYWxhc2V4cHJlc3MiLCJhIjoiY20zeHZuejl5MTlrdjJxcHozejFjMTRsMCJ9.Tu_Token_Real_Aqui
```

### 3. Configurar el Token en el Proyecto
Edita el archivo `/FrontEnd/wwwroot/js/mapbox-helper.js`:

**Línea 5:**
```javascript
// ANTES:
const MAPBOX_TOKEN = 'pk.eyJ1IjoiYWxhc2V4cHJlc3MiLCJhIjoiY20zeHZuejl5MTlrdjJxcHozejFjMTRsMCJ9.YourActualTokenHere';

// DESPUÉS (pega tu token real):
const MAPBOX_TOKEN = 'pk.eyJ1IjoiYWxhc2V4cHJlc3MiLCJhIjoiY20zeHZuejl5MTlrdjJxcHozejFjMTRsMCJ9.Tu_Token_Real_Aqui';
```

---

## 🚀 PASO 2: REINICIAR EL FRONTEND

Después de configurar el token, reinicia el frontend:

```bash
pkill -f "dotnet.*FrontEnd"
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet watch run --urls "http://localhost:8081"
```

---

## 🧪 PASO 3: PROBAR EL AUTOCOMPLETADO

### 1. Agregar Artículos al Carrito
1. Inicia sesión como Cliente
2. Ve a `/articulos`
3. Agrega artículos al carrito

### 2. Ir al Carrito
1. Click en "🛒 Mi Carrito"
2. Click en "✅ APROBAR PEDIDO"

### 3. Probar Mapbox
1. En el campo "Dirección Completa", escribe:
   - `av colon cordoba` → Verás resultados de Av. Colón en Córdoba
   - `san martin 500 cordoba` → Verás resultados de San Martín 500
   - `belgrano cordoba` → Verás el barrio Belgrano

2. **Selecciona una dirección** de la lista

3. **Verifica que se autocompleten:**
   - ✅ Campo "Dirección Completa" con el nombre completo
   - ✅ Campo "Latitud" con el valor (ej: -31.420083)
   - ✅ Campo "Longitud" con el valor (ej: -64.188776)

---

## 📋 CARACTERÍSTICAS IMPLEMENTADAS

### ✅ Búsqueda Inteligente
- **Debounce de 300ms** - No hace búsqueda en cada letra, espera a que termines de escribir
- **Mínimo 3 caracteres** - Evita búsquedas inútiles con 1 o 2 letras
- **Solo Argentina** - Filtro `country=AR` para resultados relevantes
- **Máximo 5 resultados** - No satura la pantalla

### ✅ UX Profesional
- **Icono de búsqueda** 🔍 en el input
- **Dropdown con sombra** - Resultados bonitos con hover
- **Coordenadas visibles** - Muestra lat/lng en cada resultado
- **Campos readonly** - Latitud y longitud no se pueden editar manualmente
- **Cierre automático** - Al hacer click fuera, se cierra el dropdown

### ✅ Integración con Blazor
- **Callback .NET** - JavaScript llama a método C# cuando seleccionas dirección
- **StateHasChanged automático** - Los campos se actualizan en tiempo real
- **Dispose correcto** - Limpia recursos cuando cierras el modal

---

## 💡 CÓMO FUNCIONA (Técnico)

### Flujo de Búsqueda
```
1. Usuario escribe "av colon"
2. JavaScript (debounce 300ms)
3. Fetch a Mapbox API: 
   GET https://api.mapbox.com/geocoding/v5/mapbox.places/av%20colon.json
       ?access_token=pk.xxx
       &country=AR
       &language=es
       &limit=5
4. Mapbox devuelve JSON con resultados
5. JavaScript muestra dropdown con direcciones
6. Usuario hace click en una dirección
7. JavaScript llama a Blazor: OnDireccionSeleccionada(address, lat, lng)
8. Blazor actualiza checkoutModel
9. StateHasChanged() → UI se actualiza
```

### Archivos Modificados
- ✅ `/FrontEnd/wwwroot/js/mapbox-helper.js` - Lógica de Mapbox (NUEVO)
- ✅ `/FrontEnd/Pages/_Host.cshtml` - Include del script
- ✅ `/FrontEnd/Pages/Carrito.razor` - Integración con modal
  - Input con ID `direccion-destino-input`
  - Método `OnDireccionSeleccionada` con `[JSInvokable]`
  - `inicializarMapbox()` al abrir modal
  - `destruirMapbox()` al cerrar modal

---

## 🌍 LÍMITES DE MAPBOX (Plan Gratuito)

Mapbox ofrece **100,000 búsquedas GRATIS por mes**:
- ✅ Suficiente para 3,333 pedidos/día (si cada uno busca 1 dirección)
- ✅ Suficiente para 100 pedidos/día (si cada uno busca 3 direcciones)

**Precio después del límite gratuito:**
- $0.50 USD por cada 1,000 búsquedas adicionales
- Muy barato comparado con Google Maps ($5 USD por 1,000)

**Monitorear uso:**
https://account.mapbox.com/

---

## 🔒 SEGURIDAD DEL TOKEN

### ⚠️ Token Público (pk.)
- **Es SEGURO usar en el frontend** - Mapbox lo permite
- Solo puede hacer búsquedas, no puede modificar nada
- Tiene restricciones de dominio configurables

### 🛡️ Configurar Restricciones (Recomendado)
1. Ve a: https://account.mapbox.com/access-tokens/
2. Click en tu token
3. En "URL restrictions", agrega:
   - `http://localhost:8081/*`
   - `https://psychic-spoon-wrj4q77wvwqpcvvg-8081.app.github.dev/*`
   - Tu dominio de producción cuando lo tengas

**Esto evita que alguien copie tu token y lo use en otro sitio.**

---

## 📝 PRÓXIMOS PASOS

### 1. ✅ IMPLEMENTADO - Modal de Checkout (Carrito)
Ya funciona en `/carrito` al hacer click en "Aprobar Pedido"

### 2. 🔄 PENDIENTE - Otros Lugares para Mapbox

**Lugares sugeridos donde agregar Mapbox:**

#### A. Registro de Cliente
**Archivo:** `/FrontEnd/Pages/RegistroCliente.razor`
- Campo: Dirección del cliente
- Beneficio: El cliente registra su dirección con coordenadas desde el inicio

#### B. Creación de Pedidos (Admin)
**Archivo:** `/FrontEnd/Pages/Pedidos.razor` (modal de crear pedido)
- Campo: Dirección de origen y destino
- Beneficio: Admin puede crear pedidos para clientes con direcciones precisas

#### C. Solicitar Turno (Cliente)
**Archivo:** `/FrontEnd/Pages/SolicitarTurnoCliente.razor`
- Campo: Dirección del servicio (si es a domicilio)
- Beneficio: Profesional sabe exactamente dónde ir

#### D. Perfil de Cliente
**Archivo:** `/FrontEnd/Pages/MiPerfil.razor` (si existe)
- Campo: Actualizar dirección
- Beneficio: Cliente puede cambiar su dirección con Mapbox

---

## 🛠️ CÓMO AGREGAR MAPBOX EN OTRO COMPONENTE

### Paso 1: Agregar el Input con ID
```razor
<div class="mb-3">
    <label class="form-label">Dirección *</label>
    <div class="input-group">
        <span class="input-group-text">🔍</span>
        <input id="mi-direccion-input" 
               type="text" 
               class="form-control" 
               @bind="modelo.Direccion" 
               @bind:event="oninput"
               placeholder="Buscar dirección..." 
               required />
    </div>
    <small class="text-muted">💡 Escriba para buscar con Mapbox</small>
</div>

<div class="row">
    <div class="col-md-6 mb-3">
        <label class="form-label">Latitud *</label>
        <input type="number" step="0.000001" class="form-control" 
               @bind="modelo.Latitud" readonly required />
    </div>
    <div class="col-md-6 mb-3">
        <label class="form-label">Longitud *</label>
        <input type="number" step="0.000001" class="form-control" 
               @bind="modelo.Longitud" readonly required />
    </div>
</div>
```

### Paso 2: Agregar Código C#
```csharp
@inject IJSRuntime JS
@implements IDisposable

@code {
    private DotNetObjectReference<MiComponente>? objRef;
    
    protected override async Task OnAfterRenderAsync(bool firstRender)
    {
        if (firstRender)
        {
            objRef = DotNetObjectReference.Create(this);
            await JS.InvokeVoidAsync("inicializarMapbox", "mi-direccion-input", objRef);
        }
    }
    
    [JSInvokable]
    public void OnDireccionSeleccionada(string direccion, double lat, double lng)
    {
        modelo.Direccion = direccion;
        modelo.Latitud = lat;
        modelo.Longitud = lng;
        StateHasChanged();
    }
    
    public void Dispose()
    {
        objRef?.Dispose();
    }
}
```

### Paso 3: Listo!
Ya funciona el autocompletado en tu componente.

---

## 🐛 TROUBLESHOOTING

### Problema: "No se encontraron direcciones"
**Causa:** Token inválido o no configurado
**Solución:**
1. Verifica que pegaste el token correcto en `mapbox-helper.js`
2. Abre la consola del navegador (F12)
3. Busca errores como "HTTP 401 Unauthorized"

### Problema: "Error al buscar direcciones"
**Causa:** Error de red o límite de Mapbox excedido
**Solución:**
1. Verifica conexión a internet
2. Revisa uso en: https://account.mapbox.com/
3. Verifica que el token no esté revocado

### Problema: Los campos no se autocompletan
**Causa:** Callback .NET no funciona
**Solución:**
1. Verifica que el componente tenga `@implements IDisposable`
2. Verifica que el método tenga `[JSInvokable]`
3. Verifica que el ID del input sea correcto

### Problema: Dropdown no se ve
**Causa:** CSS o z-index bajo
**Solución:**
El CSS inline en `mapbox-helper.js` ya tiene `z-index: 9999`, debería verse sobre todo.

---

## 📊 ESTADÍSTICAS DE USO

Para monitorear el uso de Mapbox:
1. Ve a: https://account.mapbox.com/statistics/
2. Selecciona "Geocoding API"
3. Verás gráficos de:
   - Requests por día
   - Requests totales del mes
   - % del límite gratuito usado

---

## ✅ CHECKLIST DE IMPLEMENTACIÓN

- [x] Script `mapbox-helper.js` creado
- [x] Script agregado a `_Host.cshtml`
- [x] Modal de Carrito integrado con Mapbox
- [x] Método `OnDireccionSeleccionada` implementado
- [x] Dispose correcto en Carrito.razor
- [ ] **PENDIENTE:** Configurar token real de Mapbox
- [ ] **PENDIENTE:** Agregar Mapbox en Registro de Cliente
- [ ] **PENDIENTE:** Agregar Mapbox en Creación de Pedidos (Admin)
- [ ] **PENDIENTE:** Agregar Mapbox en Solicitar Turno

---

## 🎉 BENEFICIOS DE MAPBOX

1. **100x más barato** que Google Maps
2. **100,000 búsquedas gratis/mes** vs 40,000 de Google
3. **No requiere billing** hasta superar el límite
4. **Mejor UX** con direcciones formateadas
5. **Coordenadas precisas** automáticamente
6. **Solo Argentina** (más relevante para el cliente)

---

**¡Mapbox está listo para usar! Solo configura el token y prueba.** 🚀
