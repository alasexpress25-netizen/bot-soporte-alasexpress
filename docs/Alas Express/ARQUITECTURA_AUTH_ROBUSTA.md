# Arquitectura de Autenticación Robusta (Insumergible)
**Fecha:** 06 Diciembre 2025
**Estado:** Implementado

## Problema Original
La aplicación sufría de fragilidad en la autenticación. Los usuarios experimentaban "listas vacías" (clientes, pedidos, etc.) de forma aleatoria.
- **Causa Raíz:** Los servicios del Frontend (Blazor Server) usaban `CookieHandler` para autenticarse contra la API Backend.
- **Fallo:** Las cookies a veces no se enviaban correctamente en las peticiones HTTP internas (Server-to-Server) debido a políticas de navegador, latencia en la sincronización de cookies o pérdida de contexto en SignalR.
- **Síntoma:** La API devolvía `401 Unauthorized`. Los servicios (`ClienteService`, etc.) capturaban la excepción y devolvían listas vacías silenciosamente.

## Solución Implementada: Inyección Explícita de Headers
Se ha eliminado la dependencia de las cookies para la comunicación interna Blazor -> API. Ahora se utiliza un mecanismo de **Inyección de Token Bearer**.

### Componentes Clave

1.  **`SessionTokenService` (Scoped)**
    *   Almacena el Token JWT en la memoria RAM del servidor, asociado al circuito del usuario.
    *   Se alimenta en el Login y se restaura tras recargas (F5) mediante `App.razor`.

2.  **`AuthHeaderHandler` (DelegatingHandler)**
    *   **Nuevo Middleware HTTP**. Intercepta todas las peticiones salientes de los servicios de datos.
    *   Recupera el token desde `SessionTokenService` usando el `ConnectionId` actual.
    *   Inyecta explícitamente el header: `Authorization: Bearer <token>`.
    *   **Self-Healing:** Si falla la búsqueda por ID, intenta un fallback al token "current".

3.  **`Program.cs` (Refactorizado)**
    *   Se reemplazó `CookieHandler` por `AuthHeaderHandler` en la configuración de TODOS los `HttpClient`.

### Flujo de Datos "Insumergible"

1.  **Login:**
    *   Usuario se loguea -> `AuthService` obtiene JWT.
    *   Guarda JWT en Cookie (para persistencia F5).
    *   Guarda JWT en `SessionTokenService` (para uso inmediato).

2.  **Navegación (SPA):**
    *   Usuario va a "Clientes".
    *   `ClienteService` llama a API.
    *   `AuthHeaderHandler` intercepta, pone el Token en el Header.
    *   API recibe Token válido. **Éxito garantizado**.

3.  **Recarga (F5):**
    *   Navegador envía Cookie a `_Host.cshtml`.
    *   `_Host.cshtml` pasa el token a `App.razor`.
    *   `App.razor` repuebla `SessionTokenService`.
    *   El sistema vuelve al estado operativo automáticamente.

## Ventajas
*   **Independencia del Navegador:** No importa si el navegador bloquea cookies de terceros o tiene políticas estrictas. La comunicación interna usa memoria del servidor.
*   **Eliminación de Errores Silenciosos:** Al garantizar el envío del token, se eliminan los 401 espurios y las listas vacías.
*   **Robustez:** El sistema es tolerante a fallos de cookies en tiempo de ejecución.

## Archivos Modificados
*   `BackEnd/Program.cs`: Reemplazo masivo de handlers.
*   `BackEnd/FrontendServices/AuthHeaderHandler.cs`: Lógica de inyección.
