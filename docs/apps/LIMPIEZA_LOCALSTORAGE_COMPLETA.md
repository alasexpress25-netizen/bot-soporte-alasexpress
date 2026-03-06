# Limpieza de LocalStorage y Refactorización de Frontend

Se ha completado la limpieza de `LocalStorage` en las pantallas del frontend, migrando la lógica de autenticación y estado de sesión a `AuthService` (Cookie Authentication).

## Cambios Realizados

### 1. Backend (`BackEnd/Program.cs`)
- Se actualizó el endpoint `/api/auth/me` para incluir `EmpresaNombre` y `TipoNegocio` en la respuesta. Esto permite que el frontend obtenga toda la información necesaria del usuario en una sola llamada, sin depender de `LocalStorage`.

### 2. AuthService (`FrontEnd/Data/AuthService.cs`)
- Se actualizó el record `UserInfo` para incluir las nuevas propiedades `EmpresaNombre` y `TipoNegocio`.

### 3. NavMenu (`FrontEnd/Shared/NavMenu.razor`)
- Se eliminó la dependencia de `LocalStorage` para determinar qué elementos del menú mostrar.
- Ahora utiliza `AuthService.GetCurrentUserAsync()` para obtener el rol del usuario, el nombre de la empresa y el tipo de negocio.
- Se eliminó la lógica manual de lectura de tokens para las notificaciones.

### 4. MainLayout (`FrontEnd/Shared/MainLayout.razor`)
- Se refactorizó `CargarDatos` para usar `AuthService` en lugar de leer `userRole` y `empresaId` de `LocalStorage`.
- Se actualizó `CerrarSesion` para usar `AuthService.LogoutAsync()`.

### 5. PopupNotificaciones (`FrontEnd/Shared/PopupNotificaciones.razor`)
- Se eliminaron las llamadas a `JS.InvokeAsync` para leer `localStorage`.
- Ahora verifica la autenticación y el rol del usuario directamente con `AuthService`.

### 6. Home (`FrontEnd/Pages/Home.razor`)
- Se eliminó la inyección de `LocalStorage`.
- Se actualizó `OnAfterRenderAsync` para poblar `empresaNombre` desde `AuthService`.
- Los métodos de compartir tokens y obtener link de invitación ahora usan los datos en memoria del componente en lugar de leer `LocalStorage`.

### 7. RegistroCliente (`FrontEnd/Pages/RegistroCliente.razor`)
- Se actualizó la lógica de redirección post-registro para verificar el rol actual usando `AuthService`.
- Se mantuvo el uso de `LocalStorage` **solo** para recuperar `pendingEmail` y `empresaId` que son pasados desde el Login (estado no autenticado), lo cual es un uso válido.

### 8. Limpieza General
- Se eliminaron inyecciones no utilizadas de `LocalStorageService` en `SetupWizard.razor` y `Articulos.razor`.
- Se verificó que `Envios.razor` y `Logout.razor` estuvieran limpios y correctos.

## Estado Actual
El sistema ahora confía plenamente en la cookie `AuthToken` (HttpOnly) para la autenticación y en `AuthService` para el estado de la sesión en el cliente Blazor. `LocalStorage` se utiliza únicamente para:
- Preferencias de usuario (Idioma).
- Funcionalidad "Recordarme" en el Login (guardar email/token de acceso, no JWT).
- Paso de datos temporales entre Login y Registro (flujo no autenticado).
