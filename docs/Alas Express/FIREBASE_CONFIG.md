# 🔥 CONFIGURACIÓN DE FIREBASE CLOUD MESSAGING (FCM)

## 📋 ESTADO ACTUAL

✅ Service Account configurado (`firebase-service-account.json`)
✅ Backend preparado con `PushService.cs` para enviar notificaciones
❌ **FALTA**: Configuración web para el frontend

---

## 🔑 CREDENCIALES NECESARIAS

Para que las notificaciones funcionen, necesitas obtener las siguientes credenciales de **Firebase Console**:

### 1. **Firebase Web App Config**
Ve a: [Firebase Console](https://console.firebase.google.com/) → Tu Proyecto: **alasexpresspro** → ⚙️ **Project Settings** → **General** → **Your apps**

Si no tienes una app web, crea una:
1. Haz clic en **Add app** (Agregar aplicación)
2. Selecciona el ícono **</>** (Web)
3. Dale un nombre: `Alas Express Web`
4. **NO** marques "Also set up Firebase Hosting"
5. Copia las credenciales que aparecen

**Credenciales a copiar**:
```javascript
const firebaseConfig = {
  apiKey: "AIza....",                    // ⬅️ COPIAR ESTO
  authDomain: "alasexpresspro.firebaseapp.com",
  projectId: "alasexpresspro",           // ✅ Ya lo tenemos
  storageBucket: "alasexpresspro.appspot.com",
  messagingSenderId: "123456789012",     // ⬅️ COPIAR ESTO
  appId: "1:123456789012:web:abc..."     // ⬅️ COPIAR ESTO
};
```

### 2. **VAPID Key (Web Push Certificate)**
Ve a: [Firebase Console](https://console.firebase.google.com/) → Tu Proyecto → ⚙️ **Project Settings** → **Cloud Messaging** → **Web Push certificates**

Si no tienes una VAPID key:
1. Haz clic en **Generate key pair**
2. Copia la **Key pair** que se genera (empieza con `B...`)

**VAPID Key a copiar**:
```
BMxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## 📝 ARCHIVOS A ACTUALIZAR

Una vez que tengas las credenciales, actualiza estos archivos:

### 1. `/SampleApp/FrontEnd/wwwroot/js/fcm-helper.js`

Reemplaza:
```javascript
const firebaseConfig = {
    apiKey: "TU_API_KEY_AQUI",           // ⬅️ Pegar aquí
    authDomain: "alasexpresspro.firebaseapp.com",
    projectId: "alasexpresspro",
    storageBucket: "alasexpresspro.appspot.com",
    messagingSenderId: "TU_SENDER_ID_AQUI",  // ⬅️ Pegar aquí
    appId: "TU_APP_ID_AQUI"               // ⬅️ Pegar aquí
};
```

Y más abajo:
```javascript
const token = await messaging.getToken({
    vapidKey: 'TU_VAPID_KEY_AQUI'  // ⬅️ Pegar VAPID key aquí
});
```

### 2. `/SampleApp/FrontEnd/wwwroot/sw.js`

Reemplaza:
```javascript
const firebaseConfig = {
    apiKey: "TU_API_KEY_AQUI",           // ⬅️ Pegar las MISMAS credenciales
    authDomain: "alasexpresspro.firebaseapp.com",
    projectId: "alasexpresspro",
    storageBucket: "alasexpresspro.appspot.com",
    messagingSenderId: "TU_SENDER_ID_AQUI",
    appId: "TU_APP_ID_AQUI"
};
```

---

## ✅ PASOS PARA CONFIGURAR

1. **Ir a Firebase Console**
   - URL: https://console.firebase.google.com/
   - Proyecto: `alasexpresspro`

2. **Obtener credenciales web** (Project Settings → General → Your apps)
   - `apiKey`
   - `messagingSenderId`
   - `appId`

3. **Generar VAPID Key** (Project Settings → Cloud Messaging → Web Push certificates)
   - Generar par de claves
   - Copiar la key

4. **Actualizar archivos**
   - `fcm-helper.js` (líneas 9-15 y línea 140)
   - `sw.js` (líneas 7-13)

5. **Reiniciar servicios**
   ```bash
   ./restart-clean.sh
   ```

6. **Probar notificaciones**
   - Abrir https://CODESPACE_URL:8081
   - Iniciar sesión como Cliente o Conductor
   - Aceptar permiso de notificaciones
   - Crear un turno → Confirmar → Debe llegar notificación

---

## 🚀 COMANDOS RÁPIDOS

```bash
# Reiniciar servicios después de actualizar credenciales
cd /workspaces/dotnet-codespaces
./restart-clean.sh

# Ver logs del backend
tail -f /tmp/backend.log | grep -E "FCM|Push|Notification"

# Limpiar service workers en el navegador (Consola)
navigator.serviceWorker.getRegistrations().then(r => r.forEach(x => x.unregister()))
```

---

## 🔍 VERIFICACIÓN

Después de configurar, verifica en la consola del navegador:
```
✅ Firebase App inicializado
✅ Firebase Messaging inicializado
✅ Service Worker registrado
✅ FCM Token obtenido: ey...
```

---

## ⚠️ PROBLEMAS COMUNES

### "Firebase Messaging no está inicializado"
- Verifica que copiaste bien las credenciales
- Asegúrate de estar en HTTPS (obligatorio para FCM)

### "Error al obtener FCM Token"
- Verifica que generaste la VAPID key
- Asegúrate de que el dominio está autorizado en Firebase Console

### "No aparece la solicitud de permiso"
- Limpia service workers: `navigator.serviceWorker.getRegistrations().then(r => r.forEach(x => x.unregister()))`
- Recarga la página con Ctrl+Shift+R (hard refresh)

---

## 📚 DOCUMENTACIÓN

- [Firebase Setup for Web](https://firebase.google.com/docs/web/setup)
- [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging/js/client)
- [VAPID Keys](https://firebase.google.com/docs/cloud-messaging/js/client#configure_web_credentials_with_fcm)
