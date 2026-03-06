# 📋 GUÍA COMPLETA DE PRUEBAS - LAV-PRO + WHATSAPP + N8N
## Fecha: 16 de Enero de 2026

---

## ✅ ESTADO ACTUAL DE TODOS LOS SERVICIOS

| Servicio | Estado | URL |
|----------|--------|-----|
| 🚗 **Lav-Pro App** | ✅ Online | https://lav-pro-ghhkgce7eggngyfh.brazilsouth-01.azurewebsites.net |
| 📱 **WhatsApp Service** | ✅ Online | https://lavpro-whatsapp-service-production.up.railway.app |
| 🔗 **N8N** | ✅ Online | https://n8n-production-c852.up.railway.app |
| 💬 **Instancia WhatsApp** | ✅ Conectada | `lavadero-test` |

---

## 🔑 CREDENCIALES IMPORTANTES

| Servicio | Credencial |
|----------|------------|
| **WhatsApp API Key** | `lavpro-whatsapp-2024` |
| **N8N Login** | `alasexpress` / `Feh73la89` |
| **Lav-Pro Admin Demo** | `demo@lavadero.com` / `Demo@123` (PIN: `1234`) |
| **Soporte WhatsApp** | +54 9 11 3465-9651 |

---

## 📱 URLS RÁPIDAS

| Descripción | URL |
|-------------|-----|
| Dashboard WhatsApp | https://lavpro-whatsapp-service-production.up.railway.app |
| QR WhatsApp | https://lavpro-whatsapp-service-production.up.railway.app/qr/lavadero-test |
| Lav-Pro App | https://lav-pro-ghhkgce7eggngyfh.brazilsouth-01.azurewebsites.net |
| N8N Automatización | https://n8n-production-c852.up.railway.app |

---

## 🧪 PRUEBAS PASO A PASO

### **PRUEBA 1: Verificar servicios funcionando**

```bash
# 1. Health check WhatsApp Service
curl https://lavpro-whatsapp-service-production.up.railway.app/health

# Respuesta esperada:
# {"status":"ok","service":"lavpro-whatsapp-service","timestamp":"..."}

# 2. Health check Lav-Pro App
curl https://lav-pro-ghhkgce7eggngyfh.brazilsouth-01.azurewebsites.net

# Respuesta esperada: código 200 (página HTML)
```

---

### **PRUEBA 2: WhatsApp Service - Ver instancias**

```bash
curl -s https://lavpro-whatsapp-service-production.up.railway.app/api/instances \
  -H "x-api-key: lavpro-whatsapp-2024"
```

**Respuesta esperada:**
```json
{
  "success": true,
  "count": 1,
  "instances": [
    {
      "instanceId": "lavadero-test",
      "status": "connected"
    }
  ]
}
```

---

### **PRUEBA 3: Enviar mensaje de WhatsApp**

```bash
curl -X POST https://lavpro-whatsapp-service-production.up.railway.app/api/message/send \
  -H "Content-Type: application/json" \
  -H "x-api-key: lavpro-whatsapp-2024" \
  -d '{
    "instanceId": "lavadero-test",
    "to": "5491112345678",
    "message": "🚗 ¡Prueba de Lav-Pro WhatsApp Service! Tu auto está listo ✨"
  }'
```

> ⚠️ **IMPORTANTE:** Reemplazá `5491112345678` por tu número real con código de país

**Respuesta esperada:**
```json
{
  "success": true,
  "messageId": "XXXXX",
  "to": "5491112345678@c.us"
}
```

---

### **PRUEBA 4: Lav-Pro App - Botón "Mis Datos"**

1. Abrí: https://lav-pro-ghhkgce7eggngyfh.brazilsouth-01.azurewebsites.net
2. Ingresá como cliente:
   - Opción A: Escaneá el QR de un lavadero
   - Opción B: Accedé directo con una URL como `/cliente/{empresaId}`
3. Ingresá una patente (ejemplo: `ABC123`)
4. En el menú vas a ver el botón **"👤 Mis Datos"**
5. Tocá el botón y completá:
   - **Nombre**: Tu nombre
   - **Teléfono/WhatsApp**: Tu número (ej: `11-1234-5678`)
6. Guardá los cambios

✅ **Verificar:** El teléfono debería aparecer ahora junto al botón "Mis Datos"

---

### **PRUEBA 5: Lav-Pro Admin - Botón "Conectar WhatsApp"**

1. Abrí: https://lav-pro-ghhkgce7eggngyfh.brazilsouth-01.azurewebsites.net
2. Logueate como admin:
   - Email: `demo@lavadero.com`
   - Password: `Demo@123`
   - PIN: `1234`
3. Andá a **Integraciones** (menú lateral)
4. En la sección de WhatsApp, tocá **"📱 Conectar WhatsApp"**
5. Se abre la página de QR de nuestro servicio WhatsApp

✅ **Verificar:** Debería abrir https://lavpro-whatsapp-service-production.up.railway.app/qr/lavadero-test

---

### **PRUEBA 6: Crear workflow en N8N**

#### Paso 1: Acceder a N8N
1. Abrí: https://n8n-production-c852.up.railway.app
2. Login: `alasexpress` / `Feh73la89`

#### Paso 2: Crear workflow "Notificar pedido listo"

1. Click **"+ Add workflow"**
2. Nombrar: "Notificar pedido listo por WhatsApp"

#### Paso 3: Agregar Trigger (Webhook)

1. Click **"Add first step"**
2. Buscar: **Webhook**
3. Configurar:
   - HTTP Method: `POST`
   - Path: `pedido-listo`
4. Click **"Listen for test event"** (después lo usamos)
5. **COPIAR LA URL** que aparece (algo como `https://n8n-production-c852.up.railway.app/webhook-test/xxxx`)

#### Paso 4: Agregar Acción (HTTP Request)

1. Click **"+"** después del Webhook
2. Buscar: **HTTP Request**
3. Configurar:
   - **Method:** `POST`
   - **URL:** `https://lavpro-whatsapp-service-production.up.railway.app/api/message/send`
   - **Authentication:** None
   
4. En **Headers** agregar:
   | Name | Value |
   |------|-------|
   | `x-api-key` | `lavpro-whatsapp-2024` |
   | `Content-Type` | `application/json` |

5. En **Body**:
   - Body Content Type: `JSON`
   - Specify Body: `Using Fields Below`
   - Body Parameters:
   
   | Name | Value |
   |------|-------|
   | `instanceId` | `lavadero-test` |
   | `to` | `{{ $json.telefono }}` |
   | `message` | `🚗 ¡Hola {{ $json.nombre }}! Tu vehículo {{ $json.patente }} ya está listo para retirar. ¡Gracias por elegirnos! ✨` |

#### Paso 5: Guardar y Activar

1. Click **"Save"**
2. Toggle **"Active"** para activar el workflow

---

### **PRUEBA 7: Probar workflow N8N completo**

Con el workflow activo, probá enviando un evento de prueba:

```bash
curl -X POST "https://n8n-production-c852.up.railway.app/webhook/pedido-listo" \
  -H "Content-Type: application/json" \
  -d '{
    "telefono": "5491112345678",
    "nombre": "Juan Pérez",
    "patente": "ABC123"
  }'
```

> ⚠️ **IMPORTANTE:** Reemplazá `5491112345678` por tu número real

✅ **Verificar:** Deberías recibir un mensaje de WhatsApp con el texto personalizado

---

## 🔧 ENDPOINTS DE LA API WHATSAPP

### Autenticación
Todas las llamadas requieren el header: `x-api-key: lavpro-whatsapp-2024`

### Endpoints disponibles

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/health` | Health check |
| GET | `/api/instances` | Listar todas las instancias |
| POST | `/api/instance/create` | Crear nueva instancia |
| GET | `/api/instance/:id` | Estado de una instancia |
| GET | `/api/instance/:id/qr` | Obtener QR en base64 |
| POST | `/api/instance/:id/disconnect` | Desconectar instancia |
| DELETE | `/api/instance/:id` | Eliminar instancia |
| POST | `/api/message/send` | Enviar mensaje |
| POST | `/api/message/send-bulk` | Enviar a múltiples |
| POST | `/api/check-number` | Verificar si número tiene WhatsApp |

### Ejemplos de uso

#### Crear nueva instancia
```bash
curl -X POST https://lavpro-whatsapp-service-production.up.railway.app/api/instance/create \
  -H "Content-Type: application/json" \
  -H "x-api-key: lavpro-whatsapp-2024" \
  -d '{"instanceId": "mi-lavadero-nuevo"}'
```

#### Enviar a múltiples números
```bash
curl -X POST https://lavpro-whatsapp-service-production.up.railway.app/api/message/send-bulk \
  -H "Content-Type: application/json" \
  -H "x-api-key: lavpro-whatsapp-2024" \
  -d '{
    "instanceId": "lavadero-test",
    "recipients": ["5491111111111", "5491122222222"],
    "message": "🎉 ¡Promoción especial! 20% OFF en lavado completo"
  }'
```

#### Verificar si número tiene WhatsApp
```bash
curl -X POST https://lavpro-whatsapp-service-production.up.railway.app/api/check-number \
  -H "Content-Type: application/json" \
  -H "x-api-key: lavpro-whatsapp-2024" \
  -d '{
    "instanceId": "lavadero-test",
    "number": "5491112345678"
  }'
```

---

## 💰 COSTOS MENSUALES ESTIMADOS

| Servicio | Plataforma | Costo |
|----------|------------|-------|
| Lav-Pro App | Azure B1 | ~$13/mes |
| WhatsApp Service | Railway | ~$3-5/mes |
| N8N | Railway | ~$3-5/mes |
| Redis | Railway | ~$1/mes |
| PostgreSQL (N8N) | Railway | ~$1/mes |
| Base de datos Lav-Pro | Supabase | **Gratis** |
| **TOTAL** | | **~$20-25/mes** |

---

## 🐛 SOLUCIÓN DE PROBLEMAS

### WhatsApp dice "desconectado"
1. Ve a https://lavpro-whatsapp-service-production.up.railway.app/qr/lavadero-test
2. Escaneá el QR nuevamente con WhatsApp

### El mensaje no llega
1. Verificá que el número tenga el formato correcto: `549XXXXXXXXXX` (sin + ni espacios)
2. Verificá que el número tenga WhatsApp activo
3. Revisá los logs en Railway

### N8N no responde
1. Verificá que el workflow esté **Active**
2. Revisá que la URL del webhook sea la correcta (la de producción, no la de test)

### Error de API Key
- Verificá que el header sea exactamente: `x-api-key: lavpro-whatsapp-2024`
- ⚠️ Si cambiaste la API Key en Railway, usá la nueva

---

## 📊 ARQUITECTURA DEL SISTEMA

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENTE                                  │
│                    (Navegador/Celular)                          │
└─────────────────────────┬───────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     AZURE WEB APP                                │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    LAV-PRO APP                           │   │
│  │                                                          │   │
│  │  • Frontend React                                        │   │
│  │  • Backend Node.js + Express                             │   │
│  │  • Socket.IO (tiempo real)                               │   │
│  └──────────────────────────┬──────────────────────────────┘   │
│                              │                                   │
└──────────────────────────────┼───────────────────────────────────┘
                               │
                               ▼
┌──────────────────────────────────────────────────────────────────┐
│                         SUPABASE                                  │
│                    (PostgreSQL - Gratis)                         │
│                                                                   │
│  • Empresas (lavaderos)                                          │
│  • Usuarios (admins, lavadores, clientes)                        │
│  • Vehículos (patentes, teléfonos)                               │
│  • Pedidos y servicios                                           │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│                         RAILWAY                                   │
│                                                                   │
│  ┌─────────────────┐         ┌─────────────────────────────┐    │
│  │      N8N        │◄───────►│   WhatsApp Service          │    │
│  │                 │         │                             │    │
│  │  • Workflows    │         │  • whatsapp-web.js          │    │
│  │  • Webhooks     │         │  • QR Web                   │    │
│  │  • Automación   │         │  • API REST                 │    │
│  └────────┬────────┘         └─────────────────────────────┘    │
│           │                                                      │
│           │                  ┌─────────────────┐                │
│           │                  │     Redis       │                │
│           └─────────────────►│   PostgreSQL    │                │
│                              └─────────────────┘                │
└──────────────────────────────────────────────────────────────────┘
```

---

## ✅ CHECKLIST DE VERIFICACIÓN

- [ ] WhatsApp Service responde a `/health`
- [ ] Instancia `lavadero-test` está conectada
- [ ] Puedo enviar un mensaje de prueba
- [ ] La app Lav-Pro carga correctamente
- [ ] El botón "Mis Datos" aparece en el menú del cliente
- [ ] El botón "Conectar WhatsApp" abre la página correcta
- [ ] N8N está accesible
- [ ] El workflow de notificaciones está creado y activo
- [ ] Puedo recibir mensajes de WhatsApp desde N8N

---

## 📞 REPOSITORIOS

| Proyecto | URL |
|----------|-----|
| Lav-Pro App | https://github.com/alasexpress25-netizen/Lav-Pro |
| WhatsApp Service | https://github.com/alasexpress25-netizen/lavpro-whatsapp-service |

---

*Documento generado el 16 de Enero de 2026*
*Lav-Pro + WhatsApp Service + N8N*
