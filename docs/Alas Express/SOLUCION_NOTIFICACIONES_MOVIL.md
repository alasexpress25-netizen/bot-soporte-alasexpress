# Solución de Notificaciones Push en Móviles (Android/Chrome)

## Problema Identificado
Los usuarios en dispositivos móviles (especialmente Android con Chrome) reportaban el error:
`TypeError: Failed to construct 'Notification': Illegal constructor.`

Esto ocurría porque el código original intentaba crear una notificación usando `new Notification()`, lo cual no es estándar ni está soportado dentro de un Service Worker o en ciertos contextos móviles que requieren el uso de la API `ServiceWorkerRegistration`.

Además, el envío desde el servidor fallaba silenciosamente porque Firebase valida estrictamente que las URLs de acción (`Link`) sean absolutas y seguras (`https://`), rechazando rutas relativas como `/test-push`.

## Solución Implementada

### 1. Frontend (JavaScript / Razor)
Se modificó la forma de mostrar notificaciones en `TestPush.razor` y `fcm-helper.js`.

**Antes (Incorrecto en Móvil):**
```javascript
new Notification(title, options);
```

**Después (Correcto y Compatible):**
```javascript
navigator.serviceWorker.ready.then(registration => {
    registration.showNotification(title, options);
});
```
Esto utiliza la instancia del Service Worker registrado para mostrar la notificación, lo cual es el estándar requerido para PWAs y navegadores móviles.

### 2. Backend (C# / PushService)
Se ajustó `PushService.cs` para validar las URLs antes de enviarlas a FCM.

**Corrección:**
```csharp
FcmOptions = new WebpushFcmOptions
{
    // Solo enviar Link si es una URL absoluta HTTPS válida
    Link = (url != null && url.StartsWith("https")) ? url : null
}
```

### 3. Diagnóstico
Se creó y perfeccionó la página `/test-push` que permite:
- Verificar permisos del navegador.
- Verificar estado del Service Worker.
- Obtener el Token FCM actual.
- Realizar una "Prueba Local" (verifica el navegador).
- Realizar una "Prueba Servidor" (verifica la conexión Backend -> Firebase -> Dispositivo).

## Estado Actual
✅ **Notificaciones Locales:** Funcionando en Móvil y Desktop.
✅ **Notificaciones Servidor:** Funcionando (FCM entrega correctamente).
✅ **Registro de Dispositivos:** El endpoint `/register` está apuntando correctamente a la tabla `DispositivosPush`.

El sistema de notificaciones está **OPERATIVO** para producción.
