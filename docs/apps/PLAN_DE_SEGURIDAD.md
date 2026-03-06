# PLAN MAESTRO: Arquitectura de Seguridad Híbrida (AlasExpress)

## Objetivo
Implementar un sistema de autenticación "Bimodal" que sirva simultáneamente para la Web actual (Blazor) y futuras Apps Móviles (Android/iOS), eliminando problemas de seguridad (XSS) y usabilidad (401 loops).

## Estrategia Central
1.  **Web (Blazor):** Usará **HttpOnly Cookies**. El navegador gestiona la seguridad automáticamente. (Máxima seguridad, cero código en UI).
2.  **Móvil (Futuro):** Usará **Bearer Tokens** en Headers. (Estándar nativo).
3.  **Backend (API):** Será "bilingüe", aceptando credenciales de ambas fuentes.

---

## PASO 1: Backend - Enseñar a la API a ser Bilingüe
**Archivo:** `Program.cs` (API)
**Acción:** Modificar la configuración de `AddJwtBearer`.

**Lógica a implementar:**
El evento `OnMessageReceived` debe tener esta prioridad:
1.  Buscar token en Header `Authorization` (Para Móvil).
2.  Si no existe, buscar token en Cookie `AuthToken` (Para Web).

## PASO 2: Backend - Login Seguro
**Archivo:** `Controllers/AuthController.cs` (Endpoint Login)
**Acción:** Al loguear exitosamente:
1.  Generar el JWT.
2.  Crear una `CookieOptions` con: `HttpOnly=true`, `Secure=true`, `SameSite=Strict`, `Expires=7d`.
3.  Escribir el token en la respuesta como Cookie (`Response.Cookies.Append`).
4.  Devolver TAMBIÉN el token en el cuerpo JSON (para que la futura App móvil lo capture).

## PASO 3: Frontend - Limpieza y Simplificación
**Archivo:** `Client/Program.cs` y `Interceptors`
**Acción:** 
1.  **ELIMINAR** lógica de LocalStorage para guardar tokens (ya no es necesario, es inseguro).
2.  **ELIMINAR** inyección manual de Headers en cada petición (la cookie viaja sola).
3.  **MANTENER** solo el manejo de error 401 (para redirigir al login).

## PASO 4: Seguridad Perimetral ("Misiles")
**Archivo:** `Program.cs` (API)
**Acción:** Implementar **Rate Limiting** global.
- Límite: 100 peticiones por minuto por IP.
- Objetivo: Prevenir ataques de fuerza bruta y DoS sin afectar la experiencia de usuario (UX).

## PASO 5: Bloqueo de Navegación (UX)
**Archivo:** `App.razor` (Cliente)
**Acción:** Envolver el Router en `<AuthorizeRouteView>`.
- Objetivo: Si un usuario pega una URL interna en el navegador sin login (sin cookie), es rebotado inmediatamente antes de cargar la pantalla.

---
**Instrucción para Copilot:**
Cuando se te pida implementar una tarea, consulta este archivo para mantener la consistencia de la arquitectura híbrida y no reintroducir LocalStorage ni Cookies no seguras.