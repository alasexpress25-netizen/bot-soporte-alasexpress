# Guía de Configuración de Firebase - ServicePro

## 🔥 ¿Qué es Firebase?

Firebase es la plataforma de Google que ServicePro usa para:
- **Almacenar tus datos** (turnos, clientes, servicios)
- **Sincronizar en tiempo real** entre dispositivos
- **Autenticación segura** (login con Google)
- **Notificaciones push** a tus clientes
- **Backups automáticos** de tu información

---

## 🚀 Opciones de Configuración

### Opción 1: Nosotros lo configuramos (RECOMENDADO)

Esta es la opción más fácil y la que recomendamos para la mayoría de usuarios.

#### ¿Cómo funciona?
1. Al abrir la app por primera vez, verás la pantalla **"Configurar Firebase"**
2. Completá el formulario con tus datos:
   - Nombre del negocio
   - Tu email
   - Teléfono de contacto
3. Tocá **"Enviar solicitud"**
4. Nosotros crearemos tu base de datos Firebase
5. Recibirás un **email de confirmación** cuando esté listo
6. Volvé a la app y tocá **"Verificar Configuración"**

#### ¿Cuánto demora?
- **Configuración estándar**: 24-48 horas hábiles
- **Configuración express**: 2-4 horas (consultar costo adicional)

#### ¿Qué incluye?
- Proyecto Firebase creado a tu nombre
- Base de datos Firestore configurada
- Autenticación con Google habilitada
- Reglas de seguridad configuradas
- Notificaciones push habilitadas

---

### Opción 2: Crear tu propia cuenta Firebase (Avanzado)

Si tenés conocimientos técnicos y preferís manejar tu propia cuenta Firebase, podés hacerlo vos mismo.

#### Paso 1: Crear cuenta en Firebase
1. Andá a **https://console.firebase.google.com**
2. Iniciá sesión con tu cuenta de Google
3. Si no tenés cuenta Google, creá una primero

#### Paso 2: Crear un proyecto nuevo
1. Hacé clic en **"Agregar proyecto"** o **"Add project"**
2. Escribí un nombre para tu proyecto (ej: "mi-peluqueria")
3. Podés desactivar Google Analytics si querés (no es necesario)
4. Hacé clic en **"Crear proyecto"**
5. Esperá a que se cree (30 segundos aproximadamente)

#### Paso 3: Configurar Firestore Database
1. En el menú lateral, hacé clic en **"Firestore Database"**
2. Hacé clic en **"Crear base de datos"**
3. Seleccioná **"Iniciar en modo de producción"**
4. Elegí la ubicación del servidor:
   - Para Argentina/Sudamérica: `southamerica-east1` (São Paulo)
   - Para México/Norteamérica: `us-central1`
   - Para España/Europa: `europe-west1`
5. Hacé clic en **"Habilitar"**

#### Paso 4: Configurar Authentication
1. En el menú lateral, hacé clic en **"Authentication"**
2. Hacé clic en **"Comenzar"** o **"Get started"**
3. En la pestaña **"Sign-in method"**, habilitá:
   - **Google** (recomendado)
   - **Email/Password** (opcional)
4. Para Google:
   - Hacé clic en Google
   - Activá el switch
   - Agregá un email de soporte
   - Guardá

#### Paso 5: Registrar la app Android
1. En la página principal del proyecto, hacé clic en el ícono de **Android**
2. Completá:
   - Package name: `com.peluqueria.app`
   - App nickname: El nombre de tu negocio
   - SHA-1: (te explicamos abajo cómo obtenerlo)
3. Hacé clic en **"Registrar app"**
4. Descargá el archivo **`google-services.json`**
5. Guardá este archivo, lo vas a necesitar

#### Paso 6: Obtener el SHA-1 (para login con Google)
El SHA-1 es una "huella digital" de la app. Para obtenerla:

**Opción A - Desde Android Studio:**
1. Abrí Android Studio
2. Andá a Gradle > app > Tasks > android > signingReport
3. Copiá el SHA-1 que aparece

**Opción B - Desde la terminal:**
```bash
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

#### Paso 7: Configurar reglas de seguridad
1. En Firestore, andá a la pestaña **"Reglas"**
2. Reemplazá las reglas con estas (básicas):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```
3. Hacé clic en **"Publicar"**

#### Paso 8: Enviarnos los datos
Una vez que tengas todo configurado, contactanos con:
- **ID del proyecto** (lo ves en la configuración del proyecto)
- **Archivo google-services.json**
- **Tu email de Firebase**

Nosotros vincularemos tu proyecto con la app.

---

## ❓ Preguntas Frecuentes sobre Firebase

### ¿Firebase es gratis?
Firebase tiene un **plan gratuito (Spark)** que es suficiente para la mayoría de negocios pequeños y medianos. Incluye:
- 1 GB de almacenamiento
- 50,000 lecturas/día
- 20,000 escrituras/día
- 20,000 eliminaciones/día

### ¿Qué pasa si supero el límite gratuito?
Firebase te avisará antes de cobrarte. Podés configurar alertas de presupuesto. Para un salón promedio, es muy difícil superar los límites gratuitos.

### ¿Mis datos son privados?
Sí, cada negocio tiene su propia base de datos aislada. Nadie más puede ver tus datos.

### ¿Puedo migrar mis datos después?
Sí, los datos de Firebase se pueden exportar. Contactanos si necesitás migrar.

### ¿Qué pasa si cierro mi negocio?
Podés eliminar el proyecto de Firebase cuando quieras. También podés exportar tus datos antes.

### ¿Necesito tarjeta de crédito para Firebase?
No para el plan gratuito. Solo si querés habilitar el plan de pago (Blaze) necesitás agregar una forma de pago.

---

## 🛠️ Problemas Comunes

### "Error de configuración de Firebase"
1. Verificá tu conexión a internet
2. Esperá unos minutos y volvé a intentar
3. Si configuraste vos mismo, verificá que el `google-services.json` sea correcto

### "No se puede conectar con el servidor"
1. Firebase puede estar en mantenimiento (raro)
2. Verificá tu conexión a internet
3. Reiniciá la app

### "Autenticación fallida"
1. Verificá que la autenticación con Google esté habilitada en Firebase
2. Verificá que el SHA-1 esté registrado correctamente
3. Contactá a soporte con el error específico

### Mi configuración quedó pendiente hace más de 48 hs
Contactanos urgente:
- **Email**: alasexpress25@gmail.com
- **WhatsApp**: +54 9 11 3465-9651

---

## 📞 ¿Necesitás ayuda?

Si tenés dudas sobre la configuración de Firebase:
- **Email**: alasexpress25@gmail.com
- **WhatsApp**: +54 9 11 3465-9651
- **Web**: https://alasexpressweb.com

**Recomendación**: Si no tenés experiencia técnica, elegí la **Opción 1** (nosotros lo configuramos). Es más rápido y evitás errores.
