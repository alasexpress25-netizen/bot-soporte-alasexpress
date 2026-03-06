# 🔗 API de Webhooks - Lav-Pro

Documentación completa para integrar Lav-Pro con N8N, Zapier, Make y otras herramientas de automatización.

## 🔐 Autenticación

Todas las peticiones deben incluir la API Key en el header:

```
X-Webhook-Key: TU_API_KEY
```

La API Key se configura en el archivo `.env`:
```
WEBHOOK_API_KEY=tu_clave_secreta
```

---

## 📡 Endpoints Disponibles

### 1. Clientes Inactivos

Obtiene clientes que no han lavado su vehículo en X días. Ideal para recordatorios.

```http
GET /api/webhooks/clientes-inactivos
```

**Parámetros Query:**
| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `dias` | number | 7 | Días de inactividad |
| `empresaId` | string | - | Filtrar por empresa |
| `limite` | number | 100 | Máximo resultados |
| `excluirRecientes` | bool | true | Excluir si ya recibió recordatorio |

**Respuesta:**
```json
{
  "success": true,
  "total": 5,
  "diasInactividad": 7,
  "data": [
    {
      "vehiculoId": "uuid",
      "patente": "ABC123",
      "marca": "Toyota",
      "modelo": "Corolla",
      "telefono": "+5491112345678",
      "propietario": "Juan Pérez",
      "ultimoLavado": "2026-01-01T10:00:00Z",
      "diasSinLavar": 14,
      "primeraVez": false,
      "empresa": {
        "id": "uuid",
        "nombre": "Lavadero Demo"
      },
      "mensajeSugerido": "¡Hola! 👋 Hace 14 días que tu Toyota Corolla..."
    }
  ]
}
```

---

### 2. Clientes VIP

Obtiene clientes frecuentes para programas de fidelización.

```http
GET /api/webhooks/clientes-vip
```

**Parámetros Query:**
| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `empresaId` | string | - | Filtrar por empresa |
| `minLavados` | number | 5 | Mínimo de lavados |
| `periodo` | number | 90 | Período en días |

**Respuesta:**
```json
{
  "success": true,
  "total": 3,
  "data": [
    {
      "vehiculoId": "uuid",
      "patente": "XYZ789",
      "telefono": "+5491187654321",
      "estadisticas": {
        "totalLavados": 12,
        "totalGastado": 96000
      },
      "mensajeSugerido": "¡Hola cliente VIP! 🌟..."
    }
  ]
}
```

---

### 3. Pedidos Listos

Obtiene pedidos completados recientes para notificar al cliente.

```http
GET /api/webhooks/pedidos-listos
```

**Parámetros Query:**
| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `empresaId` | string | - | Filtrar por empresa |
| `minutos` | number | 60 | Completados en últimos X minutos |

**Respuesta incluye `mensaje` listo para WhatsApp.**

---

### 4. Estadísticas

Obtiene estadísticas de una empresa para reportes automatizados.

```http
GET /api/webhooks/estadisticas/:empresaId
```

**Parámetros Query:**
| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `periodo` | string | semana | dia, semana, mes |

**Respuesta incluye `resumen` formateado para mensajes.**

---

### 5. Registrar Recordatorio

Registra que se envió un recordatorio (evita duplicados).

```http
POST /api/webhooks/registrar-recordatorio
```

**Body:**
```json
{
  "vehiculoId": "uuid",
  "tipo": "whatsapp",
  "mensaje": "Mensaje enviado (opcional)",
  "exito": true
}
```

---

### 6. Lista de Empresas

Lista todas las empresas activas.

```http
GET /api/webhooks/empresas
```

---

### 7. Health Check

Verifica que la API está funcionando.

```http
GET /api/webhooks/health
```

---

## ⚡ Ejemplos de Workflows N8N

### Workflow 1: Recordatorios Diarios

```
┌─────────────────────┐
│   Cron Trigger      │  Diario a las 10:00
│   (Schedule)        │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   HTTP Request      │  GET /api/webhooks/clientes-inactivos?dias=7
│   (Get Clientes)    │  Header: X-Webhook-Key: xxx
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   IF                │  $json.total > 0 ?
│   (Hay clientes?)   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Split In Batches  │  Iterar sobre data[]
│                     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Twilio / WhatsApp │  To: {{$json.telefono}}
│   (Enviar mensaje)  │  Body: {{$json.mensajeSugerido}}
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   HTTP Request      │  POST /api/webhooks/registrar-recordatorio
│   (Registrar)       │  Body: { vehiculoId, tipo: 'whatsapp' }
└─────────────────────┘
```

### Workflow 2: Notificar Lavado Listo

```
┌─────────────────────┐
│   Cron Trigger      │  Cada 5 minutos
│   (Schedule)        │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   HTTP Request      │  GET /api/webhooks/pedidos-listos?minutos=10
│                     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   IF                │  $json.total > 0 ?
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Split In Batches  │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   WhatsApp          │  {{$json.mensaje}}
└─────────────────────┘
```

### Workflow 3: Reporte Semanal

```
Cron (Lunes 9:00)
    │
    ▼
HTTP Request: GET /api/webhooks/estadisticas/{empresaId}?periodo=semana
    │
    ▼
Email / Telegram: {{$json.resumen}}
```

---

## 🔧 Configuración de N8N

### Variables de Entorno N8N
```
LAVPRO_API_URL=https://tu-dominio.com/api/webhooks
LAVPRO_API_KEY=tu_api_key
```

### Headers en HTTP Request
```
X-Webhook-Key: {{$env.LAVPRO_API_KEY}}
Content-Type: application/json
```

---

## 📱 Integración con WhatsApp

### Opción 1: Twilio
1. Crear cuenta en Twilio
2. Habilitar WhatsApp Sandbox
3. En N8N usar nodo "Twilio"

### Opción 2: WhatsApp Business API
1. Solicitar acceso a Meta Business
2. Usar nodo "HTTP Request" con la API

### Opción 3: Evolution API (Open Source)
1. Deploy de Evolution API
2. Conectar con N8N via HTTP

---

## 🚀 Mejores Prácticas

1. **Rate Limiting**: No exceder 100 requests/minuto
2. **Reintentos**: Implementar reintentos en caso de fallo
3. **Logs**: Revisar logs en `/api/webhooks/logs`
4. **Testing**: Usar `/api/webhooks/health` para verificar conexión

---

## ❓ Troubleshooting

### Error 401 - API Key inválida
- Verificar que el header `X-Webhook-Key` esté presente
- Confirmar que la key coincide con `WEBHOOK_API_KEY` en `.env`

### Error 404 - Empresa no encontrada
- Verificar que el `empresaId` es correcto
- Confirmar que la empresa tiene suscripción activa

### Sin resultados
- Verificar filtros (dias, minutos, etc.)
- Confirmar que hay datos en la base de datos
