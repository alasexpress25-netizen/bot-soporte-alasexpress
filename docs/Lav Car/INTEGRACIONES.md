# Guía de Configuración de Integraciones - Lav-Pro

## 📋 Resumen de Integraciones

Lav-Pro tiene 3 integraciones principales para marketing y comunicación:

1. **💬 WhatsApp** - Envío de mensajes a clientes (gratuito vía WhatsApp Web)
2. **💳 MercadoPago** - Cobros online que llegan a la cuenta del lavadero
3. **🔔 Notificaciones Push** - Avisos automáticos a los clientes en sus celulares

---

## 💬 WhatsApp Web

### Cómo funciona
El sistema abre WhatsApp Web con el mensaje prellenado para cada cliente. El administrador solo tiene que presionar "Enviar" en cada conversación.

### Uso desde el panel
1. Ir a **Integraciones > WhatsApp**
2. Elegir filtro de clientes (Todos, Inactivos, VIP)
3. Seleccionar una plantilla o escribir mensaje personalizado
4. Seleccionar clientes destinatarios
5. Presionar "Enviar a X clientes"
6. Se abrirán pestañas de WhatsApp Web, enviar cada mensaje

### Variables disponibles en mensajes
- `{nombre}` - Nombre del cliente
- `{vehiculo}` - Marca y modelo
- `{patente}` - Patente del vehículo
- `{dias}` - Días desde último lavado

---

## 🤖 Automatización con N8N (Avanzado)

Para enviar WhatsApp de forma **totalmente automática** (sin abrir WhatsApp Web), se puede usar N8N con WhatsApp Business API o con la integración de WhatsApp Web.

### Opción 1: WhatsApp Web vía N8N (Gratuito)

#### Requisitos
- Servidor N8N corriendo 24/7
- Número de WhatsApp dedicado para el lavadero
- Nodo de N8N para WhatsApp Web (ej: `n8n-nodes-whatsapp-web`)

#### Pasos de configuración

1. **Instalar N8N**
   ```bash
   docker run -it --rm \
     --name n8n \
     -p 5678:5678 \
     -v ~/.n8n:/home/node/.n8n \
     n8nio/n8n
   ```

2. **Instalar nodo de WhatsApp Web**
   - Ir a Settings > Community Nodes
   - Buscar e instalar `n8n-nodes-whatsapp-web`

3. **Configurar WhatsApp Web**
   - Crear un nuevo workflow
   - Agregar nodo "WhatsApp Web"
   - Escanear QR code con el celular del lavadero
   - ⚠️ El celular debe permanecer conectado a internet

4. **Crear Webhook en N8N**
   - Agregar nodo "Webhook" al inicio
   - Copiar la URL del webhook (ej: `https://tu-n8n.com/webhook/whatsapp`)

5. **Configurar en Lav-Pro**
   - Ir a Herramientas > Webhooks
   - Agregar nuevo webhook con:
     - URL: la URL de N8N
     - Eventos: `pedido.completado`, `pedido.listo`

6. **Crear flujo de envío**
   ```
   [Webhook] → [Set Variables] → [WhatsApp Web Send]
   ```

#### Ejemplo de mensaje automático cuando el auto está listo:
```javascript
// En nodo "Set"
const mensaje = `¡Hola ${$json.vehiculo.nombrePropietario}! 🚗✨

Tu ${$json.vehiculo.marca} ${$json.vehiculo.modelo} (${$json.vehiculo.patente}) ya está LISTO para retirar.

Total: $${$json.pedido.total}

¡Te esperamos!`;

return { mensaje, telefono: $json.vehiculo.telefono };
```

### Opción 2: WhatsApp Business API (De pago)

Para volumen alto de mensajes, usar la API oficial:
- Twilio WhatsApp
- Meta Business API
- MessageBird

Estos requieren verificación de negocio y tienen costo por mensaje (~$0.05-0.10 USD).

---

## 💳 MercadoPago

### Configuración por Lavadero

Cada lavadero debe configurar su propio Access Token de MercadoPago para que los pagos lleguen a SU cuenta.

#### Pasos:

1. **Crear cuenta de vendedor en MercadoPago**
   - Ir a [mercadopago.com.ar](https://www.mercadopago.com.ar)
   - Registrarse como vendedor

2. **Obtener credenciales**
   - Ir a [Developers Panel](https://www.mercadopago.com.ar/developers/panel/app)
   - Crear una aplicación (o usar existente)
   - Ir a "Credenciales de producción"
   - Copiar el **Access Token** (empieza con `APP_USR-`)

3. **Configurar en Lav-Pro**
   - Ir a **Integraciones > Pagos Online**
   - Pegar el Access Token
   - Guardar

#### ⚠️ Importante:
- El Access Token es PRIVADO, no compartirlo
- Para testing usar credenciales de Sandbox (empiezan con `TEST-`)
- Comisión de MercadoPago: 4.99% + IVA

### Flujo de pago
1. Cliente ve botón "Pagar con MercadoPago" en seguimiento
2. Se redirige a MercadoPago
3. Cliente paga con tarjeta, débito o transferencia
4. MercadoPago notifica a Lav-Pro vía webhook
5. Pedido se marca como pagado automáticamente
6. Cliente recibe notificación de pago confirmado

---

## 🔔 Notificaciones Push

### Cómo funciona
Los clientes pueden recibir notificaciones push en sus celulares sin necesidad de instalar ninguna app. Funciona directamente desde el navegador.

### Activación para clientes
1. Cliente escanea QR y entra al seguimiento
2. Después de 3 segundos aparece solicitud de notificaciones
3. Si acepta, se registra para recibir push
4. Recibirá avisos automáticos de:
   - Lavado listo
   - Pago confirmado

### Envío de promociones
1. Ir a **Integraciones > Notificaciones**
2. Ver estadísticas de alcance
3. Elegir plantilla o escribir mensaje personalizado
4. Presionar "Enviar a X clientes"

### Limitaciones técnicas
- Solo funciona en navegadores modernos (Chrome, Firefox, Edge, Safari 16+)
- El cliente debe haber aceptado notificaciones
- Las notificaciones llegan aunque el cliente no tenga la app abierta

---

## 🔧 Troubleshooting

### WhatsApp no abre
- Verificar que WhatsApp Web esté logueado en el navegador
- Desactivar bloqueador de popups para el sitio

### MercadoPago no recibe pagos
- Verificar que el Access Token sea de PRODUCCIÓN (no sandbox)
- Verificar que la empresa tenga configurado el token
- Revisar logs del servidor para errores de webhook

### Push no llegan
- Verificar que el cliente haya aceptado notificaciones
- Verificar credenciales de Firebase en el servidor
- Revisar que el Service Worker esté registrado

---

## 📞 Soporte

¿Necesitás ayuda? Contactanos:
- WhatsApp: +54 9 11 1234-5678
- Email: soporte@lavpro.com
