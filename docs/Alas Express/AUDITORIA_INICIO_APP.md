# Auditoría de Inicio y Carreras (Race Conditions)
**Fecha:** 06 Diciembre 2025
**Estado:** ⚠️ CRÍTICO - Detectado Fallo Estructural en el Arranque

## 1. El "Caos" Actual (La Carrera Desenfrenada)
Actualmente, cuando la app inicia, ocurren múltiples procesos en paralelo que compiten entre sí. Si el "caballo" equivocado llega primero, la app falla.

```mermaid
sequenceDiagram
    participant Browser
    participant Host as _Host.cshtml
    participant App as App.razor
    participant Layout as MainLayout.razor
    participant Page as PaginaHija (Ej: Clientes)
    participant Service as ClienteService
    participant Token as SessionTokenService

    Note over Browser, Token: INICIO DE LA CARRERA (F5 o Carga Inicial)

    Browser->>Host: Petición HTTP (GET /)
    Host->>App: Pasa Cookie (si existe)
    
    par PROCESO A (Inicialización App)
        App->>Token: SetToken(Cookie)
        Note right of App: Si Cookie falló, Token está VACÍO
    and PROCESO B (Renderizado Layout)
        Layout->>Browser: Renderiza HTML Base
    and PROCESO C (Renderizado Página Hija)
        Page->>Service: OnInitializedAsync() -> ObtenerClientes()
        Service->>Token: ¿Tienes Token?
        
        alt GANA LA CARRERA (Suerte)
            Token-->>Service: Sí, aquí está (Vino de Cookie)
            Service->>Browser: Muestra Datos
        else PIERDE LA CARRERA (Fallo Común)
            Token-->>Service: No (Cookie falló y LocalStorage aún no carga)
            Service-->>Browser: 401 Unauthorized -> LISTA VACÍA
        end
    end

    Note over Layout: ⚠️ AQUÍ ESTÁ EL PROBLEMA
    Layout->>Browser: OnAfterRenderAsync (Recuperar LocalStorage)
    Browser-->>Layout: Devuelve Token guardado
    Layout->>Token: SetToken(LocalStorage)
    Note right of Layout: ¡DEMASIADO TARDE! La página hija ya falló.
```

## 2. El Diagnóstico
El problema es que **las páginas hijas (Clientes, Pedidos) intentan cargar datos ANTES de que `MainLayout` haya terminado de recuperar la sesión del LocalStorage.**

*   **Blazor Server** no puede acceder a `LocalStorage` hasta que la página se ha pintado (`OnAfterRender`).
*   Las páginas hijas ejecutan `OnInitialized` **ANTES** de `OnAfterRender`.
*   Resultado: Si la Cookie falla (muy común), la app intenta cargar datos con el token vacío, falla, y milisegundos después el `MainLayout` recupera el token, pero el daño ya está hecho.

## 3. La Solución: "El Portero" (Gatekeeper Pattern)
Debemos impedir que la aplicación renderice el cuerpo (`@Body`) hasta que el `MainLayout` confirme que ha terminado de inicializar la sesión.

```mermaid
sequenceDiagram
    participant Layout as MainLayout.razor
    participant Storage as LocalStorage
    participant Token as SessionTokenService
    participant Body as @Body (Páginas)

    Note over Layout: Estado Inicial: IsReady = FALSE

    Layout->>Layout: Renderiza "Cargando Sistema..."
    Note right of Body: ⛔ Las páginas NO SE CREAN todavía

    Layout->>Storage: OnAfterRenderAsync -> GetItem("sessionToken")
    Storage-->>Layout: Retorna Token
    Layout->>Token: SetToken(Token)
    
    Layout->>Layout: IsReady = TRUE -> StateHasChanged()

    Note over Body: ✅ AHORA SÍ SE CREAN LAS PÁGINAS
    Body->>Token: GetToken() -> ¡ÉXITO GARANTIZADO!
```

## 4. Plan de Acción Inmediato
1.  Modificar `MainLayout.razor`.
2.  Encapsular `@Body` dentro de un bloque `@if (isReady)`.
3.  Mostrar un `Spinner` de carga elegante mientras `isReady` es false.
4.  Esto eliminará el 100% de las condiciones de carrera en el arranque.
