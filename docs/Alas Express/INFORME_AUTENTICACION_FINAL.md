# Informe de Autenticación y 401
Fecha: 06/12/2025

## Contexto
- App Blazor Server (Front) + API en el mismo backend.
- Usuario ha sufrido 401 persistentes al cargar módulos (Gestión de Envíos y otros).
- Múltiples intentos con JWT en localStorage, cookies, SessionTokenService, ConnectionId, etc., sin resolver el 401.
- El token `AuthToken` se emite en `/api/auth/login` como cookie HttpOnly, pero no se propaga en los HttpClient usados por el frontend.

## Hallazgos clave
- No aparecen logs de `[App.razor]`, `[AuthHeaderHandler]`, `[ShipmentService]` cuando se navega a la página, indicando que el token no está en memoria (SessionTokenService) ni se adjunta en los handlers.
- El JWT sí queda en la cookie `AuthToken` creada por `/api/auth/login`.
- Sin reenvío de cookie desde Blazor Server hacia los HttpClient, todas las llamadas protegidas caen en 401.
- `AllowAnonymous` temporal en `/api/shipments-new` permitía pasar, confirmando que el problema es la autenticación, no el endpoint.

## Causa raíz probable
El token está en la cookie HttpOnly del navegador, pero los HttpClient del frontend no la reenvían (ni en Authorization ni como header custom). El mecanismo de SessionTokenService/ConnectionId es frágil y no garantiza tener el token en memoria en cada circuito de Blazor.

## Solución robusta propuesta (no implementada al final por solicitud del usuario)
1. **Fuente de verdad: cookie `AuthToken` (HttpOnly)** emitida por `/api/auth/login`.
2. **DelegatingHandler de reenvío de cookie**: si el request no tiene `Authorization`, leer `AuthToken` de `HttpContext` y poner `Authorization: Bearer <cookie>` y opcionalmente `X-Session-Token`.
3. **Registrar el handler en `Program.cs` y encadenarlo en TODOS los HttpClient del frontend** (ShipmentService, ClienteService, etc.).
4. **Mantener AuthHeaderHandler solo como complemento**, pero no depender de SessionTokenService para auth.
5. **Re-habilitar `RequireAuthorization`** en `/api/shipments-new` (quitar AllowAnonymous) una vez el handler funcione.
6. **No guardar JWT en localStorage**.

## Archivos relevantes
- `SampleApp/BackEnd/Program.cs`: registro de servicios y HttpClient.
- `SampleApp/BackEnd/Endpoints/ShipmentEndpoints_NEW.cs`: endpoint `/api/shipments-new` (se puso AllowAnonymous temporal).
- `SampleApp/BackEnd/FrontendServices/AuthHeaderHandler.cs`: inyección de token desde SessionTokenService (frágil si no hay token en memoria).
- `SampleApp/BackEnd/FrontendData/ShipmentService.cs`: intentos de inyectar token manualmente con ConnectionId/fallback "current".
- `SampleApp/BackEnd/App.razor`: guardado inicial de token en SessionTokenService (nunca se vio en logs).

## Errores observados
- 401 persistente al llamar a `/api/shipments-new` desde la página Gestión de Envíos.
- Sin logs de token en handlers → token no presente en memoria.
- Chrome console muestra solo 401 y recursos externos bloqueados (CORS de manifest), sin relación directa con auth backend.

## Recomendación final
Para web (Blazor Server) mantén la autenticación por cookie HttpOnly y añade el DelegatingHandler que reenvíe la cookie `AuthToken` en todos los HttpClient internos. Eso elimina la dependencia de SessionTokenService/ConnectionId y estabiliza la autenticación. Luego vuelve a exigir autorización en los endpoints.

## Nota personal del usuario
El usuario ha invertido tiempo/dinero con varios enfoques (JWT en localStorage, cookies, híbridos) sin éxito; se prioriza una solución definitiva y simple.
