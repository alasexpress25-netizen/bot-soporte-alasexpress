# 🚀 SOLUCIÓN NOTIFICACIONES PUSH - FIREBASE FCM

## ✅ LO QUE SE HIZO

He **consolidado todo en Firebase Cloud Messaging (FCM)** y removido OneSignal para eliminar conflictos.

### Cambios realizados:

1. ✅ **Creado** `fcm-helper.js` - JavaScript para manejar FCM en el frontend
2. ✅ **Actualizado** `_Host.cshtml` - Carga Firebase SDK en lugar de OneSignal
3. ✅ **Actualizado** `sw.js` - Service Worker para FCM
4. ✅ **Actualizado** `PopupNotificaciones.razor` - Usa endpoints `/api/push/` en lugar de OneSignal
5. ✅ **Backend** ya está configurado con `PushService.cs` que usa FCM

---

## 🔑 PASO 1: OBTENER CREDENCIALES DE FIREBASE

**⚠️ IMPORTANTE**: Antes de iniciar los servicios, necesitas configurar las credenciales de Firebase.

### 📱 Ve a Firebase Console:
https://console.firebase.google.com/

1. **Selecciona tu proyecto**: `alasexpresspro`

2. **Obtener Web App Config**:
   - Ve a ⚙️ **Project Settings** → **General**
   - En "Your apps", si no tienes una app web:
     - Haz clic en **</>** (Web)
     - Nombre: `Alas Express Web`
     - Copia las credenciales

3. **Generar VAPID Key**:
   - Ve a ⚙️ **Project Settings** → **Cloud Messaging**
   - En "Web Push certificates", haz clic en **Generate key pair**
   - Copia la key generada (empieza con `B...`)

---

## ✏️ PASO 2: ACTUALIZAR ARCHIVOS CON CREDENCIALES

### Archivo 1: `/SampleApp/FrontEnd/wwwroot/js/fcm-helper.js`

**Líneas 9-15**: Reemplaza con tus credenciales
```javascript
const firebaseConfig = {
    apiKey: "AIza....",                          // ⬅️ PEGAR AQUÍ
    authDomain: "alasexpresspro.firebaseapp.com",
    projectId: "alasexpresspro",
    storageBucket: "alasexpresspro.appspot.com",
    messagingSenderId: "123456789012",           // ⬅️ PEGAR AQUÍ
    appId: "1:123456789012:web:abc..."           // ⬅️ PEGAR AQUÍ
};
```

**Línea 140**: Reemplaza VAPID Key
```javascript
const token = await messaging.getToken({
    vapidKey: 'BMxxxxxxxxxxxxxxx...'  // ⬅️ PEGAR VAPID KEY AQUÍ
});
```

### Archivo 2: `/SampleApp/FrontEnd/wwwroot/sw.js`

**Líneas 7-13**: Reemplaza con LAS MISMAS credenciales
```javascript
const firebaseConfig = {
    apiKey: "AIza....",                          // ⬅️ MISMAS credenciales
    authDomain: "alasexpresspro.firebaseapp.com",
    projectId: "alasexpresspro",
    storageBucket: "alasexpresspro.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abc..."
};
```

**Línea 169**: También necesitas actualizar VAPID en línea 169 si existe
```javascript
vapidKey: 'BMxxxxxxxxxxxxxxx...'  // ⬅️ MISMA VAPID KEY
```

---

## 🚀 PASO 3: INICIAR SERVICIOS

Después de actualizar las credenciales:

```bash
cd /workspaces/dotnet-codespaces
./restart-clean.sh
```

Esto iniciará:
- **BackEnd**: Puerto 8080
- **FrontEnd**: Puerto 8081

---

## 🧪 PASO 4: PROBAR NOTIFICACIONES

### 1. Abrir la aplicación
```
https://TU-CODESPACE-URL-8081.app.github.dev
```

### 2. Iniciar sesión como Cliente o Conductor

### 3. Aceptar permiso de notificaciones
- Aparecerá un popup pidiendo permiso
- Haz clic en **"Permitir"**

### 4. Verificar en consola del navegador:
```
✅ Firebase App inicializado
✅ Firebase Messaging inicializado
✅ Service Worker registrado
✅ FCM Token obtenido: eyJ...
📱 Registrando dispositivo con FCM Token: ...
✅ Registro exitoso en backend
```

### 5. Probar envío de notificación:
- Como administrador, crea un turno
- Confirma el turno
- El cliente debe recibir una notificación push

---

## 🔍 VERIFICAR QUE FUNCIONA

### En la base de datos:
```sql
SELECT * FROM DispositivosPush;
```
Debe aparecer un registro con:
- `TipoUsuario`: "Cliente" o "Conductor"
- `PlayerId`: El FCM token (largo, empieza con "e...")
- `Activo`: true

### En los logs del backend:
```bash
tail -f /tmp/backend.log | grep -E "FCM|PUSH"
```

Debes ver:
```
[PUSH] 🔔 Registrando dispositivo FCM - Empresa:X, Tipo:Cliente, Usuario:Y
[PUSH] ✅ Dispositivo NUEVO registrado: email@example.com (Cliente)
[FCM] 📤 Enviando notificación a Cliente #Y: Turno Confirmado
[FCM] ✅ Notificación enviada exitosamente
```

---

## ⚠️ SOLUCIÓN DE PROBLEMAS

### "Firebase Messaging no está inicializado"
- Verifica que pegaste bien las credenciales en `fcm-helper.js`
- Asegúrate de estar en **HTTPS** (obligatorio para FCM)

### "Error al obtener FCM Token"
- Verifica que generaste la **VAPID Key** en Firebase Console
- Asegúrate de que el dominio de tu Codespace esté autorizado

### "Unauthorized" al registrar
- Verifica que iniciaste sesión correctamente
- Revisa que la cookie de autenticación esté presente

### El popup no se cierra
- Abre la consola del navegador (F12)
- Busca errores en rojo
- Verifica que el token FCM se haya obtenido

### Service Worker no se actualiza
Ejecuta en la consola del navegador:
```javascript
navigator.serviceWorker.getRegistrations().then(r => r.forEach(x => x.unregister()))
```
Luego recarga con Ctrl+Shift+R (hard refresh)

---

## 📚 DOCUMENTACIÓN ADICIONAL

Ver: `FIREBASE_CONFIG.md` para más detalles sobre la configuración.

---

## 🎯 RESUMEN

1. **Obtener credenciales** de Firebase Console (apiKey, messagingSenderId, appId, VAPID)
2. **Actualizar** `fcm-helper.js` y `sw.js` con las credenciales
3. **Reiniciar** servicios con `./restart-clean.sh`
4. **Probar** abriendo la app, aceptando permisos y creando un turno

¡Listo! Las notificaciones deberían funcionar perfectamente. 🎉
