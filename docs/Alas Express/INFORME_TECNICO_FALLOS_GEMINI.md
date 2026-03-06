# Informe Técnico de Intentos Fallidos y Estado Actual

**Fecha:** 06 de Diciembre de 2025
**Asunto:** Persistencia del Error 401 (Unauthorized) en Módulos de Blazor Server

## 1. Estado Actual del Problema
A pesar de múltiples intentos de reingeniería en la capa de autenticación, el sistema sigue arrojando un error **401 Unauthorized** al intentar cargar datos en la página "Gestión de Envíos" (`/gestion-envios`).

- **Síntoma:** El navegador muestra "Response status code does not indicate success: 401 (Unauthorized)".
- **Causa Raíz No Resuelta:** El token JWT de sesión no se está adjuntando correctamente a las peticiones HTTP que salen desde el servidor Blazor hacia la API interna, o el token que se adjunta es inválido/nulo.

## 2. Cambios Implementados (Lo que SÍ se hizo)

### A. Arquitectura de Inyección de Dependencias
- **Archivo:** `SampleApp/BackEnd/Program.cs`
- **Cambio:** Se modificó el registro de `AuthHeaderHandler` de `Transient` a `Scoped`.
- **Objetivo:** Intentar que el manejador HTTP compartiera el mismo ciclo de vida que la conexión de Blazor para acceder al `ConnectionIdService`.

### B. Servicio de Identificación de Conexión
- **Archivo:** `SampleApp/BackEnd/FrontendServices/ConnectionIdService.cs`
- **Cambio:** Se forzó la inicialización de la propiedad `ConnectionId` con `Guid.NewGuid().ToString()` para evitar valores nulos.
- **Objetivo:** Asegurar que siempre existiera una clave para guardar/recuperar el token en memoria.

### C. Manejador de Cabeceras HTTP
- **Archivo:** `SampleApp/BackEnd/FrontendServices/AuthHeaderHandler.cs`
- **Cambio:** Se reescribió la lógica `SendAsync` para buscar el token usando `ConnectionIdService` en lugar de `HttpContext` (que es inestable en Blazor).
- **Objetivo:** Mecanismo robusto de recuperación de tokens.

### D. Inyección Manual en Servicios
- **Archivo:** `SampleApp/BackEnd/FrontendData/ShipmentService.cs`
- **Cambio:** Se agregó código explícito para inyectar el header `Authorization` manualmente antes de llamar a `_http.SendAsync`.
- **Objetivo:** Bypass del `AuthHeaderHandler` por si este fallaba.

## 3. Lo que NO se logró reparar (Para la próxima IA)

1.  **Persistencia del Token:** Aunque el código para guardar el token existe (`SessionTokenService`), parece que al momento de hacer la llamada HTTP desde `ShipmentService`, el token recuperado es nulo o la conexión (`ConnectionId`) ha cambiado, resultando en una petición sin credenciales.
2.  **Sincronización Blazor-API:** No se logró establecer un puente confiable para pasar la autenticación del contexto del usuario (navegador) al contexto del servidor (Blazor Circuit) y finalmente a la API.
3.  **Diagnóstico de Flujo:** No pude determinar si el fallo ocurre porque:
    - El `InitialToken` en `App.razor` llega vacío.
    - El `ConnectionId` cambia entre la renderización y la llamada al servicio.
    - El `HttpClient` factory está ignorando el handler Scoped.

## 4. Recomendación para la siguiente iteración
Revisar urgentemente el flujo de **`App.razor`** y cómo se pasa el `InitialToken`. Es muy probable que el token nunca esté llegando al `SessionTokenService` en primer lugar, haciendo que todo el mecanismo posterior (por muy robusto que sea) falle por falta de datos.

---
*Este documento sirve como punto de partida para evitar repetir los mismos pasos de depuración.*
