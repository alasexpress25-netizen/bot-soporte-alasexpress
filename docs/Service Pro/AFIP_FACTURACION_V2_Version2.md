# 🧾 PROMPT PARA CLAUDE OPUS 4 - AGENTE COPILOT VS CODE
# Sistema de Facturación Electrónica AFIP - Multitenant
# Con integración en ROL CAJERO + ROL ADMIN + Impresión
# Repositorio: alasexpress25-netizen/Restogomax

---

## CONTEXTO DEL PROYECTO

Este repositorio contiene **DOS aplicaciones React** que comparten la misma base de datos Supabase (`https://ovntbxcbegvthijutdmw.supabase.co`):

### App 1: Raíz `/src/` (Restogomax - versión completa)
- `src/components/AdminPanel.jsx` - Panel admin con tabs: dashboard, quick-sale, cobros, tables, caja, inventory, stock-entry, suppliers, delivery, staff, menu, descuentos, qr, subscription
- `src/components/AdminDashboard.jsx` - Dashboard con configuración del restaurante (name, email, phone, transfer_alias, pin_code). Guarda con `supabase.from('restaurants').update(...)`.
- `src/components/AdminCashRegister.jsx` - Componente de cobros: muestra órdenes activas, calcula subtotales, aplica descuentos, procesa pagos. Usa `supabase.from('orders')` y `supabase.from('payments')`.
- `src/components/AdminQuickSale.jsx` - Venta rápida: selecciona items de menú/inventario, crea orden y cobra.
- `src/components/AdminCashbox.jsx` - Historial de caja.
- `src/components/AdminDelivery.jsx` - Gestión de pedidos delivery. Tiene botón "Confirmar y Cobrar".
- `src/components/CashierPanel.jsx` - **PANEL DEL CAJERO** con tabs: quick_sale (AdminQuickSale), cash_register (AdminCashRegister), cashbox (AdminCashbox), stock_entry (AdminStockEntry). Tiene sistema de PIN, notificaciones, header con icono cyan. Tabs usan colores `data-[state=active]:bg-cyan-100 data-[state=active]:text-cyan-700`.
- `src/lib/customSupabaseClient.js` - Cliente Supabase
- `src/lib/translations.js` - Traducciones (es, en, pt)
- `src/contexts/SettingsContext.jsx` - Context con t(), lang, setLang, formatTime, formatDate, setScope

### App 2: `/RestoGo/src/` (versión original)
- `RestoGo/src/components/AdminPanel.jsx` - Panel admin con tabs: dashboard, cobros, tables, caja, staff, menu, descuentos, qr, subscription
- `RestoGo/src/components/AdminDashboard.jsx` - Dashboard
- `RestoGo/src/components/RestaurantConfigCard.jsx` - Card de configuración
- `RestoGo/src/components/CashierPanel.jsx` - **PANEL DEL CAJERO** con tabs: cobros (AdminCashRegister), caja (CashboxHistory). Tiene sistema de PIN con Lock, usa colores `data-[state=active]:bg-emerald-600 data-[state=active]:text-white`. Tiene `TabTrigger` como componente separado al final.
- `RestoGo/src/lib/customSupabaseClient.js` - Mismo Supabase
- `RestoGo/src/contexts/SettingsContext.jsx` - Mismo patrón

### Backend: `/chat-platform/` (Bot de delivery - Node.js/TypeScript)
- `chat-platform/src/server/index.ts` - Servidor Express principal con rutas montadas directamente
- `chat-platform/src/server/config/supabase.ts` - Config Supabase backend con getSupabase()
- `chat-platform/src/server/repositories/deliveryRepository.ts` - Repositorio delivery con interfaces TypeScript
- `chat-platform/src/server/services/deliveryMenuService.ts` - Servicio del menú delivery. La función `createOrderWithPayment()` es donde se confirma un pedido: crea delivery_order, crea kitchen order, registra payment.
- `chat-platform/database/` - Scripts SQL de migración

### Base de datos Supabase existente:
Tablas: `restaurants`, `delivery_orders`, `delivery_customers`, `orders`, `payments`, `menu_items`, `notifications`, `tables`, `waiters`, `inventory`
- `restaurants`: id UUID, name, email, phone, transfer_alias, pin_code, settings JSONB, timezone, active, logo_url, primary_color, welcome_message
- `orders`: id UUID, restaurant_id, table_number, items JSONB, total_amount, status, kitchen_status, group_name, source, delivery_id, payment_method
- `payments`: id UUID, restaurant_id, table_number, group_name, items JSONB, total_amount, payment_method, discount_amount

---

## TAREA COMPLETA: Sistema de Facturación Electrónica AFIP Multitenant

### CONCEPTO DE ROLES:

```
┌─────────────────────────────────────────────────────────────────┐
│                    ROLES Y FACTURACIÓN                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  👔 ADMINISTRADOR (AdminPanel)                                   │
│  ├── Tab "Facturación AFIP" → Wizard de configuración completo  │
│  │   ├── Paso 1: Datos Fiscales (CUIT, Razón Social, IVA)      │
│  │   ├── Paso 2: Subir Certificado Digital (.crt + .key)        │
│  │   ├── Paso 3: Punto de Venta Electrónico                    │
│  │   ├── Paso 4: Test Homologación                              │
│  │   └── Paso 5: Activar/Desactivar Producción                 │
│  ├── Historial de facturas emitidas                             │
│  ├── Botón "Facturar" en cada cobro/pago                        │
│  └── Imprimir factura                                           │
│                                                                  │
│  💰 CAJERO (CashierPanel)                                       │
│  ├── NO ve configuración AFIP (eso es del admin)                │
│  ├── Tab "Facturación" → Lista de cobros del día para facturar  │
│  ├── Botón "🧾 Facturar" en cada pago realizado                 │
│  ├���─ Modal rápido: tipo doc, nro doc → Facturar                 │
│  ├── Imprimir factura (botón impresora)                         │
│  └── Ve historial de facturas del día                           │
│                                                                  │
│  🛵 DELIVERY (automático)                                       │
│  └── Al confirmar pedido → factura automática si está habilitado│
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## PARTE 1: MIGRACIÓN SQL

Crear archivo `chat-platform/database/migration_afip.sql`:

### Tabla `afip_config`:
```sql
- id UUID PK DEFAULT gen_random_uuid()
- restaurant_id UUID NOT NULL UNIQUE FK → restaurants(id) ON DELETE CASCADE
- cuit TEXT NOT NULL
- razon_social TEXT NOT NULL
- condicion_iva TEXT CHECK ('responsable_inscripto', 'monotributo', 'exento') DEFAULT 'monotributo'
- domicilio_fiscal TEXT
- inicio_actividades DATE
- punto_venta INTEGER DEFAULT 1
- tipo_comprobante_default INTEGER DEFAULT 6
- cert_content TEXT (base64)
- key_content TEXT (base64)
- cert_filename TEXT
- key_filename TEXT
- cert_uploaded_at TIMESTAMPTZ
- cert_expiry_date DATE
- facturacion_enabled BOOLEAN DEFAULT false
- environment TEXT CHECK ('homologacion', 'produccion') DEFAULT 'homologacion'
- setup_step INTEGER DEFAULT 0 (0=sin iniciar, 1=fiscal, 2=cert, 3=pto_vta, 4=test_ok, 5=producción)
- last_invoice_date TIMESTAMPTZ
- last_invoice_number INTEGER
- total_invoices_issued INTEGER DEFAULT 0
- created_at TIMESTAMPTZ DEFAULT NOW()
- updated_at TIMESTAMPTZ DEFAULT NOW()
```

### Tabla `afip_invoices`:
```sql
- id UUID PK DEFAULT gen_random_uuid()
- restaurant_id UUID NOT NULL FK → restaurants(id)
- delivery_order_id UUID FK → delivery_orders(id) NULLABLE
- order_id UUID NULLABLE
- payment_id UUID NULLABLE (referencia a payments)
- cae TEXT NOT NULL
- cae_vto DATE NOT NULL
- cbte_tipo INTEGER NOT NULL
- cbte_nro INTEGER NOT NULL
- punto_venta INTEGER NOT NULL
- doc_tipo INTEGER DEFAULT 99 (99=ConsumidorFinal, 80=CUIT, 96=DNI)
- doc_nro TEXT DEFAULT '0'
- cliente_nombre TEXT
- imp_total DECIMAL(12,2) NOT NULL
- imp_neto DECIMAL(12,2) NOT NULL
- imp_iva DECIMAL(12,2) DEFAULT 0
- imp_tributos DECIMAL(12,2) DEFAULT 0
- iva_detalle JSONB
- status TEXT CHECK ('approved', 'rejected', 'error') DEFAULT 'approved'
- afip_response JSONB
- error_message TEXT
- qr_data TEXT
- created_at TIMESTAMPTZ DEFAULT NOW()
```

### ALTER tables existentes:
- `delivery_customers`: + doc_tipo INTEGER DEFAULT 99, + doc_nro TEXT DEFAULT '0', + condicion_iva TEXT DEFAULT 'consumidor_final', + razon_social TEXT
- `delivery_orders`: + invoice_id UUID, + factura_status TEXT CHECK ('none','pending','success','error','skipped') DEFAULT 'none'
- `payments`: + invoice_id UUID NULLABLE (referencia a afip_invoices para vincular pago con factura)

### Índices y RLS y trigger updated_at para afip_config.

---

## PARTE 2: BACKEND (chat-platform - TypeScript)

### 2A. Crear `chat-platform/src/server/services/afipService.ts`:
- Instalar `@afipsdk/afip.js` en `chat-platform/package.json`
- Clase `AfipService` con:
  - `getAfipInstance(restaurantId)` → lee `afip_config` de Supabase, decodifica cert y key de base64, crea archivos temporales, instancia Afip
  - `generarFactura(restaurantId, data: {total, items, docTipo, docNro, clienteNombre, orderId?, deliveryOrderId?, paymentId?})`:
    - Lee config AFIP del restaurante
    - Determina tipo comprobante según condición IVA (monotributo→C, resp.inscripto→A/B, exento→C)
    - Calcula IVA (monotributo: impIVA=0, impNeto=total; resp.inscripto: impNeto=total/1.21, impIVA=total-impNeto)
    - Obtiene último comprobante de AFIP
    - Llama a createNextVoucher
    - Guarda en `afip_invoices`
    - Actualiza contadores en `afip_config`
    - Genera QR data fiscal
    - Retorna {success, cae, caeVto, cbteNro, ptoVta, qrData, error}
  - `testHomologacion(restaurantId)` → factura de prueba $1 en homo
  - `getLastVoucher(restaurantId, cbteTipo)`
  - `getInvoiceHistory(restaurantId, limit, offset)`
  - `getInvoiceById(invoiceId)` → para imprimir

### 2B. Crear `chat-platform/src/server/routes/afipRoutes.ts`:
```
GET    /api/afip/:restaurantId/config        → obtener config AFIP
POST   /api/afip/:restaurantId/config        → guardar/actualizar config
POST   /api/afip/:restaurantId/upload-cert   → subir certificado (body: {content: base64, filename})
POST   /api/afip/:restaurantId/upload-key    → subir clave privada (body: {content: base64, filename})
POST   /api/afip/:restaurantId/test          → test homologación
POST   /api/afip/:restaurantId/invoice       → generar factura (body: {total, docTipo, docNro, clienteNombre, orderId?, deliveryOrderId?, paymentId?})
GET    /api/afip/:restaurantId/invoices      → historial (?limit=20&offset=0)
GET    /api/afip/:restaurantId/invoices/:id  → factura individual (para imprimir)
GET    /api/afip/:restaurantId/last-voucher  → último comprobante
GET    /api/afip/:restaurantId/status        → {facturacionEnabled, setupStep, totalInvoices, lastInvoice}
```

### 2C. Registrar rutas en `chat-platform/src/server/index.ts`:
- Importar afipRoutes
- Montar con `app.use(afipRoutes)` o incluir las rutas inline según el patrón existente del archivo

### 2D. Integrar con delivery (deliveryMenuService.ts):
En `createOrderWithPayment()`, después de `registerDeliveryPayment()`:
- Consultar `afip_config` para ver si `facturacion_enabled === true`
- Si sí → llamar `afipService.generarFactura()` con los datos del pedido
- Si éxito → actualizar `delivery_orders.factura_status = 'success'` y guardar invoice_id
- Si falla → `factura_status = 'error'`, loguear pero NO bloquear el pedido
- Si facturación no está habilitada → `factura_status = 'skipped'`

---

## PARTE 3: COMPONENTE ADMIN - AdminAfipSetup.jsx

### 3A. Crear `src/components/AdminAfipSetup.jsx` (App raíz):

Componente con **Wizard de 5 pasos** (stepper horizontal visual):

**Paso 1 - Datos Fiscales:**
- Inputs: CUIT (validar 11 dígitos), Razón Social, Condición IVA (select: Monotributista, Responsable Inscripto, Exento), Domicilio Fiscal
- Guía expandible con `<Info>` icon: "¿Cómo obtener mi CUIT?" con instrucciones AFIP paso a paso
- Botón "Guardar y Continuar"
- Guardar en Supabase `afip_config` con upsert

**Paso 2 - Certificado Digital:**
- Input file para .crt (lee contenido, convierte a base64, envía al backend)
- Input file para .key (ídem)
- Estado visual: ✅ subido / ❌ faltante para cada archivo
- Guía expandible: "¿Cómo obtener el certificado?" con TODAS estas instrucciones:
  1. Generar clave privada: `openssl genrsa -out private.key 2048`
  2. Generar CSR: `openssl req -new -key private.key -subj "/C=AR/O=TU_RAZON_SOCIAL/CN=TU_RAZON_SOCIAL/serialNumber=CUIT XXXXXXXXXXX" -out request.csr`
  3. Entrar a AFIP → Administrador de Relaciones de Clave Fiscal
  4. Buscar servicio "Administración de Certificados Digitales"
  5. Crear nuevo certificado, subir el CSR, descargar el .crt
  6. Volver a Administrador de Relaciones → Buscar "WebServices - Producción" o "WebServices - Testing"
  7. Asociar el certificado al servicio WSFE (Factura Electrónica)
- Botón "Continuar" (solo habilitado si ambos archivos subidos)

**Paso 3 - Punto de Venta:**
- Input numérico: Número de punto de venta
- Select: Tipo de comprobante default (opciones según condición IVA)
- Guía expandible: "¿Cómo habilitar un punto de venta electrónico?" con instrucciones:
  1. Entrar a AFIP con clave fiscal nivel 3+
  2. Ir a "Administración de Puntos de Venta y Domicilios"
  3. Dar de alta un punto de venta tipo "Web Services" 
  4. Anotar el número asignado
  5. IMPORTANTE: El tipo debe ser "Web Services", NO "RCEL" ni "CAEA"
- Botón "Guardar y Continuar"

**Paso 4 - Test de Homologación:**
- Explicación: "Vamos a generar una factura de prueba de $1 en el entorno de testing de AFIP"
- Botón grande "🧪 Ejecutar Test de Homologación"
- Resultado: Si exitoso → muestra CAE, número de comprobante, fecha. Si falla → muestra error detallado con sugerencias.
- Botón "Continuar" (solo si test pasó)

**Paso 5 - Activar Producción:**
- Toggle ON/OFF para facturación
- Warning box naranja: "⚠️ Al activar producción, las facturas serán REALES y tendrán validez fiscal ante AFIP. Asegurate de que todos los datos estén correctos."
- Resumen de configuración: CUIT, Razón Social, Condición IVA, Punto de Venta, Certificado OK/NO
- Estadísticas: Total facturas emitidas, última factura, monto total facturado

**Sección inferior (siempre visible cuando setup >= 4):**
- **Historial de Facturas**: tabla paginada con columnas: Fecha, CAE, Tipo, Número, Cliente, Total, Estado, Acciones (imprimir)
- **Botón "Imprimir"** en cada fila → abre modal/ventana con la factura formateada para impresión

### 3B. Crear `RestoGo/src/components/AdminAfipSetup.jsx`:
- EXACTAMENTE el mismo componente, mismos imports

---

## PARTE 4: COMPONENTE CAJERO - CashierInvoice.jsx

### 4A. Crear `src/components/CashierInvoice.jsx` (App raíz):

Componente para el **ROL CAJERO** (no ve configuración, solo factura):

**Vista principal:**
- Header: "🧾 Facturación" con badge de "ACTIVA" o "NO CONFIGURADA"
- Si facturación NO está habilitada → mostrar mensaje amigable: "La facturación electrónica no está habilitada. Pedile al administrador que la configure desde su panel."
- Si facturación SÍ está habilitada:

**Sección 1: "Cobros sin facturar" (del día)**
- Lista de `payments` del día actual que NO tienen `invoice_id`
- Cada item muestra: hora, mesa/grupo, monto, método de pago, items resumidos
- Botón "🧾 Facturar" en cada fila
- Al hacer clic en "Facturar":
  - Abre modal rápido con:
    - Tipo de documento: select (Consumidor Final=99, DNI=96, CUIT=80)
    - Si es CUIT/DNI: input para número de documento
    - Nombre del cliente (opcional)
    - Total (pre-completado, no editable)
    - Botón "Generar Factura" (color verde, grande)
  - Al confirmar → llama al endpoint POST /api/afip/:restaurantId/invoice
  - Si éxito → muestra CAE, ofrece "🖨️ Imprimir"
  - Si error → muestra mensaje

**Sección 2: "Facturas del día"**
- Lista de `afip_invoices` del día
- Columnas: Hora, CAE, Tipo+Número, Cliente, Total, 🖨️ Imprimir

**Botón Imprimir:**
- Abre ventana de impresión con formato de factura:
  - Encabezado: Razón Social, CUIT, Condición IVA, Domicilio, Punto de Venta
  - Tipo y número de comprobante
  - Fecha
  - Datos del cliente (si hay)
  - Detalle de items
  - Totales: Neto, IVA, Total
  - CAE y vencimiento
  - QR Code (usar librería qrcode o similar, con los datos fiscales de AFIP)
  - Leyenda legal
- Usar `window.print()` con CSS @media print

### 4B. Crear `RestoGo/src/components/CashierInvoice.jsx`:
- EXACTAMENTE el mismo componente

---

## PARTE 5: COMPONENTE COMPARTIDO - InvoicePrintView.jsx

### Crear `src/components/InvoicePrintView.jsx` y `RestoGo/src/components/InvoicePrintView.jsx`:

Componente reutilizable para la vista de impresión de factura:
- Props: `invoice` (datos de afip_invoices), `restaurant` (datos del restaurante), `afipConfig` (datos de afip_config)
- Renderiza formato oficial de factura argentina:
  - Logo del restaurante (si tiene logo_url)
  - Razón Social del emisor
  - CUIT del emisor
  - Condición IVA del emisor
  - Domicilio fiscal
  - Tipo de comprobante (FACTURA A / FACTURA B / FACTURA C)
  - Punto de Venta - Número de Comprobante (formateado: 0001-00000123)
  - Fecha de emisión
  - Datos del receptor (doc tipo, doc nro, nombre)
  - Items (nombre, cantidad, precio unitario, subtotal)
  - Subtotal neto
  - IVA (si corresponde)
  - Total
  - CAE: XXXXXXXXXXXXXXXX
  - Fecha de vencimiento CAE
  - QR Code (usar librería qrcode o similar, con los datos fiscales de AFIP)
- CSS con @media print para que al imprimir solo se vea la factura
- Botón "Imprimir" que llama a window.print()
- Botón "Cerrar"

Este componente se usa TANTO desde AdminAfipSetup como desde CashierInvoice.

---

## PARTE 6: INTEGRAR EN CashierPanel

### 6A. En `src/components/CashierPanel.jsx` (App raíz):
1. Agregar import: `import CashierInvoice from './CashierInvoice';`
2. Agregar `FileText` al import de lucide-react
3. Agregar nueva tab DESPUÉS de "stock_entry":
   ```jsx
   <TabsTrigger 
     value="invoicing" 
     className="data-[state=active]:bg-cyan-100 data-[state=active]:text-cyan-700 flex items-center gap-2"
   >
     <FileText className="w-4 h-4" />
     <span>{t('tab_invoicing')}</span>
   </TabsTrigger>
   ```
4. Agregar TabsContent:
   ```jsx
   <TabsContent value="invoicing">
     <CashierInvoice restaurant={restaurant} />
   </TabsContent>
   ```
5. Actualizar grid de TabsList: cambiar `grid-cols-2 md:grid-cols-4` a `grid-cols-2 md:grid-cols-5`

### 6B. En `RestoGo/src/components/CashierPanel.jsx` (App RestoGo):
1. Agregar import: `import CashierInvoice from './CashierInvoice';`
2. Agregar `FileText` al import de lucide-react (ya tiene otros iconos)
3. Agregar TabTrigger (usa el componente TabTrigger del final del archivo):
   ```jsx
   <TabTrigger value="invoicing" icon={FileText} label={t('tab_invoicing')} />
   ```
4. Agregar TabsContent:
   ```jsx
   <TabsContent value="invoicing"><CashierInvoice restaurant={restaurant} /></TabsContent>
   ```

---

## PARTE 7: INTEGRAR EN AdminPanel

### 7A. En `src/components/AdminPanel.jsx` (App raíz):
1. Import: `import AdminAfipSetup from './AdminAfipSetup';`
2. Agregar `FileText` al import de lucide-react
3. TabTrigger ANTES de "subscription": `<TabTrigger value="afip" icon={FileText} label={t('tab_afip')} />`
4. TabsContent: `<TabsContent value="afip"><AdminAfipSetup restaurant={restaurant} /></TabsContent>`

### 7B. En `RestoGo/src/components/AdminPanel.jsx` (App RestoGo):
1. Import: `import AdminAfipSetup from './AdminAfipSetup';`
2. Agregar `FileText` al import de lucide-react
3. TabTrigger ANTES de "subscription": `<TabTrigger value="afip" icon={FileText} label="Facturación AFIP" />`
4. TabsContent: `<TabsContent value="afip"><AdminAfipSetup restaurant={restaurant} /></TabsContent>`

---

## PARTE 8: BOTÓN FACTURAR EN AdminCashRegister

### En `src/components/AdminCashRegister.jsx` y `RestoGo/src/components/AdminCashRegister.jsx`:

Después de que un pago se procesa exitosamente (donde muestra el toast de éxito), agregar:
- Verificar si el restaurante tiene facturación habilitada (consultar `afip_config` con `facturacion_enabled = true`)
- Si sí → mostrar botón "🧾 Facturar" junto al botón de cobrar o en el resultado exitoso
- Al hacer clic → abrir modal con los mismos campos que el cajero (tipo doc, nro doc, nombre) + botón "Generar Factura"
- Al generar → POST al endpoint + ofrecer imprimir

---

## PARTE 9: TRADUCCIONES

### En `src/lib/translations.js` (y `RestoGo/src/lib/translations.js` si es archivo separado):

Agregar a los 3 idiomas:

```javascript
// === ESPAÑOL ===
tab_afip: "Facturación",
tab_invoicing: "Facturación",
afip_title: "Facturación Electrónica AFIP",
afip_desc: "Configurá la facturación automática para tu restaurante",
afip_step_fiscal: "Datos Fiscales",
afip_step_cert: "Certificado",
afip_step_pto_vta: "Punto de Venta",
afip_step_test: "Test",
afip_step_production: "Producción",
afip_cuit: "CUIT",
afip_razon_social: "Razón Social",
afip_condicion_iva: "Condición ante IVA",
afip_monotributo: "Monotributista",
afip_responsable_inscripto: "Responsable Inscripto",
afip_exento: "Exento",
afip_domicilio: "Domicilio Fiscal",
afip_pto_vta: "Punto de Venta",
afip_cert_upload: "Subir Certificado (.crt)",
afip_key_upload: "Subir Clave Privada (.key)",
afip_test_homo: "Ejecutar Test de Homologación",
afip_test_success: "Test exitoso",
afip_test_failed: "Test fallido",
afip_enable: "Activar Facturación",
afip_disable: "Pausar Facturación",
afip_active: "ACTIVA",
afip_inactive: "INACTIVA",
afip_invoices: "Facturas Emitidas",
afip_no_invoices: "No hay facturas emitidas",
afip_total_invoices: "Total facturas",
afip_last_invoice: "Última factura",
afip_environment_homo: "Homologación (Testing)",
afip_environment_prod: "Producción (Real)",
afip_warning_production: "Las facturas serán REALES y tendrán validez fiscal ante AFIP",
afip_not_configured: "Facturación no configurada",
afip_ask_admin: "Pedile al administrador que configure la facturación desde su panel",
afip_generate_invoice: "Generar Factura",
afip_print_invoice: "Imprimir Factura",
afip_doc_type: "Tipo de Documento",
afip_doc_number: "Número de Documento",
afip_consumer_final: "Consumidor Final",
afip_pending_invoices: "Cobros sin facturar",
afip_today_invoices: "Facturas del día",
afip_invoice_success: "Factura generada correctamente",
afip_invoice_error: "Error al generar factura",
afip_cae_label: "CAE",
afip_cae_vto: "Vto. CAE",
afip_cbte_tipo: "Tipo Comprobante",
afip_cbte_nro: "Nro. Comprobante",

// === ENGLISH === (traducir todos los anteriores)
// === PORTUGUESE === (traducir todos los anteriores)
```

---

## REGLAS CRÍTICAS:

1. **NO modificar lógica existente** de pedidos, pagos, delivery, cocina. Solo AGREGAR facturación como capa adicional.
2. **La facturación NUNCA debe bloquear un pedido o cobro.** Si AFIP falla, el pago se procesa igual. La factura queda en 'error' para reintentar.
3. **Multitenant:** cada restaurante tiene su propia config AFIP independiente. Un restaurant puede tener facturación ON y otro OFF.
4. **El cajero NO ve configuración AFIP.** Solo ve el tab "Facturación" para facturar cobros y ver historial del día.
5. **El admin VE TODO:** configuración + facturar + historial completo + imprimir.
6. **Seguir los patrones visuales existentes EXACTAMENTE:**
   - AdminPanel: bg-white, rounded-2xl, shadow-sm, border-slate-200, iconos lucide
   - CashierPanel raíz: colores cyan (data-[state=active]:bg-cyan-100)
   - CashierPanel RestoGo: colores emerald (data-[state=active]:bg-emerald-600), TabTrigger como componente
7. **Backend en TypeScript** (chat-platform/src/), **Frontend en JSX** (ambas apps usan .jsx)
8. **Instalar `@afipsdk/afip.js`** en chat-platform/package.json
9. **Componente InvoicePrintView** debe ser compartido y reutilizable, con CSS @media print correcto.
10. **NO crear archivos .tsx en las apps frontend.** Solo .jsx.
11. **Verificar que el import de supabase sea `from '@/lib/customSupabaseClient'`** en TODOS los componentes frontend.
12. **Verificar que useSettings sea `from '@/contexts/SettingsContext'`** en todos los componentes.

---

## RESUMEN DE ARCHIVOS A CREAR/MODIFICAR:

### CREAR (nuevos):
1. `chat-platform/database/migration_afip.sql`
2. `chat-platform/src/server/services/afipService.ts`
3. `chat-platform/src/server/routes/afipRoutes.ts`
4. `src/components/AdminAfipSetup.jsx`
5. `src/components/CashierInvoice.jsx`
6. `src/components/InvoicePrintView.jsx`
7. `RestoGo/src/components/AdminAfipSetup.jsx`
8. `RestoGo/src/components/CashierInvoice.jsx`
9. `RestoGo/src/components/InvoicePrintView.jsx`

### MODIFICAR (existentes):
10. `chat-platform/package.json` → agregar `@afipsdk/afip.js`
11. `chat-platform/src/server/index.ts` → montar rutas AFIP
12. `chat-platform/src/server/services/deliveryMenuService.ts` → integrar facturación en createOrderWithPayment()
13. `src/components/AdminPanel.jsx` → agregar tab AFIP
14. `src/components/CashierPanel.jsx` → agregar tab Facturación
15. `src/components/AdminCashRegister.jsx` → agregar botón Facturar post-cobro
16. `src/lib/translations.js` → agregar traducciones AFIP (es, en, pt)
17. `RestoGo/src/components/AdminPanel.jsx` → agregar tab AFIP
18. `RestoGo/src/components/CashierPanel.jsx` → agregar tab Facturación
19. `RestoGo/src/components/AdminCashRegister.jsx` → agregar botón Facturar post-cobro
20. `RestoGo/src/lib/translations.js` → agregar traducciones (si es archivo separado)

### Turnos Pagos por Profesional (ServicePro Max)

- Los turnos pagos adelantados se registran en la tabla `cash_movements` con los campos:
  - `client_id`, `professional_id`, `cantidad`, `description` ("paquete de turnos pagos")
- Al completar un turno, se descuenta 1 de la cantidad del cash_movement más antiguo con cantidad > 0, client_id y professional_id, y descripción compatible.
- En la UI, en la ficha del cliente, se muestra un recuadro con el desglose de turnos pagos por profesional, agrupando y sumando por profesional.
- El título del recuadro es traducible (key: `clients.prepaidByProfessional`).
- El campo global "Turnos Pagos" del cliente queda solo como referencia histórica.

**Implementado y validado en ServicePro Max.**