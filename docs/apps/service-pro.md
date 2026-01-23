# ServicePro - App de Gestión de Turnos

## ¿Qué es ServicePro?

ServicePro es una aplicación móvil profesional diseñada para negocios de servicios como peluquerías, salones de belleza, barberías, spas, consultorios y cualquier negocio que trabaje con turnos y citas.

## 📲 Descarga e Instalación

### ¿Dónde descargo la app?

La app está disponible para **Android** y se puede descargar desde:
- **Web oficial**: https://servicepro-apk-production.up.railway.app
- **Enlace directo APK**: https://servicepro-apk-production.up.railway.app/servicepro.apk

### Requisitos mínimos
- Android 8.0 o superior
- 50 MB de espacio libre
- Conexión a internet

### ¿Cómo instalo la app?

1. **Descargá el archivo APK** desde el enlace de descarga
2. Android te pedirá permiso para **instalar desde fuentes desconocidas**:
   - Andá a **Configuración > Seguridad**
   - Activá **"Orígenes desconocidos"** o **"Instalar apps desconocidas"**
3. Abrí el archivo APK descargado
4. Tocá **"Instalar"**
5. Una vez instalada, abrí la app y ¡listo!

### ¿Es seguro instalar el APK?
Sí, el APK está firmado y verificado por Alas Express Web. Es completamente seguro.

---

## 🔥 Configuración de Firebase (Primera vez)

### ¿Qué es Firebase y por qué lo necesito?

Firebase es el servicio de base de datos en la nube que usa ServicePro para:
- Guardar todos tus turnos, clientes y datos
- Sincronizar en tiempo real
- Enviar notificaciones push
- Mantener tu información segura

### Pasos para configurar Firebase

#### Opción 1: Nosotros lo configuramos (Recomendado)
1. Al abrir la app por primera vez, verás la pantalla de **"Configurar Firebase"**
2. Completá el formulario con tus datos
3. Nosotros crearemos tu base de datos y te activaremos el servicio
4. Recibirás un email de confirmación cuando esté listo
5. Tocá **"Verificar Configuración"** para continuar

#### Opción 2: Configuración propia (Avanzado)
Si ya tenés experiencia con Firebase:
1. Creá un proyecto en https://console.firebase.google.com
2. Habilitá Firestore Database
3. Habilitá Authentication con Google
4. Descargá el archivo `google-services.json`
5. Contactanos para vincular tu proyecto

### ¿Cuánto demora la configuración?
- Configuración estándar: 24-48 horas hábiles
- Configuración express (con cargo adicional): 2-4 horas

---

## 💳 Sistema de Suscripciones

### Planes disponibles

| Plan | Precio | Características |
|------|--------|-----------------|
| **Prueba** | GRATIS x 7 días | Acceso completo para probar |
| **Básico** | Consultar | Turnos, clientes, 1 profesional |
| **Profesional** | Consultar | Todo + múltiples profesionales + reportes |
| **Premium** | Consultar | Todo + Bot IA + notificaciones push + soporte prioritario |

### ¿Cómo activo mi suscripción?

1. Abrí la app y andá a **Configuración > Suscripción**
2. Elegí el plan que prefieras
3. Completá el pago con MercadoPago o tarjeta
4. Tu suscripción se activa automáticamente

### ¿Cómo sé si mi suscripción está activa?

- Andá a **Configuración > Mi Cuenta**
- Verás el estado de tu suscripción y fecha de vencimiento
- Si dice "Activa" con fecha futura, todo está bien

### ¿Qué pasa si vence mi suscripción?

- Tenés 7 días de gracia para renovar
- Durante esos días podés ver tus datos pero no agregar nuevos
- Después de 7 días, la app se bloqueará hasta que renueves
- **Tus datos NO se borran**, están seguros esperándote

### ¿Cómo cancelo mi suscripción?

1. Andá a **Configuración > Suscripción**
2. Tocá **"Cancelar suscripción"**
3. Tu acceso continuará hasta el final del período pagado

---

## ⏰ Configuración de Horarios

### ¿Cómo configuro los horarios de apertura y cierre?

1. Andá a **Configuración > Horarios del Negocio**
2. Seleccioná cada día de la semana
3. Configurá la **hora de apertura** y **hora de cierre**
4. Si un día está cerrado, desactivá el switch de ese día
5. Tocá **"Guardar"**

### Ejemplo de configuración:
```
Lunes:     09:00 - 18:00
Martes:    09:00 - 18:00
Miércoles: 09:00 - 20:00 (horario extendido)
Jueves:    09:00 - 18:00
Viernes:   09:00 - 18:00
Sábado:    09:00 - 14:00
Domingo:   CERRADO
```

### ¿Cómo configuro horarios por profesional?

Cada profesional puede tener sus propios horarios:
1. Andá a **Profesionales**
2. Seleccioná el profesional
3. Tocá **"Editar horarios"**
4. Configurá los días y horas que trabaja

### ¿Cómo bloqueo un horario específico?

Si querés bloquear un horario puntual (vacaciones, feriado, etc.):
1. Andá al **Calendario**
2. Tocá el horario que querés bloquear
3. Seleccioná **"Bloquear horario"**
4. Indicá el motivo (opcional)

---

## 🌍 Configuración de Zona Horaria

### ¿Cómo cambio la zona horaria?

1. Andá a **Configuración > Configuración General**
2. Buscá **"Zona Horaria"**
3. Seleccioná tu zona (ej: America/Argentina/Buenos_Aires)
4. Los turnos se mostrarán en tu hora local

### Zonas horarias disponibles:
- America/Argentina/Buenos_Aires (Argentina)
- America/Santiago (Chile)
- America/Bogota (Colombia)
- America/Mexico_City (México)
- America/Lima (Perú)
- America/Montevideo (Uruguay)
- Europe/Madrid (España)
- Y muchas más...

### ¿Por qué es importante la zona horaria?

- Los recordatorios se envían según tu hora local
- Los turnos se muestran correctamente
- Los reportes reflejan tus horarios reales

---

## 🔔 Notificaciones Push y Promociones

### ¿Cómo funcionan las notificaciones push?

Las notificaciones push permiten:
- Recordar turnos a los clientes (automático)
- Enviar promociones y ofertas
- Notificar cambios o cancelaciones

### Configurar recordatorios automáticos

1. Andá a **Configuración > Notificaciones**
2. Activá **"Recordatorios de turnos"**
3. Elegí cuántas horas antes enviar el recordatorio (ej: 5 horas)
4. ¡Listo! Los clientes recibirán recordatorios automáticamente

### ¿Cómo envío notificaciones promocionales?

1. Andá a **Configuración > Notificaciones Promocionales**
2. Verás cuántos dispositivos tienen notificaciones activadas
3. Escribí el **título** de la notificación
4. Escribí el **mensaje** de la promoción
5. Tocá **"Enviar Notificación"**

### Ejemplos de promociones:
- "🎉 ¡20% OFF en cortes esta semana!"
- "💇 Nuevo servicio: Tratamiento Keratina"
- "📅 ¡Reservá tu turno para el fin de semana!"

### ¿A quiénes les llegan las notificaciones?

Solo a los clientes que:
- Usaron el bot de turnos desde su celular
- Aceptaron recibir notificaciones
- Tienen la app del navegador instalada

---

## ⚙️ Otras Configuraciones

### Cambiar nombre del negocio
1. Andá a **Configuración > Datos del Negocio**
2. Editá el nombre
3. Guardá los cambios

### Cambiar logo o imagen
1. Andá a **Configuración > Datos del Negocio**
2. Tocá en la imagen actual
3. Seleccioná una nueva imagen
4. Guardá

### Agregar servicios
1. Andá a **Servicios**
2. Tocá el botón **"+"**
3. Completá nombre, duración y precio
4. Asigná los profesionales que lo realizan
5. Guardá

### Agregar profesionales
1. Andá a **Profesionales**
2. Tocá el botón **"+"**
3. Completá los datos
4. Configurá sus horarios
5. Asigná los servicios que realiza

---

## 🆘 Problemas Comunes

### La app no carga / queda en blanco
1. Verificá tu conexión a internet
2. Cerrá completamente la app (desde tareas recientes)
3. Volvé a abrirla
4. Si persiste, reiniciá el celular

### No puedo agregar un turno
1. Verificá que el horario esté dentro del horario de apertura
2. Verificá que el profesional trabaje ese día
3. Asegurate que no haya otro turno en ese horario
4. Verificá que el servicio esté activo

### Los turnos no se sincronizan
1. Verificá tu conexión a internet
2. Esperá unos segundos, la sincronización es en tiempo real
3. Cerrá y volvé a abrir la app
4. Si persiste después de 5 minutos, contactá soporte

### No me llegan las notificaciones
1. Verificá que las notificaciones estén activadas en Android
2. Andá a **Configuración del teléfono > Apps > ServicePro > Notificaciones**
3. Activá todas las notificaciones
4. Desactivá el ahorro de batería para la app

### El bot no responde a mis clientes
1. Verificá que tu suscripción incluya el bot
2. Verificá que el bot esté activo en Railway
3. Contactá a soporte técnico

### Olvidé mi contraseña
1. En la pantalla de login, tocá **"Olvidé mi contraseña"**
2. Ingresá tu email
3. Revisá tu bandeja de entrada (y spam)
4. Seguí el link para crear nueva contraseña

---

## 📞 Contacto de Soporte

Si tenés problemas con ServicePro:

- **Email**: alasexpress25@gmail.com
- **WhatsApp**: +54 9 11 3465-9651
- **Web**: https://alasexpressweb.com
- **Este chat de soporte** (bot con IA)

### Horario de atención humana:
Lunes a Viernes: 9:00 - 18:00 (Argentina)

### Información útil para soporte:
Cuando contactes, tené a mano:
- Nombre de tu negocio
- Email registrado
- Descripción del problema
- Capturas de pantalla si es posible
