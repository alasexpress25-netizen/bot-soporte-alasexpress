# Bot de Agenda - Sistema de Turnos por Chat

## ¿Qué es el Bot de Agenda?

El Bot de Agenda es un asistente virtual inteligente que permite a tus clientes **reservar, modificar y cancelar turnos** directamente desde su celular, sin necesidad de llamar por teléfono ni descargar ninguna aplicación.

Funciona a través de un **chat web** accesible desde cualquier navegador (Chrome, Safari, Firefox, etc.).

---

## 🌟 Características Principales

### Para tus clientes:
- ✅ **Reservar turnos** las 24 horas, los 7 días de la semana
- ✅ **Ver sus turnos** programados
- ✅ **Cancelar turnos** (con al menos 12 horas de anticipación)
- ✅ **Modificar turnos** existentes
- ✅ **Recibir recordatorios** automáticos antes de su cita
- ✅ **Elegir profesional** o dejar que el sistema asigne uno disponible
- ✅ **Seleccionar servicio** de la lista de servicios del negocio
- ✅ **Multi-idioma**: Español, Inglés y Portugués

### Para tu negocio:
- ✅ Ahorro de tiempo en atención telefónica
- ✅ Reducción de turnos perdidos (recordatorios automáticos)
- ✅ Disponible 24/7 sin personal adicional
- ✅ Integración automática con la app ServicePro
- ✅ Envío de promociones por notificaciones push

---

## 📱 ¿Cómo acceden mis clientes al bot?

### Link del Bot
Cada negocio tiene su propio link único. El formato es:

```
https://bot-web-service-pro-production.up.railway.app/chat/TU-SALON-ID
```

**Ejemplo:** Si tu salon ID es "peluqueria-maria", tu link sería:
```
https://bot-web-service-pro-production.up.railway.app/chat/peluqueria-maria
```

### ¿Cómo compartir el link?
- **WhatsApp**: Enviá el link a tus clientes
- **Instagram/Facebook**: Poné el link en tu bio
- **Tarjetas de presentación**: Incluí el link o un código QR
- **Tu sitio web**: Agregá un botón "Reservar Turno"

---

## 🔄 Flujo de Reserva de Turno

Cuando un cliente entra al bot, sigue estos pasos:

### 1. Identificación
- El cliente escribe su nombre
- El bot busca si ya existe en el sistema
- Si no existe, le pide su número de teléfono para registrarlo

### 2. Menú Principal
El cliente ve las opciones:
1. 📅 Agendar un turno
2. 👁️ Ver mis turnos
3. ❌ Cancelar un turno
4. ✏️ Modificar un turno

### 3. Selección de Servicio
- El bot muestra todos los servicios disponibles
- Incluye duración y precio de cada servicio
- El cliente elige con un número

### 4. Selección de Profesional
- Muestra los profesionales que realizan ese servicio
- Opción "Cualquiera disponible" para más flexibilidad
- El cliente elige con un número

### 5. Selección de Fecha
- Muestra los próximos días con disponibilidad
- Solo días que el negocio está abierto
- El cliente elige con un número

### 6. Selección de Turno (Mañana/Tarde)
- Opción 1: Mañana
- Opción 2: Tarde
- Muestra cuántos horarios hay en cada turno

### 7. Selección de Hora
- Muestra los horarios disponibles específicos
- Solo horarios dentro del horario de apertura
- Solo horarios donde el profesional trabaja

### 8. Confirmación
- Resumen completo del turno
- Fecha, hora, servicio, profesional
- Opción de confirmar o cancelar

### 9. Turno Confirmado
- Mensaje de confirmación
- El cliente recibe notificación push (si activó notificaciones)
- El turno aparece automáticamente en la app ServicePro

---

## 🌍 Idiomas Disponibles

El bot soporta **3 idiomas**:

| Idioma | Código | Selección |
|--------|--------|-----------|
| Español | es | Por defecto |
| Inglés | en | El cliente elige al inicio |
| Portugués | pt | El cliente elige al inicio |

### ¿Cómo cambia el idioma el cliente?
Al entrar al chat, antes de escribir su nombre, el cliente puede seleccionar su idioma preferido con un dropdown o selector.

---

## 🔔 Notificaciones Push

### ¿Qué son?
Son mensajes que llegan al celular del cliente como notificación, incluso si no tiene el chat abierto.

### ¿Qué notificaciones recibe el cliente?
1. **Confirmación de turno**: Cuando reserva un turno nuevo
2. **Recordatorio**: X horas antes del turno (configurable)
3. **Modificación**: Si el turno fue cambiado
4. **Cancelación**: Si el turno fue cancelado
5. **Promociones**: Ofertas y novedades del negocio

### ¿Cómo activa el cliente las notificaciones?
1. Al entrar al chat por primera vez, aparece un mensaje pidiendo permiso
2. El cliente debe tocar "Permitir" en el navegador
3. Las notificaciones quedan activadas para ese dispositivo

### ¿Qué pasa si el cliente no activa notificaciones?
- Puede usar el bot normalmente
- No recibirá recordatorios automáticos
- Puede activarlas después desde la configuración del navegador

---

## ⏰ Recordatorios Automáticos

### ¿Cómo funcionan?
El sistema envía automáticamente un recordatorio push a los clientes antes de su turno.

### ¿Cuántas horas antes se envía?
Esto lo configura el dueño del negocio en la app ServicePro:
- Andá a **Configuración > Notificaciones**
- Seleccioná las horas de anticipación (ej: 5 horas, 24 horas)
- El sistema enviará el recordatorio automáticamente

### Ejemplo de recordatorio:
```
⏰ Recordatorio de Turno
Tu turno para Corte de Cabello es hoy a las 15:00 con María.
```

---

## ❌ Cancelación de Turnos

### Reglas de cancelación:
- El cliente puede cancelar turnos con **al menos 12 horas de anticipación**
- Turnos con menos de 12 horas NO se pueden cancelar por el bot
- El dueño del negocio puede cancelar cualquier turno desde la app

### ¿Por qué 12 horas mínimo?
Para proteger al negocio de cancelaciones de último momento que dejan huecos difíciles de cubrir.

### ¿Qué pasa si el cliente necesita cancelar con menos de 12 horas?
Debe contactar directamente al negocio por teléfono o WhatsApp.

---

## ✏️ Modificación de Turnos

### ¿Qué puede modificar el cliente?
- Fecha del turno
- Hora del turno

### ¿Qué NO puede modificar?
- El servicio (debe cancelar y crear uno nuevo)
- El profesional (debe cancelar y crear uno nuevo)

### Proceso de modificación:
1. Seleccionar el turno a modificar
2. Elegir nueva fecha
3. Elegir nuevo horario
4. Confirmar el cambio

---

## 🛠️ Problemas Comunes

### El bot no responde
1. Verificá tu conexión a internet
2. Recargá la página (F5 o tirar hacia abajo en celular)
3. Probá cerrar y volver a abrir el navegador
4. Si persiste, contactá a soporte técnico

### No veo horarios disponibles
- Puede ser que todos los horarios estén ocupados
- Verificá si el negocio está abierto ese día
- Probá con otro día o profesional

### No me llegan las notificaciones
1. Verificá que permitiste las notificaciones en el navegador
2. En Android: Configuración > Apps > Chrome > Notificaciones
3. En iPhone: Configuración > Chrome > Notificaciones
4. Probá agregar la página a tu pantalla de inicio

### Quiero cambiar mi nombre o teléfono
Contactá directamente al negocio para que actualicen tus datos.

### El bot me pide el teléfono cada vez
Significa que el bot no te reconoce. Asegurate de escribir tu nombre exactamente igual cada vez, o pedile al negocio que verifique tu registro.

---

## 📞 Soporte Técnico

Si tenés problemas con el bot de agenda:

- **Email**: alasexpress25@gmail.com
- **WhatsApp**: +54 9 11 3465-9651
- **Web**: https://alasexpressweb.com

### Información útil para soporte:
- Nombre del negocio/salón
- Tu nombre y teléfono
- Descripción del problema
- Capturas de pantalla si es posible
