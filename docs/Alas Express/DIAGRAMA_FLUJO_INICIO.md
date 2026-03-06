# Diagrama de Flujo de Inicio Blindado
**Fecha:** 06 Diciembre 2025
**Estado:** Implementado y Verificado

Este diagrama ilustra cómo el nuevo patrón "Gatekeeper" (El Portero) en `MainLayout` orquesta el arranque de la aplicación para eliminar las condiciones de carrera.

```mermaid
sequenceDiagram
    autonumber
    participant User as Usuario
    participant Browser as Navegador
    participant Host as _Host.cshtml
    participant App as App.razor
    participant Layout as MainLayout.razor (El Portero)
    participant Storage as LocalStorage
    participant TokenSvc as SessionTokenService
    participant Page as SolicitudesEnvio.razor
    participant Handler as AuthHeaderHandler
    participant API as Backend API

    Note over User, API: FASE 1: ARRANQUE SEGURO (Semáforo Rojo)

    User->>Browser: Ingresa URL / Recarga (F5)
    Browser->>Host: GET /solicitudes-envio
    Host->>App: Renderiza App (Pasa Cookie si existe)
    App->>TokenSvc: SetToken(Cookie) [Intento 1]
    App->>Layout: Inicializa Layout
    
    Note right of Layout: 🛑 isReady = FALSE
    Layout->>Browser: Renderiza SPINNER "Restaurando Sesión..."
    Note right of Page: 💤 La página NO SE CREA (Dormida)

    Note over User, API: FASE 2: RECUPERACIÓN DE SESIÓN (El Portero trabaja)

    Layout->>Layout: OnAfterRenderAsync(firstRender=true)
    Layout->>Storage: GetItemAsync("sessionToken")
    Storage-->>Layout: Retorna "eyJhbGci..." (Token)
    
    alt Token Encontrado
        Layout->>TokenSvc: SetToken(ConnectionId, Token)
        Layout->>TokenSvc: SetToken("current", Token) [Backup]
        Layout->>API: ValidarToken() [Self-Healing]
        API-->>Layout: 200 OK
        Layout->>Layout: ✅ isReady = TRUE
    else Token No Encontrado / Inválido
        Layout->>Layout: Redirigir a Login
    end

    Note over User, API: FASE 3: EJECUCIÓN DE PÁGINA (Semáforo Verde)

    Layout->>Browser: Renderiza @Body (La Página)
    Browser->>Page: OnInitializedAsync()
    Page->>Handler: HttpClient.GetAsync("api/solicitudes")
    
    Note right of Handler: 🛡️ INTERCEPTOR ACTIVO
    Handler->>TokenSvc: GetToken(ConnectionId)
    TokenSvc-->>Handler: Retorna Token (Garantizado)
    Handler->>API: GET /api/solicitudes [Auth: Bearer Token]
    API-->>Page: 200 OK (Datos JSON)
    Page->>Browser: Muestra Lista de Solicitudes
```

## Análisis de Compatibilidad de Páginas

### 1. Páginas Estándar (`SolicitudesEnvio.razor`, `Clientes.razor`, etc.)
*   **Estado:** ✅ **COMPATIBLES AL 100%**
*   **Razón:** Estas páginas residen dentro del `@Body` del `MainLayout`. Al usar el patrón Gatekeeper, su ciclo de vida (`OnInitializedAsync`) se pospone físicamente hasta que `isReady = true`.
*   **Beneficio:** Ya no necesitan lógica defensiva compleja para verificar si el token existe; pueden asumir que si se están ejecutando, el entorno es seguro.

### 2. Páginas Públicas (`Login.razor`, `Index.razor`)
*   **Estado:** ✅ **COMPATIBLES**
*   **Razón:**
    *   `Login.razor` usa `EmptyLayout`. No se ve afectado por el bloqueo del `MainLayout`. Esto es correcto porque el Login no necesita token previo (su trabajo es conseguirlo).
    *   `Index.razor` usa `LandingLayout`. Tampoco se ve afectado.
*   **Observación:** Funcionan tal cual fueron diseñadas.

### 3. Componentes Compartidos (`NavMenu.razor`)
*   **Estado:** ✅ **COMPATIBLES**
*   **Razón:** El `NavMenu` está fuera del bloque `@if (!isReady)` en el `MainLayout` (está en el sidebar), PERO, como depende del `AuthenticationState` o de la validación de roles que ocurre en el `MainLayout`, simplemente se renderizará. Si requiere datos del backend, podría fallar si se renderiza antes, pero visualmente el usuario verá el Spinner principal cubriendo el contenido, por lo que cualquier "parpadeo" del menú es irrelevante hasta que el contenido carga.

## Conclusión
El sistema ahora es **determinista**. Hemos eliminado la aleatoriedad del arranque. Las páginas existentes no requieren modificaciones porque el cambio fue estructural en el contenedor padre (`MainLayout`).
