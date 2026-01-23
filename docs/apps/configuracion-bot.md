# Configuración del Bot de Turnos

## 🤖 ¿Qué es el Bot de Turnos?

El Bot de Turnos es un asistente con inteligencia artificial que:
- Atiende a tus clientes 24/7
- Muestra servicios y disponibilidad
- Permite reservar turnos automáticamente
- Envía recordatorios antes de cada cita
- Responde preguntas frecuentes

## 🌐 ¿Cómo acceden mis clientes al bot?

Tus clientes pueden acceder desde:
1. **Link directo**: `https://bot-web-service-pro-production.up.railway.app/chat/TU-SALON-ID`
2. **Widget en tu web**: Podés embeber el chat en tu página web
3. **Código QR**: Generá un QR con el link para poner en tu local

### ¿Cuál es mi link del bot?
Tu link es: `https://bot-web-service-pro-production.up.railway.app/chat/` + tu ID de salón

Por ejemplo: `https://bot-web-service-pro-production.up.railway.app/chat/mi-peluqueria`

---

## ⚙️ Configuración del Bot

### Información que usa el bot

El bot muestra automáticamente:
- **Servicios**: Los que cargaste en la app
- **Profesionales**: Los activos con horarios configurados
- **Horarios**: Los que configuraste para cada día
- **Disponibilidad**: Calcula en tiempo real los turnos libres

### ¿Cómo cambio lo que muestra el bot?

Todo se configura desde la app ServicePro:

1. **Cambiar servicios**: Andá a Servicios y agregá/editá/eliminá
2. **Cambiar profesionales**: Andá a Profesionales
3. **Cambiar horarios**: Configuración > Horarios del Negocio
4. **Cambiar nombre del negocio**: Configuración > Datos del Negocio

Los cambios se reflejan en el bot **automáticamente**.

---

## 🕐 Configuración de Horarios

### Horarios del negocio
1. Andá a **Configuración > Horarios del Negocio**
2. Para cada día:
   - Activá/desactivá si está abierto
   - Configurá hora de apertura
   - Configurá hora de cierre
3. Tocá **Guardar**

### Horarios por profesional
Cada profesional puede tener horarios diferentes:
1. Andá a **Profesionales**
2. Seleccioná el profesional
3. Tocá **"Horarios"**
4. Configurá sus días y horarios de trabajo

### ¿Por qué el bot no muestra algunos horarios?
El bot solo muestra horarios que:
- Estén dentro del horario de apertura del negocio
- El profesional trabaje ese día
- No estén ya ocupados por otro turno
- No estén bloqueados manualmente

---

## 🌍 Zona Horaria

### ¿Por qué es importante?
- Los turnos se muestran en la hora correcta
- Los recordatorios se envían a la hora correcta
- Evita confusiones con clientes de otras zonas

### Configurar zona horaria
1. Andá a **Configuración > Configuración General**
2. Buscá **"Zona Horaria"**
3. Seleccioná tu zona (ej: America/Argentina/Buenos_Aires)
4. Guardá los cambios

### Zonas disponibles para Latinoamérica:
- `America/Argentina/Buenos_Aires` - Argentina
- `America/Santiago` - Chile
- `America/Bogota` - Colombia
- `America/Lima` - Perú
- `America/Mexico_City` - México
- `America/Montevideo` - Uruguay
- `America/Caracas` - Venezuela
- `America/Sao_Paulo` - Brasil

---

## 🌐 Idiomas del Bot

### Idiomas disponibles
El bot soporta 3 idiomas:
- 🇪🇸 **Español** (es)
- 🇺🇸 **Inglés** (en)  
- 🇧🇷 **Portugués** (pt)

### ¿Cómo elige el cliente el idioma?
Al entrar al chat, el cliente ve un selector de idioma y puede elegir en cuál quiere interactuar.

### Idioma por defecto
El idioma por defecto es Español. Los clientes que ya usaron el bot mantienen su preferencia guardada.

---

## 🔔 Notificaciones y Recordatorios

### Recordatorios automáticos de turnos
El bot envía recordatorios automáticos antes de cada turno:
1. Andá a **Configuración > Notificaciones**
2. Activá **"Recordatorios de turnos"**
3. Elegí cuántas horas antes (ej: 5 horas)
4. Los clientes reciben un push con el recordatorio

### ¿A quiénes les llegan los recordatorios?
Solo a clientes que:
- Reservaron desde el bot (no desde la app)
- Aceptaron notificaciones en su navegador
- Tienen el token activo

### Notificaciones cuando se crea un turno
Cuando un cliente reserva, automáticamente:
- El cliente recibe confirmación por push
- Vos podés ver el turno en la app inmediatamente

---

## 📢 Promociones y Avisos

### Enviar notificaciones promocionales
1. Andá a **Configuración > Notificaciones Promocionales**
2. Verás cuántos dispositivos pueden recibir
3. Escribí el **título** (ej: "🎉 Oferta especial")
4. Escribí el **mensaje** 
5. Tocá **"Enviar"**

### Consejos para promociones efectivas:
- Usá emojis para llamar la atención 🎁💇✨
- Sé breve y directo
- Incluí la oferta clara (ej: "20% OFF")
- Mencioná la vigencia si tiene fecha límite

### Ejemplos de promociones:
- "🎉 ¡20% OFF en todos los cortes esta semana!"
- "💆 Nuevo servicio: Masaje relajante. ¡Probalo!"
- "📅 ¿Hace mucho que no venís? Te esperamos con 15% OFF"
- "🎁 Traé un amigo y ambos tienen descuento"

---

## ❓ Preguntas Frecuentes del Bot

### ¿El bot funciona 24/7?
Sí, el bot está disponible las 24 horas, los 7 días de la semana.

### ¿Qué pasa si el bot no puede responder algo?
Si el cliente hace una pregunta muy específica que el bot no puede resolver, le indica que contacte directamente al negocio.

### ¿Puedo ver las conversaciones del bot?
Actualmente no hay un panel de conversaciones, pero todos los turnos creados aparecen en tu app.

### ¿El bot puede cancelar turnos?
Sí, los clientes pueden cancelar sus turnos desde el bot siguiendo el menú de opciones.

### ¿Cómo sé si el bot está funcionando?
1. Entrá al link de tu bot desde tu celular
2. Probá hacer una reserva de prueba
3. Verificá que el turno aparezca en tu app

---

## 🆘 Problemas con el Bot

### El bot no responde
1. Verificá tu conexión a internet
2. Recargá la página del chat
3. Si persiste, el servidor puede estar reiniciándose (esperá 5 min)
4. Contactá a soporte si sigue sin funcionar

### El bot muestra servicios/horarios incorrectos
1. Verificá que los datos en la app estén correctos
2. Los cambios pueden demorar hasta 5 minutos en reflejarse
3. El bot usa caché - puede tardar en actualizarse

### Los clientes no reciben notificaciones
1. Deben haber aceptado notificaciones en su navegador
2. Algunos navegadores bloquean notificaciones
3. El navegador debe estar abierto o instalado como PWA

---

## 📞 Soporte

¿Problemas con el bot?
- **Email**: alasexpress25@gmail.com
- **WhatsApp**: +54 9 11 3465-9651
- **Web**: https://alasexpressweb.com
