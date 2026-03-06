# 🚀 INSTRUCCIONES PARA PRÓXIMA SESIÓN - INTERNACIONALIZACIÓN

**CONTEXTO:** Sistema de internacionalización (i18n) implementado para Tipo 4, pendiente refactorización arquitectónica y completar páginas.

---

## ⚡ INICIO RÁPIDO

### 1. Verificar Estado Actual
```bash
cd /workspaces/dotnet-codespaces
ls -la SampleApp/FrontEnd/wwwroot/Resources/
# Deberías ver: Tipo4Resources.{es,en,pt,de,it,fr}.json
```

### 2. Compilar y Verificar
```bash
cd SampleApp/FrontEnd && dotnet build
cd ../BackEnd && dotnet build
```

### 3. Iniciar Servicios
```bash
cd /workspaces/dotnet-codespaces
bash start-services.sh
```

### 4. Probar Sistema Actual
- Login: `viejomuyviejo@queviegosos.com` / Token: `130001`
- Ir a menú lateral → Click en "🇪🇸 Idioma / Language"
- Cambiar a Português → Verificar que menú y páginas cambien instantáneamente

---

## 🎯 OBJETIVO DE LA SESIÓN

### PRIORIDAD 1: Refactorizar Arquitectura (CRÍTICO)

**Problema:** Todo está en `Tipo4Resources.json` pero páginas como Clientes, Horarios, Datos Empresa se usan en TODOS los tipos de empresa (1, 2, 3, 4).

**Solución acordada:** Dividir en archivos por página.

### PASO A PASO:

#### A) Crear estructura de archivos

```bash
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd/wwwroot/Resources

# Crear archivos por página (6 idiomas cada uno):
# 1. Navigation (menú - compartido)
# 2. ShippingRequests (SolicitudesEnvio - SOLO Tipo 4)
# 3. ShippingAdmin (EnviosDirectos - SOLO Tipo 4)
# 4. Clients (Clientes - TODOS)
# 5. Packages (Bultos - Tipo 4 + otros)
# 6. ShippingManagement (GestionEnvios - Tipo 4)
# 7. Schedule (HorariosEmpresa - TODOS)
# 8. CompanyData (DatosEmpresa - TODOS)
# 9. Drivers (Conductores - Tipo 4 + otros)
```

**Ejemplo de división desde Tipo4Resources.json:**

**Navigation.es.json:**
```json
{
  "ShippingRequests": "Solicitudes de Envío",
  "RequestShipping": "Solicitar Envío",
  "Articles": "Artículos",
  "Drivers": "Conductores",
  "Packages": "Bultos",
  "ShippingManagement": "Gestión de Envíos",
  "Schedule": "Horarios",
  "CompanyData": "Datos Empresa",
  "Clients": "Clientes",
  "Home": "Inicio",
  "Language": "Idioma"
}
```

**ShippingRequests.es.json:**
```json
{
  "PageTitle": "Solicitar Envío",
  "Tabs": {
    "NewRequest": "Nueva Solicitud",
    "MyRequests": "Mis Solicitudes"
  },
  "Form": {
    "Origin": "Origen (Retirar desde)",
    "Destination": "Destino (Entregar en)",
    "Address": "Dirección",
    // ... resto de campos
  },
  "Buttons": {
    "Clear": "Limpiar",
    "CalculatePrice": "Calcular Precio",
    // ... resto
  },
  "Status": {
    "Pending": "Pendiente",
    "Approved": "Aprobado",
    // ... resto
  }
}
```

**Clients.es.json:**
```json
{
  "Title": "Gestión de Clientes",
  "NewClient": "Nuevo Cliente",
  "Loading": "Cargando...",
  "LoadingClients": "Cargando clientes...",
  "NoClients": "No hay clientes registrados todavía.",
  "SearchPlaceholder": "Buscar por nombre, email o documento...",
  "FullName": "Nombre Completo",
  "Email": "Email",
  "Phone": "Teléfono",
  "Document": "Documento",
  "Address": "Dirección",
  "Actions": "Acciones",
  "Edit": "Editar",
  "Delete": "Eliminar"
}
```

**Repetir para los 6 idiomas:** es, en, pt, de, it, fr

#### B) Modificar LocalizationService

**Ubicación:** `/SampleApp/FrontEnd/Services/LocalizationService.cs`

**Cambios necesarios:**

1. **Cargar múltiples archivos:**
```csharp
public class LocalizationService {
    private Dictionary<string, JsonElement> _translations = new();
    private HashSet<string> _loadedPages = new();
    
    // NUEVO: Cargar traducciones de múltiples páginas
    public async Task LoadPagesAsync(params string[] pages) {
        foreach (var page in pages) {
            if (_loadedPages.Contains(page)) continue; // Ya cargado
            
            try {
                var httpClient = _httpClientFactory.CreateClient("LocalizationClient");
                var response = await httpClient.GetAsync($"Resources/{page}.{_currentLanguage}.json");
                
                if (response.IsSuccessStatusCode) {
                    var json = await response.Content.ReadAsStringAsync();
                    var doc = JsonDocument.Parse(json);
                    
                    // Merge con diccionario existente
                    foreach (var prop in doc.RootElement.EnumerateObject()) {
                        _translations[prop.Name] = prop.Value;
                    }
                    
                    _loadedPages.Add(page);
                }
            } catch (Exception ex) {
                Console.WriteLine($"❌ Error loading {page}: {ex.Message}");
            }
        }
    }
    
    // MODIFICAR: SetLanguageAsync debe recargar todas las páginas
    public async Task SetLanguageAsync(string language) {
        if (_currentLanguage == language) return;
        
        _currentLanguage = language;
        _translations.Clear();
        
        // Recargar todas las páginas ya cargadas
        var pagesToReload = _loadedPages.ToList();
        _loadedPages.Clear();
        await LoadPagesAsync(pagesToReload.ToArray());
        
        OnLanguageChanged?.Invoke();
    }
}
```

2. **Inicialización automática en NavMenu:**
```csharp
// NavMenu.razor - OnAfterRenderAsync
if (!_initialized) {
    await Loc.LoadPagesAsync("Navigation"); // Cargar menú
    var savedLanguage = await LocalStorage.GetItemAsync("language");
    await Loc.InitializeAsync(savedLanguage);
    // ... resto
}
```

3. **Inicialización en cada página:**
```csharp
// Clientes.razor
protected override async Task OnInitializedAsync() {
    await Loc.LoadPagesAsync("Navigation", "Clients"); // Cargar menú + página
    Loc.OnLanguageChanged += HandleLanguageChanged;
    // ... resto
}
```

#### C) Actualizar componentes

**Patrón para cada página:**

```razor
@page "/clientes"
@using FrontEnd.Services
@inject LocalizationService Loc
@implements IDisposable

<h3>@Loc["Title"]</h3>  <!-- Antes: @Loc["Clients.Title"] -->

@code {
    protected override async Task OnInitializedAsync() {
        await Loc.LoadPagesAsync("Navigation", "Clients");
        Loc.OnLanguageChanged += HandleLanguageChanged;
        // ... resto
    }
    
    private void HandleLanguageChanged() {
        InvokeAsync(() => StateHasChanged());
    }
    
    public void Dispose() {
        Loc.OnLanguageChanged -= HandleLanguageChanged;
    }
}
```

**IMPORTANTE:** Como los archivos están separados, las keys ya NO tienen prefijo:
- ❌ Antes: `@Loc["Clients.Title"]`
- ✅ Ahora: `@Loc["Title"]` (dentro de Clients.razor que cargó Clients.*.json)

#### D) Testing

**Checklist por página refactorizada:**
```bash
# 1. Compilar
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet build

# 2. Verificar archivos JSON
ls -la wwwroot/Resources/ | grep -E "(Navigation|ShippingRequests|Clients)"

# 3. Iniciar servicios
cd /workspaces/dotnet-codespaces
bash start-services.sh

# 4. Probar en navegador
# - Login como Tipo 4
# - Cambiar idioma
# - Navegar entre páginas
# - Verificar que TODO se traduce correctamente
```

---

## 🎯 PRIORIDAD 2: Completar Traducciones de Páginas

### Páginas pendientes (con traducciones JSON ya creadas):

#### 1. Clientes.razor

**Archivo:** `/SampleApp/FrontEnd/Pages/Clientes.razor`

**Textos a traducir:**
```razor
<!-- Antes -->
<h3>Gestión de Clientes</h3>
<button>Nuevo Cliente</button>
<input placeholder="Buscar por nombre, email o documento..." />
<th>Nombre Completo</th>
<th>Email</th>
<th>Teléfono</th>

<!-- Después -->
<h3>@Loc["Title"]</h3>
<button>@Loc["NewClient"]</button>
<input placeholder="@Loc["SearchPlaceholder"]" />
<th>@Loc["FullName"]</th>
<th>@Loc["Email"]</th>
<th>@Loc["Phone"]</th>
```

**Pasos:**
1. Agregar `@using FrontEnd.Services`
2. Agregar `@inject LocalizationService Loc`
3. Agregar `@implements IDisposable`
4. Reemplazar TODOS los textos hardcodeados con `@Loc["Key"]`
5. Agregar métodos HandleLanguageChanged y Dispose
6. Agregar `await Loc.LoadPagesAsync("Navigation", "Clients")` en OnInitializedAsync

#### 2. Conductores.razor

**Archivo:** `/SampleApp/FrontEnd/Pages/Conductores.razor`

**Textos principales:**
- Título: "Gestión de Conductores"
- Botón: "Nuevo Conductor"
- Columnas tabla: Nombre Completo, Email, Teléfono, Documento, Dirección, N° Interno, Vehículo, Patente, Acciones

**JSON necesario:** `Drivers.*.json` (6 archivos)

#### 3. Bultos.razor

**Archivo:** `/SampleApp/FrontEnd/Pages/Bultos.razor`

**Textos principales:**
- Título: "Gestión de Bultos - Logística"
- Campo: "Escanear Código de Etiqueta"
- Botón: "Nuevo Bulto"
- Filtro: "Filtrar por estado"
- Estados: Todos, Preparado, En Tránsito, Entregado, Cancelado

**JSON necesario:** `Packages.*.json` (6 archivos)

#### 4. GestionEnvios.razor

**Archivo:** `/SampleApp/FrontEnd/Pages/GestionEnvios.razor`

**Textos principales:**
- Título: "Gestión de Envíos"
- Subtítulo: "Mis Viajes Asignados"
- Badge: "Ruta Optimizada por Mapbox"
- Cards: Total Envíos, Pendientes, En Progreso, Completados

**JSON necesario:** `ShippingManagement.*.json` (6 archivos)

#### 5. HorariosEmpresa.razor

**Archivo:** `/SampleApp/FrontEnd/Pages/HorariosEmpresa.razor`

**Textos principales:**
- Título: "Configuración de Empresa"
- Sección: "Configuración Regional"
- Campos: País, Zona Horaria
- Países: Argentina, Brasil, Chile, Uruguay, etc.

**JSON necesario:** `Schedule.*.json` (6 archivos)

#### 6. DatosEmpresa.razor

**Archivo:** `/SampleApp/FrontEnd/Pages/DatosEmpresa.razor`

**Textos principales:**
- Título: "Datos de la Empresa"
- Sección: "Datos Legales"
- Campos: CUIT, Razón Social, Dirección Completa, Localidad, Provincia, Código Postal, Latitud, Longitud

**JSON necesario:** `CompanyData.*.json` (6 archivos)

---

## 🔧 FLUJO DE TRABAJO RECOMENDADO

### Día 1: Refactorización (3-4 horas)
1. ✅ Crear estructura de 54 archivos JSON (9 páginas × 6 idiomas)
2. ✅ Dividir contenido de Tipo4Resources.json en archivos correspondientes
3. ✅ Modificar LocalizationService para multi-carga
4. ✅ Actualizar NavMenu, SolicitudesEnvio, EnviosDirectos para usar nueva estructura
5. ✅ Testing exhaustivo de los cambios

### Día 2: Traducción Páginas Compartidas (2-3 horas)
1. ✅ Clientes.razor (ALTA prioridad - usada por TODOS los tipos)
2. ✅ HorariosEmpresa.razor (ALTA prioridad - compartida)
3. ✅ DatosEmpresa.razor (ALTA prioridad - compartida)

### Día 3: Traducción Páginas Tipo 4 (2-3 horas)
1. ✅ Conductores.razor
2. ✅ Bultos.razor
3. ✅ GestionEnvios.razor

### Día 4: Testing y Refinamiento (1-2 horas)
1. ✅ Testing de los 6 idiomas en todas las páginas
2. ✅ Corrección de errores de traducción
3. ✅ Verificación de performance (¿carga rápida?)
4. ✅ Documentación final

---

## 📝 CHECKLIST DE VALIDACIÓN

### Por cada página traducida:

- [ ] Archivo JSON creado para los 6 idiomas
- [ ] Todas las traducciones son coherentes
- [ ] Página Razor tiene `@inject LocalizationService Loc`
- [ ] Página Razor tiene `@implements IDisposable`
- [ ] `OnInitializedAsync` carga páginas necesarias
- [ ] `HandleLanguageChanged` implementado
- [ ] `Dispose` desuscribe del evento
- [ ] TODOS los textos hardcodeados reemplazados
- [ ] Compilación sin errores
- [ ] Testing con los 6 idiomas exitoso
- [ ] Cambio de idioma es instantáneo
- [ ] localStorage persiste preferencia

### General:

- [ ] LocalizationService soporta multi-carga
- [ ] NavMenu funciona con arquitectura nueva
- [ ] SolicitudesEnvio funciona con arquitectura nueva
- [ ] EnviosDirectos funciona con arquitectura nueva
- [ ] No hay duplicación de traducciones
- [ ] Archivos compartidos identificados correctamente
- [ ] Performance es aceptable (< 500ms por cambio de idioma)

---

## ⚠️ ERRORES COMUNES A EVITAR

### 1. Olvidar cargar páginas en LoadPagesAsync
```csharp
// ❌ MAL - Página no carga sus traducciones
protected override async Task OnInitializedAsync() {
    Loc.OnLanguageChanged += HandleLanguageChanged;
    // Falta: await Loc.LoadPagesAsync("Navigation", "Clients");
}

// ✅ BIEN
protected override async Task OnInitializedAsync() {
    await Loc.LoadPagesAsync("Navigation", "Clients");
    Loc.OnLanguageChanged += HandleLanguageChanged;
}
```

### 2. Usar keys con prefijo incorrecto
```razor
<!-- ❌ MAL - Con nueva arquitectura -->
<h3>@Loc["Clients.Title"]</h3>

<!-- ✅ BIEN - Sin prefijo (archivo ya específico) -->
<h3>@Loc["Title"]</h3>
```

### 3. No desuscribirse del evento
```csharp
// ❌ MAL - Memory leak
public void Dispose() {
    // Falta: Loc.OnLanguageChanged -= HandleLanguageChanged;
}

// ✅ BIEN
public void Dispose() {
    Loc.OnLanguageChanged -= HandleLanguageChanged;
}
```

### 4. Duplicar traducciones en múltiples archivos
```json
// ❌ MAL - "Actions" en Clients.json Y Drivers.json
// Si es compartido, crear Common.json

// ✅ BIEN - Cada archivo con sus traducciones específicas
```

---

## 🎨 ESTÁNDARES DE TRADUCCIÓN

### Naming de Keys

**Usar nombres descriptivos en inglés:**
```json
{
  "Title": "...",           // NO: "titulo", "tit", "h1"
  "NewClient": "...",       // NO: "newcli", "nuevo", "btn1"
  "SearchPlaceholder": "...", // NO: "ph1", "buscar_ph"
  "FullName": "..."         // NO: "name", "nombre_completo"
}
```

### Estructura de Archivo

**Agrupar por secciones lógicas:**
```json
{
  "PageTitle": "...",
  "Buttons": {
    "New": "...",
    "Edit": "...",
    "Delete": "...",
    "Save": "...",
    "Cancel": "..."
  },
  "Form": {
    "Name": "...",
    "Email": "...",
    "Phone": "..."
  },
  "Table": {
    "FullName": "...",
    "Actions": "...",
    "NoRecords": "..."
  },
  "Messages": {
    "Success": "...",
    "Error": "...",
    "Loading": "..."
  }
}
```

### Consistencia entre idiomas

**Mismo orden de keys en todos los archivos:**
```json
// ✅ Clients.es.json
{
  "Title": "Gestión de Clientes",
  "NewClient": "Nuevo Cliente",
  "FullName": "Nombre Completo"
}

// ✅ Clients.en.json (MISMO ORDEN)
{
  "Title": "Client Management",
  "NewClient": "New Client",
  "FullName": "Full Name"
}
```

---

## 🚀 COMANDOS RÁPIDOS

```bash
# Compilar sin ejecutar
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd && dotnet build

# Ver errores específicos
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd && dotnet build 2>&1 | grep error

# Buscar texto en archivos JSON
grep -r "Gestión de Clientes" SampleApp/FrontEnd/wwwroot/Resources/

# Contar archivos JSON
ls -1 SampleApp/FrontEnd/wwwroot/Resources/*.json | wc -l

# Verificar estructura JSON
cat SampleApp/FrontEnd/wwwroot/Resources/Clients.es.json | jq .

# Reiniciar servicios
cd /workspaces/dotnet-codespaces && bash start-services.sh
```

---

## 📊 MÉTRICAS DE ÉXITO

**Al final de la refactorización, deberías tener:**

- ✅ 54 archivos JSON (9 páginas × 6 idiomas)
- ✅ LocalizationService soporta multi-carga
- ✅ 9 páginas completamente traducidas
- ✅ 0 errores de compilación
- ✅ Cambio de idioma < 500ms
- ✅ 100% de textos traducidos (sin hardcoded)
- ✅ localStorage persiste correctamente
- ✅ Testing exitoso en los 6 idiomas

**Tiempo estimado total:** 8-12 horas

---

## 🎯 CRITERIO DE FINALIZACIÓN

**La tarea está COMPLETA cuando:**

1. ✅ Usuario puede cambiar idioma en cualquier página Tipo 4
2. ✅ TODO el texto (menú + contenido) cambia instantáneamente
3. ✅ Idioma persiste entre sesiones
4. ✅ Las 9 páginas están 100% traducidas
5. ✅ Arquitectura escalable permite agregar nuevas páginas fácilmente
6. ✅ Páginas compartidas (Clientes, Horarios, Datos Empresa) están listas para usarse en Tipo 1, 2, 3
7. ✅ Sin errores en consola del navegador
8. ✅ Performance es fluida (sin lag al cambiar idioma)

---

## 💡 TIPS FINALES

1. **Trabaja página por página** - No intentes hacerlo todo de una vez
2. **Compila frecuentemente** - Detecta errores temprano
3. **Prueba cada idioma** - No asumas que si funciona en español funciona en alemán
4. **Usa git** - Commit después de cada página traducida
5. **Pide feedback** - Muestra al usuario después de 2-3 páginas completadas

---

**¡ÉXITO EN LA PRÓXIMA SESIÓN!**
