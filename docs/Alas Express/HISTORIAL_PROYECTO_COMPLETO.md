# 📋 HISTORIAL COMPLETO DEL PROYECTO - ALAS EXPRESS

**Fecha de inicio:** Noviembre 2025  
**Estado actual:** Sistema multi-tenant con gestión de pedidos, turnos, SMS, y notificaciones push

---

## 🎯 ARQUITECTURA DEL SISTEMA

### **Backend (.NET 9.0)**
- **Puerto:** 8080
- **Base de datos:** SQLite (`app.db`)
- **API:** RESTful con Minimal APIs
- **Autenticación:** JWT (Token válido por 12 horas)
- **Endpoints principales:**
  - `/api/auth/login` - Login con email/contraseña
  - `/api/clientes/*` - Gestión de clientes
  - `/api/pedidos/*` - Sistema de pedidos
  - `/api/turnos/*` - Sistema de turnos
  - `/api/servicios/*` - Gestión de servicios
  - `/api/profesionales/*` - Gestión de profesionales
  - `/api/sms/*` - Envío de SMS (Twilio)
  - `/api/notifications/push/*` - Notificaciones Push (OneSignal)

### **Frontend (Blazor Server .NET 9.0)**
- **Puerto:** 8081
- **URL HTTPS:** `https://psychic-spoon-wrj4q77wvwqpcvvg-8081.app.github.dev`
- **Páginas principales:**
  - `/login` - Login de usuarios
  - `/pedidos` - Gestión de pedidos
  - `/turnos` - Agenda de turnos
  - `/clientes` - Gestión de clientes
  - `/profesionales` - Gestión de profesionales
  - `/servicios` - Gestión de servicios
  - `/notificaciones` - Centro de notificaciones

---

## 🏗️ CARACTERÍSTICAS IMPLEMENTADAS

### ✅ **1. SISTEMA MULTI-TENANT**
- **Tabla `Empresas`:** Cada empresa tiene su propio espacio
- **Roles:** Administrador, Profesional, Cliente, Conductor
- **Seguridad:** JWT con claims de EmpresaId, ClienteId, Role
- **Aislamiento:** Los datos de cada empresa están completamente separados

### ✅ **2. GESTIÓN DE PEDIDOS (Artículos)**
- **Características:**
  - Crear pedidos con múltiples items
  - Estados: Pendiente, En Preparación, Listo, Entregado, Cancelado
  - Cálculo automático de totales
  - Historial de pedidos
  - Filtros por estado y fecha
- **Tablas involucradas:** `Pedidos`, `PedidoItems`, `Articulos`, `Clientes`

### ✅ **3. SISTEMA DE TURNOS (Servicios)**
- **Características:**
  - Agenda de turnos con profesionales
  - Duración configurable por servicio
  - Horarios de empresa (lunes a domingo)
  - Feriados y días no laborables
  - Estados: Pendiente, Confirmado, Completado, Cancelado
  - Disponibilidad automática por profesional
- **Tablas involucradas:** `TurnosServicio`, `Servicios`, `Profesionales`, `HorariosEmpresa`

### ✅ **4. ENVÍO DE SMS (Twilio)**
- **Configuración:**
  - Account SID y Auth Token por empresa
  - Número de origen configurable
  - Habilitación/deshabilitación por empresa
- **Funcionalidad:**
  - Envío individual y masivo
  - Plantillas de mensajes
  - Historial de SMS enviados
  - Estado de entrega
- **Endpoints:**
  - `POST /api/sms/send` - Enviar SMS individual
  - `POST /api/sms/send-bulk` - Envío masivo
  - `GET /api/sms/history` - Historial

### ✅ **5. NOTIFICACIONES PUSH (OneSignal)**
- **Configuración:**
  - App ID: `00ef8342-a339-4065-a59a-8acfd32cbf7e`
  - OneSignal SDK v16 oficial
  - Service Worker automático
- **Funcionalidad:**
  - Registro de dispositivos por cliente
  - Segmentación con tags (empresa_id, cliente_id, user_type)
  - Notificaciones funcionan con navegador cerrado ✅
  - Popup de activación UX profesional
- **Tablas:** `ClienteNotificaciones`
- **Endpoints:**
  - `POST /api/notifications/push/register` - Registrar dispositivo
  - `GET /api/notifications/push/estado` - Estado de notificaciones
  - `POST /api/notifications/push/send` - Enviar notificación
  - `POST /api/notifications/push/send-bulk` - Envío masivo

### ✅ **6. GESTIÓN DE CLIENTES**
- **Datos:**
  - Nombre, Apellido, Email, Teléfono
  - Dirección completa (calle, número, localidad, provincia, CP)
  - Coordenadas GPS (latitud, longitud)
  - Documento (tipo y número)
  - Registro fiscal
  - Observaciones
- **Funcionalidad:**
  - CRUD completo
  - Búsqueda por email
  - Historial de pedidos y turnos
  - Notificaciones por cliente

### ✅ **7. GESTIÓN DE PROFESIONALES**
- **Datos:**
  - Nombre, Apellido, Email, Teléfono
  - Servicios asignados
  - Horarios disponibles
  - Color de agenda
- **Funcionalidad:**
  - CRUD completo
  - Asignación de servicios
  - Gestión de disponibilidad
  - Agenda personal

---

## 🔧 INTEGRACIONES EXTERNAS

### **1. Twilio (SMS)**
```json
{
  "SmsAccountSid": "ACxxxxx",
  "SmsAuthToken": "xxxxx",
  "SmsFromNumber": "+1234567890"
}
```

### **2. OneSignal (Push Notifications)**
```json
{
  "AppId": "00ef8342-a339-4065-a59a-8acfd32cbf7e",
  "RestApiKey": "os_v2_app_adxygqvdhfagljm2rlh5glf7pz3xpcencfnucluq4q2gjsddlev3653mxvuywswipt45yiymyricruqfqvajxxokvapmctapg7xlgby"
}
```

---

## 🗄️ ESTRUCTURA DE BASE DE DATOS

### **Tablas principales:**

1. **Empresas**
   - Id, Nombre, EmailAdmin, TipoNegocio (1=Artículos, 2=Servicios, 3=Ambas)
   - Configuración SMS (SmsAccountSid, SmsAuthToken, SmsFromNumber, SmsHabilitado)
   - TokenSeguridad, Activa, FechaRegistro

2. **Clientes**
   - Id, EmpresaId, Nombre, Apellido, Email, Telefono
   - Dirección completa + GPS
   - Documento, RegistroFiscalTipo, Observaciones

3. **Pedidos** (Artículos)
   - Id, EmpresaId, ClienteId, NumeroPedido
   - Estado, FechaPedido, FechaEntrega, Total
   - Observaciones

4. **PedidoItems**
   - Id, PedidoId, ArticuloId, Cantidad, PrecioUnitario, Subtotal

5. **TurnosServicio** (Servicios)
   - Id, EmpresaId, ClienteId, ServicioId, ProfesionalId
   - FechaTurno, HoraInicio, HoraFin, Duracion
   - Estado, Observaciones

6. **Servicios**
   - Id, EmpresaId, Nombre, Descripcion, Precio, Duracion
   - Activo

7. **Profesionales**
   - Id, EmpresaId, Nombre, Apellido, Email, Telefono
   - ColorAgenda, Activo

8. **HorariosEmpresa**
   - Id, EmpresaId, DiaSemana (0=Domingo, 6=Sábado)
   - HoraApertura, HoraCierre, Cerrado
   - EsFeriado, FechaFeriado

9. **ClienteNotificaciones** (Push)
   - Id, ClienteId, EmpresaId, OneSignalPlayerId
   - Dispositivo, Habilitado, FechaRegistro

10. **Notificaciones**
    - Id, EmpresaId, DestinatarioEmail, Titulo, Mensaje
    - Tipo (1=TurnoNuevo, 2=TurnoCancelado, 3=TurnoModificado, 4=TurnoProximo, 5=Sistema)
    - Leida, FechaCreacion, UrlAccion

---

## 🔐 AUTENTICACIÓN Y SEGURIDAD

### **JWT Configuration**
```json
{
  "Jwt": {
    "SecretKey": "this-is-a-very-long-and-secure-secret-key-for-jwt-token-generation-at-least-32-characters",
    "Issuer": "AlasExpressBackend",
    "Audience": "AlasExpressFrontend",
    "AccessTokenExpirationMinutes": "720",  // 12 horas
    "RefreshTokenExpirationDays": "7"
  }
}
```

### **Claims del Token:**
- `ClaimTypes.Email` - Email del usuario
- `ClaimTypes.Role` - Rol (Administrador, Profesional, Cliente, Conductor)
- `EmpresaId` - ID de la empresa (multi-tenant)
- `ClienteId` - ID del cliente (solo para rol Cliente)

---

## 📱 NOTIFICACIONES PUSH - DETALLES TÉCNICOS

### **Flujo de activación:**
1. Usuario inicia sesión
2. Frontend espera 3 segundos
3. Verifica si ya tiene notificaciones registradas (`/api/notifications/push/estado`)
4. Si NO está registrado → Muestra popup de activación
5. Usuario hace click en "Activar Notificaciones"
6. OneSignal SDK solicita permisos del navegador
7. OneSignal genera Player ID único
8. Frontend registra el dispositivo en backend (`/api/notifications/push/register`)
9. Backend guarda en tabla `ClienteNotificaciones`
10. Backend configura tags en OneSignal (empresa_id, cliente_id, user_type)

### **Archivos clave:**
- `/FrontEnd/wwwroot/OneSignalSDKWorker.js` - Service Worker oficial
- `/FrontEnd/wwwroot/js/onesignal-helper.js` - Helper de integración (241 líneas)
- `/FrontEnd/Shared/PopupNotificaciones.razor` - Popup de activación
- `/FrontEnd/Pages/_Host.cshtml` - Incluye SDK de OneSignal
- `/BackEnd/Services/NotificationPushService.cs` - Servicio de notificaciones

### **Tags de segmentación:**
```json
{
  "empresa_id": 1,
  "cliente_id": 123,
  "cliente_nombre": "Juan Pérez",
  "cliente_email": "juan@example.com",
  "user_type": "cliente"
}
```

---

## 🚨 PROBLEMAS CONOCIDOS (ANTES DE WHATSAPP)

### ⚠️ **PROBLEMA ACTUAL (24 NOV 2025):**
- **Calendario de turnos NO funciona** - No se pueden crear turnos
- **Algunos servicios NO se aceptan**
- **Error del Dispatcher** en NavMenu.razor (timer de notificaciones)
- Causa probable: Cambios realizados durante implementación de notificaciones

### 🔴 **DECISIÓN:**
Restaurar backup del **22 de noviembre** ANTES de WhatsApp

---

## 📦 BACKUPS DISPONIBLES

1. **BACKUP_COMPLETO_20251122_011956.tar.gz**
   - Fecha: 22/11/2025 01:19:56
   - Estado: Sistema funcionando correctamente
   - Incluye: SMS completo, pedidos, turnos

2. **backup_sms_completo_20251122_231007.tar.gz**
   - Fecha: 22/11/2025 23:10:07
   - Estado: SMS implementado y funcionando

3. **backup_sin_sms_listo_push_20251124_160817.tar.gz**
   - Fecha: 24/11/2025 16:08:17
   - Estado: Push completo, antes de cambios que rompieron turnos

---

## 🛠️ COMANDOS ÚTILES

### **Iniciar servicios:**
```bash
# Backend
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet run

# Frontend
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet run
```

### **Ver base de datos:**
```bash
sqlite3 /workspaces/dotnet-codespaces/SampleApp/BackEnd/app.db

# Listar tablas
.tables

# Ver estructura de tabla
.schema Clientes

# Ver datos
SELECT * FROM Clientes;
```

### **Restaurar backup:**
```bash
cd /workspaces/dotnet-codespaces
tar -xzf backups/BACKUP_COMPLETO_20251122_011956.tar.gz
```

---

## 📝 CREDENCIALES DE PRUEBA

### **Usuario Administrador:**
- **Email:** carpinteriaelgringo@gmail.com
- **Contraseña:** (solicitar al usuario)

### **OneSignal:**
- **Player ID actual:** a87043df-6be5-481c-97ab-cf235302b352
- **Dashboard:** https://dashboard.onesignal.com/

---

## 🎨 UI/UX IMPLEMENTADO

### **Colores principales:**
- Primary: `#0d6efd` (Azul Bootstrap)
- Success: `#198754` (Verde)
- Warning: `#ffc107` (Amarillo)
- Danger: `#dc3545` (Rojo)

### **Componentes custom:**
- Navbar con logo y nombre de empresa
- Cards con sombra y hover
- Modals responsivos
- Formularios con validación
- Alertas con iconos
- Badges de estado
- Spinners de carga

---

## 📊 MÉTRICAS DEL SISTEMA

- **Total de archivos:** ~150
- **Líneas de código backend:** ~8,000
- **Líneas de código frontend:** ~6,000
- **Endpoints API:** ~50
- **Páginas frontend:** ~15
- **Migraciones de BD:** ~20

---

## 🔄 PRÓXIMOS PASOS (DESPUÉS DE RESTAURAR)

1. ✅ Restaurar backup del 22 de noviembre
2. ✅ Verificar que turnos funcionen correctamente
3. ✅ Verificar que servicios funcionen
4. ✅ Eliminar directorio WhatsAppService
5. ⏳ **IMPLEMENTAR ONESIGNAL DESDE CERO** (ver sección siguiente)

---

## 📱 GUÍA RÁPIDA: IMPLEMENTAR ONESIGNAL DESDE CERO

### **IMPORTANTE:** Esta guía te permitirá implementar notificaciones push con OneSignal funcionando **ONLINE y OFFLINE** (con navegador cerrado).

### **PASO 1: Configuración de OneSignal (5 min)**

1. Ir a https://dashboard.onesignal.com/
2. Ya tienes la app creada con:
   - **App ID:** `00ef8342-a339-4065-a59a-8acfd32cbf7e`
   - **REST API Key:** `os_v2_app_adxygqvdhfagljm2rlh5glf7pz3xpcencfnucluq4q2gjsddlev3653mxvuywswipt45yiymyricruqfqvajxxokvapmctapg7xlgby`

3. En el dashboard, agregar URL autorizada:
   - Settings → Platforms → Web → Allowed Origins
   - Agregar: `https://psychic-spoon-wrj4q77wvwqpcvvg-8081.app.github.dev`

### **PASO 2: Backend - Agregar configuración (2 min)**

Editar `/BackEnd/appsettings.json`:
```json
{
  "OneSignal": {
    "AppId": "00ef8342-a339-4065-a59a-8acfd32cbf7e",
    "RestApiKey": "os_v2_app_adxygqvdhfagljm2rlh5glf7pz3xpcencfnucluq4q2gjsddlev3653mxvuywswipt45yiymyricruqfqvajxxokvapmctapg7xlgby"
  }
}
```

### **PASO 3: Backend - Crear tabla en base de datos (3 min)**

Ejecutar migración:
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet ef migrations add AddClienteNotificaciones
dotnet ef database update
```

O crear directamente en SQLite:
```sql
CREATE TABLE "ClienteNotificaciones" (
    "Id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ClienteId" INTEGER NOT NULL,
    "EmpresaId" INTEGER NOT NULL,
    "OneSignalPlayerId" TEXT NOT NULL,
    "Dispositivo" TEXT NOT NULL,
    "Habilitado" INTEGER NOT NULL DEFAULT 1,
    "FechaRegistro" TEXT NOT NULL,
    "UltimaNotificacion" TEXT,
    FOREIGN KEY("ClienteId") REFERENCES "Clientes"("Id"),
    FOREIGN KEY("EmpresaId") REFERENCES "Empresas"("Id")
);
CREATE INDEX "IX_ClienteNotificaciones_ClienteId" ON "ClienteNotificaciones" ("ClienteId");
CREATE INDEX "IX_ClienteNotificaciones_OneSignalPlayerId" ON "ClienteNotificaciones" ("OneSignalPlayerId");
```

### **PASO 4: Backend - Crear servicio NotificationPushService.cs (10 min)**

Crear archivo `/BackEnd/Services/NotificationPushService.cs` con:
- Método `RegistrarDispositivoAsync()` - Registra dispositivo del cliente
- Método `ObtenerEstadoNotificacionesAsync()` - Obtiene estado de notificaciones
- Método `EnviarNotificacionAsync()` - Envía notificación a un cliente
- Método `EnviarNotificacionMasivaAsync()` - Envío masivo por empresa
- Método `ConfigurarTagsOneSignalAsync()` - Configura tags de segmentación

**Tags importantes:**
```csharp
{
    "empresa_id": empresaId,
    "cliente_id": clienteId,
    "cliente_nombre": nombre,
    "cliente_email": email,
    "user_type": "cliente"
}
```

### **PASO 5: Backend - Crear endpoints (5 min)**

En `/BackEnd/Program.cs`, agregar grupo de endpoints:
```csharp
var pushGroup = app.MapGroup("/api/notifications/push")
    .WithTags("Notificaciones Push")
    .RequireAuthorization();

// POST /api/notifications/push/register
pushGroup.MapPost("/register", async (request) => { ... });

// GET /api/notifications/push/estado
pushGroup.MapGet("/estado", async () => { ... });

// POST /api/notifications/push/send
pushGroup.MapPost("/send", async (request) => { ... });

// POST /api/notifications/push/send-bulk
pushGroup.MapPost("/send-bulk", async (request) => { ... });
```

### **PASO 6: Frontend - Agregar OneSignal SDK (2 min)**

Editar `/FrontEnd/Pages/_Host.cshtml`, agregar antes de `</head>`:
```html
<!-- OneSignal SDK - Notificaciones Push -->
<script src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js" defer></script>
```

### **PASO 7: Frontend - Crear Service Worker (1 min)**

Crear archivo `/FrontEnd/wwwroot/OneSignalSDKWorker.js`:
```javascript
importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js');
```

### **PASO 8: Frontend - Crear helper JavaScript (10 min)**

Crear archivo `/FrontEnd/wwwroot/js/onesignal-helper.js` con funciones:
- `waitForOneSignal()` - Espera a que SDK se cargue
- `solicitarPermisoNotificaciones()` - Solicita permisos
- `generarDeviceId()` - Obtiene Player ID de OneSignal
- `verificarSuscripcionActiva()` - Verifica estado
- `obtenerInfoSuscripcion()` - Info para debugging

### **PASO 9: Frontend - Crear PopupNotificaciones.razor (20 min)**

Crear componente `/FrontEnd/Shared/PopupNotificaciones.razor` con:
- Verificación de autenticación (token JWT)
- Verificación de registro existente
- Popup modal con diseño profesional
- Botón "Activar Notificaciones"
- Manejo de estados: Inactivo, Solicitando, Activado, Error
- Logs extensivos para debugging

**Flujo del popup:**
1. Usuario inicia sesión
2. Espera 3 segundos (para que vea la interfaz)
3. Verifica si tiene token JWT (autenticado)
4. Verifica si ya está registrado (`/api/notifications/push/estado`)
5. Si NO registrado → Muestra popup
6. Usuario click → Solicita permisos
7. OneSignal genera Player ID
8. Registra en backend
9. Configura tags en OneSignal
10. Oculta popup

### **PASO 10: Frontend - Agregar popup al MainLayout (1 min)**

Editar `/FrontEnd/Shared/MainLayout.razor`, agregar al final:
```razor
<PopupNotificaciones />
```

### **PASO 11: Extender tiempo de expiración del token JWT (2 min)**

Editar `/BackEnd/appsettings.Development.json`:
```json
{
  "Jwt": {
    "AccessTokenExpirationMinutes": "720"  // 12 horas
  }
}
```

**Motivo:** Las notificaciones funcionan en background con Service Worker, pero el registro inicial requiere token válido. Con 12 horas, los usuarios no tendrán que re-autenticarse constantemente.

### **PASO 12: Probar notificaciones (5 min)**

1. **Probar registro:**
   - Iniciar sesión en la app
   - Ver popup de activación
   - Click en "Activar Notificaciones"
   - Aceptar permisos del navegador
   - Verificar en consola: `✅ Dispositivo registrado exitosamente`

2. **Probar envío desde dashboard:**
   - Ir a OneSignal Dashboard
   - Messages → New Push
   - Escribir mensaje
   - Send to → All Users (o filtrar por tags)
   - Send Message

3. **Verificar notificación:**
   - ✅ Con navegador ABIERTO → Notificación en la esquina
   - ✅ Con navegador CERRADO → Notificación del sistema operativo
   - ✅ Con pestaña CERRADA → Notificación del sistema operativo

### **PASO 13: Verificar que funcione OFFLINE (3 min)**

**Prueba 1: Navegador cerrado**
1. Cerrar completamente el navegador
2. Enviar notificación desde OneSignal dashboard
3. Debe aparecer notificación del sistema operativo

**Prueba 2: Pestaña cerrada**
1. Cerrar pestaña de la app
2. Dejar navegador abierto con otras pestañas
3. Enviar notificación desde OneSignal dashboard
4. Debe aparecer notificación del sistema operativo

**¿Por qué funciona offline?**
- OneSignal registra un **Service Worker** en el navegador
- El Service Worker es independiente de la pestaña
- El navegador mantiene el Service Worker activo en background
- OneSignal envía notificaciones directamente al Service Worker
- El Service Worker muestra la notificación incluso si la app está cerrada

---

## ⚙️ CONFIGURACIÓN AVANZADA (Opcional)

### **Enviar notificación desde backend:**

```csharp
var notificationService = new NotificationPushService(httpClient, configuration);

await notificationService.EnviarNotificacionAsync(
    clienteId: 123,
    titulo: "Nuevo turno agendado",
    mensaje: "Tu turno es mañana a las 10:00 AM",
    url: "https://tu-app.com/turnos/456"
);
```

### **Segmentación por empresa:**

```csharp
// Enviar solo a clientes de una empresa específica
await notificationService.EnviarNotificacionMasivaAsync(
    empresaId: 1,
    titulo: "Promoción especial",
    mensaje: "50% de descuento en todos los servicios"
);
```

### **Filtros personalizados:**

En OneSignal dashboard, puedes filtrar por tags:
- `empresa_id = 1` → Solo clientes de empresa 1
- `user_type = cliente` → Solo clientes (no admin/profesional)
- `cliente_id = 123` → Cliente específico

---

## 🚨 TROUBLESHOOTING

### **Problema: "Notificaciones no llegan"**
- Verificar permisos del navegador (debe estar "Permitido")
- Verificar que Player ID esté registrado en la tabla `ClienteNotificaciones`
- Ver logs del backend: `tail -f /tmp/backend.log`
- Ver logs del frontend en consola del navegador

### **Problema: "Popup no aparece"**
- Verificar que usuario esté autenticado (token JWT)
- Ver logs en consola: `🔑 Token check: True/False`
- Verificar que no esté ya registrado: `📋 Verificando registro existente...`

### **Problema: "Token expirado"**
- Usuario debe cerrar sesión e iniciar sesión nuevamente
- El nuevo token tendrá 12 horas de validez
- Verificar configuración en `appsettings.Development.json`

### **Problema: "Error CORS"**
- Verificar URL autorizada en OneSignal dashboard
- Debe ser exactamente: `https://psychic-spoon-wrj4q77wvwqpcvvg-8081.app.github.dev`
- Sin barra final `/`

---

## 💡 LECCIONES APRENDIDAS

1. **Hacer backups frecuentes** antes de cambios grandes
2. **Probar funcionalidades existentes** después de cada cambio
3. **No modificar múltiples módulos a la vez**
4. **Logs extensivos** para debugging
5. **Token JWT con tiempo adecuado** (12 horas para apps de trabajo)
6. **Service Workers funcionan en background** - No necesitan la app abierta
7. **OneSignal maneja las notificaciones offline** - Solo necesitas registrar el dispositivo una vez
8. **Eliminar WhatsApp/SMS antes de empezar con Push** - Evita conflictos

---

## 📝 CHECKLIST PARA NUEVO CHAT

Cuando empieces un nuevo chat, dile al asistente:

> "Hola, necesito implementar notificaciones push con OneSignal. El sistema está en el backup del 22 de noviembre (sin WhatsApp/SMS). Lee el archivo `HISTORIAL_PROYECTO_COMPLETO.md` sección **GUÍA RÁPIDA: IMPLEMENTAR ONESIGNAL DESDE CERO**. Necesito que funcione ONLINE y OFFLINE (con navegador cerrado). Sigamos los pasos 1 a 13."

---

**Última actualización:** 24 de noviembre de 2025 23:00  
**Estado del proyecto:** ✅ Restaurado a backup estable del 22 de noviembre  
**WhatsAppService:** ✅ Eliminado  
**Listo para:** Implementar OneSignal desde cero
