# Facturación Electrónica AFIP — Guía de Mantenimiento

> Documento de referencia para cualquier persona que necesite mantener, debuggear o extender el sistema de facturación electrónica AFIP integrado en RestoGoMax.

**Última actualización:** Febrero 2026  
**SDK utilizado:** `@afipsdk/afip.js v1.1.2`

---

## Índice

1. [Arquitectura General](#1-arquitectura-general)
2. [Archivos del Sistema](#2-archivos-del-sistema)
3. [Base de Datos](#3-base-de-datos)
4. [Backend — Endpoints API](#4-backend--endpoints-api)
5. [Backend — Servicio AFIP](#5-backend--servicio-afip)
6. [Frontend — Wizard de Configuración](#6-frontend--wizard-de-configuración)
7. [Frontend — Impresión de Facturas](#7-frontend--impresión-de-facturas)
8. [Integración con Delivery](#8-integración-con-delivery)
9. [Traducciones](#9-traducciones)
10. [Flujo Completo de Configuración](#10-flujo-completo-de-configuración)
11. [Flujo de Generación de Factura](#11-flujo-de-generación-de-factura)
12. [Variables de Entorno](#12-variables-de-entorno)
13. [Manejo de Certificados](#13-manejo-de-certificados)
14. [Tipos de Comprobante e IVA](#14-tipos-de-comprobante-e-iva)
15. [Resolución de Problemas](#15-resolución-de-problemas)
16. [Consideraciones de Seguridad](#16-consideraciones-de-seguridad)
17. [Historial de Cambios](#17-historial-de-cambios)

---

## 1. Arquitectura General

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                          │
│    src/components/AdminAfipSetup.jsx (Wizard)        │
│    src/components/InvoicePrintView.jsx (Impresión)   │
│                      │                               │
│                      │ fetch()                       │
├──────────────────────┼──────────────────────────────┤
│                    BACKEND                           │
│    chat-platform/src/server/routes/afipRoutes.ts     │
│                      │                               │
│    chat-platform/src/server/services/afipService.ts  │
│                      │                               │
│                      │ @afipsdk/afip.js               │
├──────────────────────┼──────────────────────────────┤
│                   EXTERNO                            │
│              AFIP Web Services (WSFE)                │
│              Supabase (PostgreSQL)                   │
└─────────────────────────────────────────────────────┘
```

- **Frontend:** React (JSX) con Vite. Dos apps idénticas: `/src/` (RestoGoMax) y `/RestoGo/src/` (RestoGo). Ambos archivos `AdminAfipSetup.jsx` deben mantenerse sincronizados.
- **Backend:** Express.js en TypeScript, desplegado en Railway desde `/chat-platform/`.
- **Base de datos:** Supabase (PostgreSQL) con RLS habilitado.
- **URL del backend en producción:** `https://restogomax-production-2288.up.railway.app`

---

## 2. Archivos del Sistema

### Backend (`chat-platform/`)

| Archivo | Propósito |
|---------|-----------|
| `src/server/routes/afipRoutes.ts` | Endpoints REST de AFIP (10 rutas) |
| `src/server/services/afipService.ts` | Servicio singleton con toda la lógica AFIP |
| `src/server/services/deliveryMenuService.ts` | Integración automática: factura al confirmar delivery |
| `package.json` | Dependencia `@afipsdk/afip.js: ^1.1.2` |

### Frontend (`src/` y `RestoGo/src/`)

| Archivo | Propósito |
|---------|-----------|
| `components/AdminAfipSetup.jsx` | Wizard de configuración de 5 pasos |
| `components/InvoicePrintView.jsx` | Vista de impresión de factura (formato AFIP) |
| `lib/translations.js` | 46 claves de traducción `afip_*` (español e inglés) |

### Base de datos

| Archivo | Propósito |
|---------|-----------|
| `database/migrations/afip_facturacion.sql` | Script SQL idempotente para Supabase |

### ⚠️ IMPORTANTE: Sincronización de archivos

Los archivos `AdminAfipSetup.jsx` y `InvoicePrintView.jsx` existen en **dos ubicaciones**:
- `/src/components/` (RestoGoMax)
- `/RestoGo/src/components/` (RestoGo)

**Cualquier cambio debe aplicarse en ambas ubicaciones.** Se recomienda editar uno y copiar al otro:
```bash
cp src/components/AdminAfipSetup.jsx RestoGo/src/components/AdminAfipSetup.jsx
```

---

## 3. Base de Datos

### Tabla `afip_config` (1 registro por restaurante)

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | UUID PK | Auto-generado |
| `restaurant_id` | UUID UNIQUE | FK → `restaurants(id)` ON DELETE CASCADE |
| `cuit` | TEXT NOT NULL | CUIT del contribuyente (11 dígitos, sin guiones) |
| `razon_social` | TEXT NOT NULL | Razón social tal cual está en AFIP |
| `condicion_iva` | TEXT | `monotributo` / `responsable_inscripto` / `exento` |
| `domicilio_fiscal` | TEXT | Dirección fiscal |
| `punto_venta` | INTEGER | Punto de venta electrónico (default: 1) |
| `cert_content` | TEXT | Certificado .crt codificado en base64 |
| `key_content` | TEXT | Clave privada .key codificada en base64 |
| `cert_filename` | TEXT | Nombre original del archivo .crt |
| `key_filename` | TEXT | Nombre original del archivo .key |
| `facturacion_enabled` | BOOLEAN | ¿Está activa la facturación automática? |
| `environment` | TEXT | `homologacion` (testing) / `produccion` |
| `setup_step` | INTEGER | Paso actual del wizard (0–5) |
| `last_invoice_date` | TIMESTAMPTZ | Fecha de la última factura emitida |
| `last_invoice_number` | INTEGER | Número de la última factura |
| `total_invoices_issued` | INTEGER | Contador total de facturas |
| `created_at` / `updated_at` | TIMESTAMPTZ | Timestamps automáticos |

### Tabla `afip_invoices` (1 registro por factura emitida)

| Columna | Tipo | Descripción |
|---------|------|-------------|
| `id` | UUID PK | Auto-generado |
| `restaurant_id` | UUID | FK → `restaurants(id)` |
| `delivery_order_id` | UUID | FK → `delivery_orders(id)` (si aplica) |
| `order_id` | UUID | ID de orden del local (si aplica) |
| `payment_id` | UUID | ID del pago asociado |
| `cae` | TEXT NOT NULL | Código de Autorización Electrónica de AFIP |
| `cae_vto` | DATE NOT NULL | Fecha de vencimiento del CAE |
| `cbte_tipo` | INTEGER | Tipo de comprobante (1=A, 6=B, 11=C) |
| `cbte_nro` | INTEGER | Número de comprobante |
| `punto_venta` | INTEGER | Punto de venta utilizado |
| `doc_tipo` | INTEGER | Tipo doc. cliente (80=CUIT, 96=DNI, 99=Cons. Final) |
| `doc_nro` | TEXT | Número de documento del cliente |
| `cliente_nombre` | TEXT | Nombre del cliente |
| `imp_total` | DECIMAL(12,2) | Importe total |
| `imp_neto` | DECIMAL(12,2) | Importe neto (sin IVA) |
| `imp_iva` | DECIMAL(12,2) | Importe IVA |
| `iva_detalle` | JSONB | Detalle de alícuotas IVA |
| `status` | TEXT | `approved` / `rejected` / `error` |
| `afip_response` | JSONB | Respuesta cruda de AFIP |
| `qr_data` | TEXT | URL del QR fiscal |
| `items` | JSONB | Detalle de ítems facturados |
| `created_at` | TIMESTAMPTZ | Fecha de creación |

### Columnas agregadas a tablas existentes

- **`delivery_customers`**: `doc_tipo` (INT), `doc_nro` (TEXT), `condicion_iva` (TEXT), `razon_social` (TEXT)
- **`delivery_orders`**: `invoice_id` (UUID), `factura_status` (TEXT: `none`/`pending`/`success`/`error`/`skipped`)
- **`payments`**: `invoice_id` (UUID)

### Índices

```sql
afip_config_restaurant_id_idx ON afip_config(restaurant_id)
afip_invoices_restaurant_id_idx ON afip_invoices(restaurant_id)
afip_invoices_created_at_idx ON afip_invoices(created_at DESC)
afip_invoices_payment_id_idx ON afip_invoices(payment_id)
afip_invoices_delivery_order_id_idx ON afip_invoices(delivery_order_id)
```

### Ejecutar la migración

El script es **idempotente** (usa `IF NOT EXISTS`, `DROP POLICY IF EXISTS`). Se puede ejecutar directamente en el **SQL Editor de Supabase**:

```
Supabase Dashboard → SQL Editor → Pegar contenido de database/migrations/afip_facturacion.sql → Run
```

---

## 4. Backend — Endpoints API

Todos los endpoints están en `afipRoutes.ts` y usan el prefijo `/api/afip/:restaurantId`.

| Método | Endpoint | Descripción | Body/Params |
|--------|----------|-------------|-------------|
| `GET` | `/config` | Obtener config AFIP | — |
| `POST` | `/config` | Guardar/actualizar config | JSON con campos de `afip_config` |
| `POST` | `/upload-cert` | Subir certificado .crt | `{ content: base64, filename: string }` |
| `POST` | `/upload-key` | Subir clave privada .key | `{ content: base64, filename: string }` |
| `POST` | `/test` | Test de homologación | — |
| `POST` | `/invoice` | Generar factura | `{ total, items?, docTipo?, docNro?, clienteNombre?, orderId?, deliveryOrderId?, paymentId? }` |
| `GET` | `/invoices` | Historial paginado | Query: `limit`, `offset` |
| `GET` | `/invoices/:id` | Detalle de factura | Param: `id` (UUID) |
| `GET` | `/last-voucher` | Último nro. comprobante AFIP | Query: `cbteTipo` (opcional) |
| `GET` | `/status` | Estado general AFIP | — |

### Respuestas

Todos los endpoints responden con formato `{ success: boolean, ...data }` o `{ success: false, error: string }`.

El endpoint `GET /config` **nunca** envía `cert_content` ni `key_content` al frontend. En su lugar, envía `has_cert: boolean` y `has_key: boolean`.

---

## 5. Backend — Servicio AFIP

### Clase `AfipService` (singleton)

El servicio en `afipService.ts` encapsula toda la interacción con AFIP.

#### Manejo de instancias SDK

```typescript
getAfipInstance(restaurantId: string): Promise<Afip>
```
- Lee config de la DB
- Decodifica cert/key de base64
- Escribe archivos temporales en `/tmp/afip-certs/{restaurantId}/`
- Crea instancia del SDK con `CUIT`, rutas a cert/key, y flag `production` según `config.environment`
- **Cachea** instancias por `restaurantId` para reutilización

#### Tipos de comprobante

```typescript
const CBTE_TIPO = {
  FACTURA_A: 1,
  FACTURA_B: 6,
  FACTURA_C: 11,
  NOTA_CREDITO_A: 3,
  NOTA_CREDITO_B: 8,
  NOTA_CREDITO_C: 13,
};
```

#### Lógica de determinación de tipo

```
Responsable Inscripto + Cliente con CUIT → Factura A
Responsable Inscripto + Cliente sin CUIT → Factura B
Monotributo o Exento                    → Factura C
```

#### Cálculo de IVA

- **Responsable Inscripto**: Se calcula IVA 21%. `impNeto = total / 1.21`, `impIVA = total - impNeto`
- **Monotributo / Exento**: NO se discrimina IVA. `impNeto = total`, `impIVA = 0`

---

## 6. Frontend — Wizard de Configuración

### Componente `AdminAfipSetup.jsx`

Wizard de 5 pasos con stepper visual. Recibe `restaurant` como prop.

#### Paso 0: Datos Fiscales
- **Campos:** CUIT (validación 11 dígitos), Razón Social, Condición IVA (select), Domicilio Fiscal
- **Guía expandible:** "¿Cómo obtener mi CUIT?"
- **Acción:** `POST /config` → avanza a paso 1

#### Paso 1: Certificado Digital
- **Instrucciones:** Guía de 5 pasos para obtener certificado desde AFIP (con link directo al login de AFIP)
- **Upload:** Dos zonas drag/drop para `.crt` (certificado) y `.key` (clave privada)
- **Acción:** Sube archivos via `POST /upload-cert` y `POST /upload-key` → cuando ambos están subidos, habilita botón "Continuar"

#### Paso 2: Punto de Venta
- **Campo:** Número de punto de venta (1–99999)
- **Guía expandible:** Cómo habilitar punto de venta tipo "Web Services" en AFIP
- **Acción:** `POST /config` con `punto_venta` → avanza a paso 3

#### Paso 3: Test de Homologación
- **Botón:** "Ejecutar Test de Homologación"
- **Resultado:** Muestra CAE, número de comprobante, punto de venta
- **Acción:** `POST /test` → si OK, avanza a paso 4

#### Paso 4: Producción
- **Resumen:** Muestra toda la configuración
- **Warning:** Alerta sobre facturas con validez legal
- **Toggle:** Activar / Pausar facturación
- **Historial:** Tabla paginada de facturas emitidas con opción de imprimir

---

## 7. Frontend — Impresión de Facturas

### Componente `InvoicePrintView.jsx`

Modal que muestra la factura en formato imprimible conforme a normativa AFIP.

**Estructura:**
1. **Encabezado doble columna:**
   - Izquierda: Logo, razón social, domicilio, condición IVA
   - Centro: Letra del comprobante (A/B/C) con código
   - Derecha: Tipo factura, número formateado (0000-00000000), fecha, CUIT
2. **Datos del cliente:** Nombre, tipo y número de documento
3. **Detalle de ítems:** Tabla con descripción, cantidad, precio unitario, subtotal
4. **Totales:** Subtotal neto, IVA 21% (si corresponde), total
5. **CAE:** Número, vencimiento, QR fiscal
6. **Pie legal:** "Comprobante autorizado por AFIP" / "RG 4291/2018"

---

## 8. Integración con Delivery

En `deliveryMenuService.ts`, cuando se confirma un pago de delivery:

```
1. ¿facturacion_enabled === true?
   → SÍ: Genera factura automáticamente (Consumidor Final, docTipo 99)
          → Si éxito: log con CAE
          → Si error: marca factura_status = 'error' (NO bloquea la orden)
   → NO: marca factura_status = 'skipped'
```

**Importante:** La facturación es **non-blocking**. Si AFIP falla, la orden de delivery se procesa igual. El error se registra para revisión posterior.

---

## 9. Traducciones

46 claves con prefijo `afip_*` definidas en `src/lib/translations.js`:

- Español: líneas ~495–540
- Inglés: líneas ~1035+

Todas las claves usadas en el wizard están internacionalizadas via `useSettings().t()`.

---

## 10. Flujo Completo de Configuración

```
Admin abre pestaña "Facturación"
         │
         ▼
    ┌─────────────┐
    │ Paso 0:     │ Ingresa CUIT, Razón Social, Condición IVA, Domicilio
    │ Datos       │ → Guarda en afip_config (setup_step = 1)
    │ Fiscales    │
    └──────┬──────┘
           │
           ▼
    ┌─────────────┐
    │ Paso 1:     │ Va a AFIP, genera certificado digital
    │ Certificado │ Descarga .crt y .key
    │             │ Sube ambos archivos → se guardan en base64 en DB
    └──────┬──────┘ (setup_step = 2)
           │
           ▼
    ┌─────────────┐
    │ Paso 2:     │ Ingresa número de punto de venta electrónico
    │ Punto de    │ (Previamente dado de alta en AFIP como "Web Services")
    │ Venta       │ → Guarda en afip_config (setup_step = 3)
    └──────┬──────┘
           │
           ▼
    ┌─────────────┐
    │ Paso 3:     │ Ejecuta una factura de prueba ($1) contra AFIP Testing
    │ Test de     │ Si obtiene CAE → configuración OK
    │ Homologación│ → (setup_step = 4)
    └──────┬──────┘
           │
           ▼
    ┌─────────────┐
    │ Paso 4:     │ Revisa configuración, activa facturación
    │ Producción  │ → Cambia environment a 'produccion'
    │             │ → Activa facturacion_enabled = true
    └─────────────┘ (setup_step = 5)
```

---

## 11. Flujo de Generación de Factura

Cuando se llama a `generarFactura()`:

```
1.  Lee afip_config del restaurante
2.  Verifica que esté habilitada la facturación
3.  Crea instancia del SDK AFIP (con cert/key temporales en /tmp)
4.  Determina tipo de comprobante:
    - Resp. Inscripto + CUIT → Factura A (tipo 1)
    - Resp. Inscripto + otro → Factura B (tipo 6)
    - Monotributo/Exento     → Factura C (tipo 11)
5.  Calcula IVA (21% solo para Resp. Inscripto)
6.  Consulta último comprobante a AFIP (para obtener el siguiente número)
7.  Arma objeto voucher con todos los datos
8.  Envía a AFIP via SDK → obtiene respuesta
9.  Extrae CAE y vencimiento
10. Genera datos para QR fiscal (URL con JSON base64)
11. Guarda factura en tabla afip_invoices
12. Actualiza contadores en afip_config
13. Si tiene paymentId → actualiza payments.invoice_id
14. Si tiene deliveryOrderId → actualiza delivery_orders (invoice_id + factura_status)
15. Retorna: { success, cae, caeVto, cbteNro, cbteTipo, puntoVenta, total, qrData }
```

---

## 12. Variables de Entorno

El sistema AFIP **no requiere variables de entorno propias**. Todo se configura por restaurante en la base de datos.

Variables usadas indirectamente:
- `SUPABASE_URL` — URL de la instancia Supabase (usada por `getSupabase()`)
- `SUPABASE_ANON_KEY` — Clave anónima de Supabase

---

## 13. Manejo de Certificados

### Almacenamiento
- Certificado (.crt) y clave privada (.key) se almacenan en `afip_config` como **texto base64**
- Campos: `cert_content`, `key_content`, `cert_filename`, `key_filename`

### Uso en runtime
1. El servicio lee base64 de la DB
2. Decodifica a texto plano (PEM)
3. Escribe archivos temporales en `/tmp/afip-certs/{restaurantId}/`
4. Pasa las rutas al SDK AFIP
5. Los archivos persisten durante la vida del proceso (reutilización)

### Obtención de certificados
El usuario debe obtener sus propios certificados desde el portal de AFIP:
1. Ingresar a AFIP con clave fiscal
2. Acceder a "Administración de Certificados Digitales"
3. Crear certificado → descargar .crt y .key
4. Asociar el certificado al servicio "wsfe" (Facturación Electrónica)
5. Subir ambos archivos en el wizard de la app

---

## 14. Tipos de Comprobante e IVA

### Tipos de comprobante

| Código | Nombre | Cuándo se usa |
|--------|--------|---------------|
| 1 | Factura A | Resp. Inscripto → Resp. Inscripto (con CUIT) |
| 6 | Factura B | Resp. Inscripto → Consumidor Final / otro |
| 11 | Factura C | Monotributo o Exento → cualquier cliente |
| 3 | Nota de Crédito A | Anulación de Factura A |
| 8 | Nota de Crédito B | Anulación de Factura B |
| 13 | Nota de Crédito C | Anulación de Factura C |

### Tipos de documento

| Código | Tipo |
|--------|------|
| 80 | CUIT |
| 96 | DNI |
| 99 | Consumidor Final (sin identificar) |

### IVA

| Condición | Discrimina IVA | Cálculo |
|-----------|---------------|---------|
| Responsable Inscripto | ✅ Sí (21%) | `neto = total / 1.21`, `iva = total - neto` |
| Monotributo | ❌ No | `neto = total`, `iva = 0` |
| Exento | ❌ No | `neto = total`, `iva = 0` |

---

## 15. Resolución de Problemas

### Error: "Endpoint no encontrado"
- **Causa:** El backend no compiló correctamente o no se desplegó.
- **Solución:** Verificar que `npx tsc --noEmit` no tenga errores en `chat-platform/`. Revisar logs de Railway.

### Error: "Certificado inválido" o "WSAA Error"
- **Causa:** Certificado .crt o clave .key incorrectos, vencidos, o no asociados al servicio wsfe en AFIP.
- **Solución:** Verificar en AFIP que el certificado esté vigente y asociado al servicio "wsfe". Resubir archivos si es necesario.

### Error al generar factura: "CUIT no habilitado"
- **Causa:** El CUIT no tiene habilitado el punto de venta electrónico tipo "Web Services".
- **Solución:** En AFIP → "Administración de Puntos de Venta" → dar de alta un punto tipo "Web Services".

### Error: "Número de comprobante incorrecto"
- **Causa:** Desfase entre el número local y el número en AFIP.
- **Solución:** El sistema consulta el último número a AFIP automáticamente. Si persiste, usar el endpoint `GET /last-voucher` para verificar.

### La facturación no se dispara en delivery
- **Causa:** `facturacion_enabled` está en `false` o `factura_status` = `skipped`.
- **Solución:** Verificar en `afip_config` que `facturacion_enabled = true` y `environment = 'produccion'`.

### Test de homologación falla
- **Causa:** Configuración incompleta o certificado no asociado a "WebServices - Testing" en AFIP.
- **Solución:** En AFIP → "Administrador de Relaciones de Clave Fiscal" → asociar el certificado a "WebServices - Testing" → servicio "wsfe".

---

## 16. Consideraciones de Seguridad

1. **Certificados en DB:** La clave privada se almacena encriptada en base64 en Supabase con RLS habilitado. Solo el backend accede a ella.
2. **Nunca al frontend:** Los endpoints `GET /config` nunca envían `cert_content` ni `key_content`. Solo envían `has_cert` y `has_key` (booleanos).
3. **Archivos temporales:** Los cert/key se escriben en `/tmp/` en el servidor. Se reutilizan y persisten solo durante la vida del proceso.
4. **Facturación non-blocking:** Errores de AFIP nunca bloquean una orden de delivery. Se registran para auditoría.

---

## 17. Historial de Cambios

| Fecha | Cambio |
|-------|--------|
| Feb 2026 | Implementación inicial completa del sistema AFIP |
| Feb 2026 | Creación de migración SQL idempotente para Supabase |
| Feb 2026 | Fix: Error de compilación TypeScript (import `getSupabase` faltante en `deliveryMenuService.ts`) |
| Feb 2026 | Fix: Navegación de pasos del wizard (off-by-one error en condiciones de step) |
| Feb 2026 | Simplificación del paso de Certificado: eliminada generación automática de CSR (openssl/node-forge). El usuario sube .crt y .key obtenidos directamente del portal AFIP |
| Feb 2026 | Fix: Archivo `AdminAfipSetup.jsx` corrupto — restaurada función `fetchConfig` y reemplazada `generateCSR` por `savePuntoVenta` |

---

## Apéndice: Ejecutar el SQL en Supabase

```bash
# El script está en:
database/migrations/afip_facturacion.sql

# Ejecución:
# 1. Ir a Supabase Dashboard → SQL Editor
# 2. Pegar el contenido completo del archivo
# 3. Hacer clic en "Run"
# 4. Verificar que no haya errores
# 5. Las tablas y columnas se crean solo si no existen (idempotente)
```

---

## Apéndice: Verificar que todo funciona

```bash
# Verificar que el backend responde
curl https://restogomax-production-2288.up.railway.app/api/health

# Verificar que las rutas AFIP existen (reemplazar RESTAURANT_ID)
curl https://restogomax-production-2288.up.railway.app/api/afip/RESTAURANT_ID/status

# Compilar TypeScript sin errores
cd chat-platform && npx tsc --noEmit
```
