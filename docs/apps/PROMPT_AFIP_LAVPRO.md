# 🧾 PROMPT PARA CLAUDE OPUS 4 - AGENTE COPILOT VS CODE
# Sistema de Facturación Electrónica AFIP - Multitenant
# App: Lav-Pro (Lavaderos de Autos)
# Repositorio: alasexpress25-netizen/Lav-Pro

---

## CONTEXTO DEL PROYECTO

**Lav-Pro** es una app de gestión para lavaderos de autos. Arquitectura cliente-servidor:

### Frontend: `/client/src/` (React + React Router + Tailwind CSS)

**Estructura de páginas admin:**
- `client/src/pages/admin/Dashboard.js` - Dashboard con stats y acciones rápidas. Usa `adminAPI.getDashboard()`.
- `client/src/pages/admin/Servicios.js` - CRUD de servicios de lavado
- `client/src/pages/admin/Pedidos.js` - Gestión de pedidos de lavado
- `client/src/pages/admin/Caja.js` - **CAJA**: Muestra movimientos del día (pedidos con hora, patente, servicios, método de pago, estado, monto). Tiene tabs "Hoy" e "Historial". Botón "💰 Cobrar" para marcar pagado. Botón "🔍 Comprobar" para transferencias. Muestra desglose: Total Cobrado, Transferencias, Efectivo, Pedidos. Usa `adminAPI.getCajaHoy()`, `adminAPI.getHistorialCaja()`, `adminAPI.getCierreDia(fecha)`, `adminAPI.marcarPagado(pedidoId, metodoPago)`.
- `client/src/pages/admin/Herramientas.js` - QR del lavadero, gestión de PIN, gestión de usuarios
- `client/src/pages/admin/Reportes.js` - Reportes del lavadero
- `client/src/pages/admin/Perfil.js` - Datos del lavadero (nombre, dirección, teléfono)
- `client/src/pages/admin/Integraciones.js` - Integraciones (WhatsApp, etc.)
- `client/src/pages/admin/index.js` - Exports: Dashboard, Servicios, Pedidos, Herramientas, Reportes, Perfil

**Componentes clave:**
- `client/src/components/Layout.js` - Layout admin con sidebar. Menú: Dashboard, Pedidos, Servicios, Caja, Vista Lavador, Herramientas, Integraciones, Reportes, Perfil
- `client/src/components/LayoutLavador.js` - Layout del rol lavador (solo ve pedidos)
- `client/src/App.js` - Router principal. Rutas admin: `/admin/dashboard`, `/admin/servicios`, `/admin/pedidos`, `/admin/caja`, `/admin/herramientas`, `/admin/integraciones`, `/admin/reportes`, `/admin/perfil`. Usa `ProtectedRoute` con `allowedRoles`.

**Servicios API (`client/src/services/api.js`):**
```javascript
adminAPI = {
  getQR, getQRPrint, getQRLavador, getQRLavadorPrint,
  updatePin, getUsuarios, createUsuario, updateUsuario, deleteUsuario,
  getDashboard, getReportes,
  getCajaHoy, getHistorialCaja, getCierreDia, marcarPagado
}
pedidoAPI = { getAll, getById, crear, pagarTransferencia, pagarEfectivo, confirmarPago, actualizarEstado, cancelar }
lavadorAPI = { getPedidos, actualizarEstadoPedido }
```

**Context:**
- `client/src/context/AuthContext.js` - Auth context con login, logout, user, isAuthenticated

**Estilo:** Tailwind CSS puro con clases `card`, `input-field`, etc. NO usa shadcn/ui. Colores: grays, blues, greens, yellows. Cards con `className="card"`.

### Backend: `/server/` (Express + Sequelize + PostgreSQL)

**Servidor principal (`server/index.js`):**
- Express app con CORS, helmet, morgan
- Socket.io para tiempo real
- Rutas montadas como: `app.use('/api/admin', adminRoutes)`, `app.use('/api/pedidos', pedidoRoutes)`, etc.
- Serve static de `/client/build`

**Modelos Sequelize (`server/database/models/`):**
- `Empresa.js` - Lavadero: nombre, direccion, telefono, email, empresaId, pin, mpAccessToken, mpPublicKey. `tableName: 'empresas'`
- `Usuario.js` - Usuarios: nombre, email, password, rol ('administrador'|'lavador'|'cliente'), empresaId
- `Vehiculo.js` - Vehículos: patente, marca, modelo, color, tipo
- `Pedido.js` - Pedidos: estado, total, metodoPago, pagado, pagoComprobado, fechaProgramada, empresaId, vehiculoId, usuarioId
- `PedidoDetalle.js` - Detalle: descripcionServicio, precioUnitario, cantidad, subtotal, pedidoId
- `Servicio.js` - Servicios: nombre, precio, descripcion, duracion, activo, empresaId
- `Notificacion.js` - Notificaciones
- `index.js` - Relaciones: Empresa→Pedidos, Pedido→Vehiculo, Pedido→PedidoDetalles, etc.

**Rutas backend:**
- `server/routes/admin.routes.js` - Rutas admin: dashboard, QR, PIN, usuarios, caja (getCajaHoy, getHistorialCaja, getCierreDia). Usa middlewares: `verifyToken`, `checkSuscripcion`, `isAdmin`.
- `server/routes/pedido.routes.js` - CRUD de pedidos, pagos
- `server/routes/pago.routes.js` - MercadoPago: crear preferencia, webhook, consultar pago
- `server/routes/lavador.routes.js` - Rutas del lavador: ver pedidos, actualizar estado
- `server/routes/auth.routes.js` - Login, registro
- `server/routes/servicio.routes.js` - CRUD servicios

**Middlewares (`server/middlewares/auth.middleware.js`):**
- `verifyToken` - Verifica JWT
- `checkSuscripcion` - Verifica suscripción activa
- `isAdmin` - Verifica rol administrador
- `isLavador` - Verifica rol lavador o admin

**Base de datos:** PostgreSQL con Sequelize ORM. Migración con `sequelize.sync({ alter: true })`.

---

## TAREA: Implementar Facturación Electrónica AFIP para Lavaderos (Multitenant)

### CONCEPTO DE ROLES EN LAV-PRO:

```
┌─────────────────────────────────────────────────────────────────┐
│                    LAV-PRO ROLES Y FACTURACIÓN                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  👔 ADMINISTRADOR (Layout.js → /admin/*)                        │
│  ├── Nueva página /admin/facturacion → Wizard configuración     │
│  │   ├── Paso 1: Datos Fiscales (CUIT, Razón Social, IVA)      │
│  │   ├── Paso 2: Subir Certificado Digital (.crt + .key)        │
│  │   ├── Paso 3: Punto de Venta Electrónico                    │
│  │   ├── Paso 4: Test Homologación                              │
│  │   └── Paso 5: Activar/Desactivar Producción                 │
│  ├── Historial completo de facturas emitidas                    │
│  ├── Botón "🧾 Facturar" en la Caja (Caja.js) por cada pago    │
│  └── Imprimir factura                                           │
│                                                                  │
│  💰 CAJA (Caja.js - usada por admin)                            │
│  ├── Botón "🧾 Facturar" junto al botón "💰 Cobrar"            │
│  ├── Modal rápido: tipo doc, nro doc → Facturar al cobrar       │
│  ├── Columna "Factura" en la tabla de movimientos               │
│  └── Imprimir factura desde cada fila                           │
│                                                                  │
│  🚗 LAVADOR (LayoutLavador.js → /lavador/*)                    │
│  └── NO ve facturación (solo gestiona pedidos de lavado)         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## PARTE 1: MODELOS SEQUELIZE (Backend)

### 1A. Crear `server/database/models/AfipConfig.js`:
```javascript
// Modelo Sequelize para configuración AFIP por empresa (lavadero)
const AfipConfig = sequelize.define('AfipConfig', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  empresaId: { type: DataTypes.STRING, allowNull: false, unique: true }, // FK a Empresa.empresaId
  cuit: { type: DataTypes.STRING, allowNull: false },
  razonSocial: { type: DataTypes.STRING, allowNull: false },
  condicionIva: { type: DataTypes.ENUM('responsable_inscripto','monotributo','exento'), defaultValue: 'monotributo' },
  domicilioFiscal: { type: DataTypes.STRING },
  inicioActividades: { type: DataTypes.DATEONLY },
  puntoVenta: { type: DataTypes.INTEGER, defaultValue: 1 },
  tipoComprobanteDefault: { type: DataTypes.INTEGER, defaultValue: 6 },
  certContent: { type: DataTypes.TEXT }, // base64
  keyContent: { type: DataTypes.TEXT }, // base64
  certFilename: { type: DataTypes.STRING },
  keyFilename: { type: DataTypes.STRING },
  certUploadedAt: { type: DataTypes.DATE },
  certExpiryDate: { type: DataTypes.DATEONLY },
  facturacionEnabled: { type: DataTypes.BOOLEAN, defaultValue: false },
  environment: { type: DataTypes.ENUM('homologacion','produccion'), defaultValue: 'homologacion' },
  setupStep: { type: DataTypes.INTEGER, defaultValue: 0 }, // 0-5
  lastInvoiceDate: { type: DataTypes.DATE },
  lastInvoiceNumber: { type: DataTypes.INTEGER },
  totalInvoicesIssued: { type: DataTypes.INTEGER, defaultValue: 0 }
}, { tableName: 'afip_configs', underscored: true });
```

### 1B. Crear `server/database/models/AfipInvoice.js`:
```javascript
// Modelo Sequelize para facturas emitidas
const AfipInvoice = sequelize.define('AfipInvoice', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  empresaId: { type: DataTypes.STRING, allowNull: false },
  pedidoId: { type: DataTypes.UUID }, // FK a Pedido.id
  cae: { type: DataTypes.STRING, allowNull: false },
  caeVto: { type: DataTypes.DATEONLY, allowNull: false },
  cbteTipo: { type: DataTypes.INTEGER, allowNull: false },
  cbteNro: { type: DataTypes.INTEGER, allowNull: false },
  puntoVenta: { type: DataTypes.INTEGER, allowNull: false },
  docTipo: { type: DataTypes.INTEGER, defaultValue: 99 },
  docNro: { type: DataTypes.STRING, defaultValue: '0' },
  clienteNombre: { type: DataTypes.STRING },
  impTotal: { type: DataTypes.DECIMAL(12,2), allowNull: false },
  impNeto: { type: DataTypes.DECIMAL(12,2), allowNull: false },
  impIva: { type: DataTypes.DECIMAL(12,2), defaultValue: 0 },
  impTributos: { type: DataTypes.DECIMAL(12,2), defaultValue: 0 },
  ivaDetalle: { type: DataTypes.JSONB },
  status: { type: DataTypes.ENUM('approved','rejected','error'), defaultValue: 'approved' },
  afipResponse: { type: DataTypes.JSONB },
  errorMessage: { type: DataTypes.TEXT },
  qrData: { type: DataTypes.TEXT }
}, { tableName: 'afip_invoices', underscored: true });
```

### 1C. Actualizar `server/database/models/index.js`:
- Importar AfipConfig y AfipInvoice
- Agregar relaciones:
  - `Empresa.hasOne(AfipConfig, { foreignKey: 'empresaId', sourceKey: 'empresaId', as: 'afipConfig' })`
  - `AfipConfig.belongsTo(Empresa, { foreignKey: 'empresaId', targetKey: 'empresaId', as: 'empresa' })`
  - `Empresa.hasMany(AfipInvoice, { foreignKey: 'empresaId', sourceKey: 'empresaId', as: 'facturas' })`
  - `AfipInvoice.belongsTo(Empresa, { foreignKey: 'empresaId', targetKey: 'empresaId', as: 'empresa' })`
  - `Pedido.hasOne(AfipInvoice, { foreignKey: 'pedidoId', as: 'factura' })`
  - `AfipInvoice.belongsTo(Pedido, { foreignKey: 'pedidoId', as: 'pedido' })`
- Exportar AfipConfig y AfipInvoice

### 1D. Agregar campo a Pedido:
En `server/database/models/Pedido.js` agregar:
- `facturaStatus: { type: DataTypes.ENUM('none','pending','success','error','skipped'), defaultValue: 'none' }`
- `invoiceId: { type: DataTypes.UUID }` // referencia a AfipInvoice

---

## PARTE 2: BACKEND - Servicio y Rutas AFIP

### 2A. Instalar dependencia:
Agregar `@afipsdk/afip.js` al `package.json` raíz (el backend está en la raíz)

### 2B. Crear `server/services/afipService.js`:
- Función `getAfipInstance(empresaId)` → lee AfipConfig de la DB, decodifica cert y key de base64, crea archivos temporales con `fs.writeFileSync` en `/tmp/`, instancia `Afip` con esos archivos
- Función `generarFactura(empresaId, data)` donde data = `{total, docTipo, docNro, clienteNombre, pedidoId}`:
  - Lee config AFIP de la empresa
  - Determina tipo comprobante según condición IVA
  - Calcula IVA (monotributo: sin IVA; resp.inscripto: neto=total/1.21, IVA=total-neto)
  - Obtiene último comprobante
  - Llama a `afip.ElectronicBilling.createNextVoucher()`
  - Guarda en AfipInvoice
  - Actualiza contadores en AfipConfig
  - Genera QR data fiscal
  - Retorna `{success, cae, caeVto, cbteNro, ptoVta, qrData, invoiceId, error}`
- Función `testHomologacion(empresaId)` → factura de prueba $1
- Función `getLastVoucher(empresaId, cbteTipo)`
- Función `getInvoiceHistory(empresaId, limit, offset)`
- Función `getInvoiceById(invoiceId)`

### 2C. Crear `server/routes/afip.routes.js`:
Usar mismos middlewares que admin.routes.js: `verifyToken`, `checkSuscripcion`, `isAdmin`
```
GET    /config                    → obtener config AFIP de la empresa del usuario
POST   /config                    → guardar/actualizar config
POST   /upload-cert               → subir certificado (body: {content: base64, filename})
POST   /upload-key                → subir clave privada (body: {content: base64, filename})
POST   /test                      → ejecutar test homologación
POST   /invoice                   → generar factura (body: {total, docTipo, docNro, clienteNombre, pedidoId?})
GET    /invoices                  → historial (?limit=20&offset=0&fecha?)
GET    /invoices/:id              → factura individual (para imprimir)
GET    /last-voucher              → último comprobante
GET    /status                    → {facturacionEnabled, setupStep, totalInvoices}
```
NOTA: usar `req.empresaId` que viene del middleware verifyToken (ya existe en el sistema)

### 2D. Registrar rutas en `server/index.js`:
- Importar: `const afipRoutes = require('./routes/afip.routes');`
- Montar: `app.use('/api/afip', afipRoutes);`

### 2E. Integrar facturación en flujo de cobro:
En `server/routes/admin.routes.js`, en el endpoint `POST /pedidos/:id/marcar-pagado`:
- Después de marcar como pagado, verificar si la empresa tiene `facturacionEnabled: true`
- Si sí → llamar a `afipService.generarFactura()` automáticamente con datos del pedido
- Actualizar `Pedido.facturaStatus` según resultado
- Si falla → loguear pero NO bloquear el cobro

---

## PARTE 3: PÁGINA ADMIN - Facturación AFIP

### 3A. Crear `client/src/pages/admin/Facturacion.js`:

Página completa con **Wizard de 5 pasos** (mismo concepto que Restogomax pero con estilo Lav-Pro):

**Estilo:** Usar SOLO clases Tailwind puro. Usar `className="card"` para containers. NO usar shadcn/ui. Seguir el patrón visual de Dashboard.js, Caja.js, Herramientas.js. Usar emojis para iconos (como en toda la app). Usar `toast` de `react-hot-toast`.

**Paso 1 - Datos Fiscales:**
- Inputs con `className="input-field"`: CUIT, Razón Social, Condición IVA (select), Domicilio Fiscal
- Sección expandible "❓ ¿Cómo obtener mi CUIT?" con instrucciones AFIP
- Botón "Guardar y Continuar" con estilo `bg-blue-600 hover:bg-blue-700 text-white`
- Guardar via `api.post('/afip/config', data)`

**Paso 2 - Certificado Digital:**
- Input file para .crt y .key
- Estado visual: ✅ subido / ❌ faltante
- Sección expandible: "❓ ¿Cómo obtener el certificado?" con instrucciones completas:
  1. Generar clave privada: `openssl genrsa -out private.key 2048`
  2. Generar CSR: `openssl req -new -key private.key -subj "/C=AR/O=TU_RAZON_SOCIAL/CN=TU_RAZON_SOCIAL/serialNumber=CUIT XXXXXXXXXXX" -out request.csr`
  3. Entrar a AFIP → Administrador de Relaciones de Clave Fiscal
  4. Buscar "Administración de Certificados Digitales"
  5. Crear nuevo certificado, subir CSR, descargar .crt
  6. Asociar certificado al WSFE

**Paso 3 - Punto de Venta:**
- Input numérico y tipo de comprobante
- Guía expandible sobre cómo habilitar punto de venta electrónico

**Paso 4 - Test Homologación:**
- Botón grande "🧪 Ejecutar Test"
- Resultado con CAE de prueba o error

**Paso 5 - Activar Producción:**
- Toggle ON/OFF
- Warning amarillo sobre facturas reales
- Resumen de configuración

**Sección inferior: Historial de Facturas** (tabla paginada con botón imprimir)

### 3B. Exportar en `client/src/pages/admin/index.js`:
Agregar: `export { default as Facturacion } from './Facturacion';`

---

## PARTE 4: INTEGRAR EN CAJA (Caja.js)

### Modificar `client/src/pages/admin/Caja.js`:

1. **Agregar columna "Factura" a la tabla de movimientos del día:**
   - Después de la columna "Acción" (donde está el botón "💰 Cobrar")
   - Mostrar: "✅ Facturado" si tiene factura, "🧾 Facturar" (botón) si está pagado pero sin factura

2. **Botón "🧾 Facturar" en cada fila pagada sin factura:**
   - Al hacer clic → abrir modal con:
     - Tipo de documento: select (Consumidor Final=99, DNI=96, CUIT=80)
     - Si CUIT/DNI: input para número
     - Nombre del cliente (opcional)
     - Total (pre-completado del pedido, no editable)
     - Botón "Generar Factura" (verde, grande)
   - Al confirmar → POST `/api/afip/invoice` con {total, docTipo, docNro, clienteNombre, pedidoId}
   - Si éxito → mostrar CAE + botón "🖨️ Imprimir"
   - Si error → toast.error con mensaje

3. **Botón "🖨️" en facturas ya emitidas:**
   - Abre ventana de impresión con formato de factura oficial

4. **Verificar si facturación está habilitada al cargar:**
   - GET `/api/afip/status` al montar el componente
   - Si no habilitada → no mostrar columna ni botones de factura

5. **Al cobrar (botón "💰 Cobrar" existente):**
   - Después de `adminAPI.marcarPagado()`, si facturación está habilitada, preguntar "¿Generar factura?" con modal

---

## PARTE 5: COMPONENTE DE IMPRESIÓN

### Crear `client/src/components/InvoicePrintView.js`:
- Props: `invoice`, `empresa`, `afipConfig`
- Renderiza formato oficial de factura argentina:
  - Logo/nombre del lavadero
  - Razón Social, CUIT, Condición IVA, Domicilio
  - Tipo comprobante (FACTURA A/B/C)
  - Punto de Venta - Número (formato: 0001-00000123)
  - Fecha de emisión
  - Datos del receptor
  - Items (servicios de lavado, cantidad, precio, subtotal)
  - Subtotal neto, IVA (si corresponde), Total
  - CAE y vencimiento
  - QR Fiscal
- CSS @media print para que solo se imprima la factura
- Botón "Imprimir" → `window.print()`

---

## PARTE 6: ROUTING Y NAVEGACIÓN

### 6A. Agregar ruta en `client/src/App.js`:
- Importar: `import Facturacion from './pages/admin/Facturacion';`
- Agregar ruta dentro del bloque de rutas admin (después de `<Route path="reportes"...>`):
  ```jsx
  <Route path="facturacion" element={<Facturacion />} />
  ```

### 6B. Agregar link en `client/src/components/Layout.js`:
- En el array `navItems` del sidebar, agregar DESPUÉS de "Caja" y ANTES de "Vista Lavador":
  ```javascript
  { path: '/admin/facturacion', name: 'Facturación', icon: '🧾' },
  ```

### 6C. Agregar acceso rápido en `client/src/pages/admin/Dashboard.js`:
- En la grid de "Acciones Rápidas", agregar un nuevo card:
  ```jsx
  <a href="/admin/facturacion" className="p-4 bg-indigo-50 rounded-lg text-center hover:bg-indigo-100 transition-colors">
    <span className="text-3xl mb-2 block">🧾</span>
    <span className="text-sm font-medium text-gray-700">Facturación</span>
  </a>
  ```

---

## PARTE 7: API CLIENT

### Agregar al `client/src/services/api.js`:

```javascript
// AFIP - Facturación
export const afipAPI = {
  getConfig: () => api.get('/afip/config'),
  saveConfig: (data) => api.post('/afip/config', data),
  uploadCert: (data) => api.post('/afip/upload-cert', data),
  uploadKey: (data) => api.post('/afip/upload-key', data),
  test: () => api.post('/afip/test'),
  generateInvoice: (data) => api.post('/afip/invoice', data),
  getInvoices: (params = {}) => api.get('/afip/invoices', { params }),
  getInvoice: (id) => api.get(`/afip/invoices/${id}`),
  getLastVoucher: () => api.get('/afip/last-voucher'),
  getStatus: () => api.get('/afip/status'),
};
```

---

## REGLAS CRÍTICAS:

1. **NO modificar lógica existente** de pedidos, pagos, MercadoPago, lavador. Solo AGREGAR facturación como capa adicional.
2. **La facturación NUNCA debe bloquear un cobro.** Si AFIP falla, el pago se procesa igual.
3. **Multitenant:** cada lavadero (empresa) tiene su propia config AFIP. Un lavadero puede tener facturación ON y otro OFF. Usar `req.empresaId` del middleware existente.
4. **El lavador NO ve facturación.** Solo el admin (que también opera la caja).
5. **Estilo Lav-Pro:** Tailwind CSS puro, NO shadcn/ui. Cards con `className="card"`. Inputs con `className="input-field"`. Emojis para iconos. Toast con `react-hot-toast`. Colores: grays, blues, greens, yellows, indigos.
6. **Backend en JavaScript** (CommonJS, `require`/`module.exports`). NO TypeScript.
7. **Frontend en JavaScript** (`.js`, NO `.jsx` ni `.tsx`).
8. **Sequelize ORM** para modelos. Usar `DataTypes`, `sequelize.define()`. Migraciones con `sequelize.sync({ alter: true })`.
9. **Middlewares existentes:** `verifyToken`, `checkSuscripcion`, `isAdmin` de `server/middlewares/auth.middleware.js`.
10. **Instalar `@afipsdk/afip.js`** en el package.json raíz.
11. **NO crear carpetas nuevas.** Poner páginas admin en `client/src/pages/admin/`, modelos en `server/database/models/`, rutas en `server/routes/`, servicios en `server/services/`.

---

## RESUMEN DE ARCHIVOS A CREAR/MODIFICAR:

### CREAR (nuevos):
1. `server/database/models/AfipConfig.js`
2. `server/database/models/AfipInvoice.js`
3. `server/services/afipService.js`
4. `server/routes/afip.routes.js`
5. `client/src/pages/admin/Facturacion.js`
6. `client/src/components/InvoicePrintView.js`

### MODIFICAR (existentes):
7. `package.json` → agregar `@afipsdk/afip.js`
8. `server/database/models/index.js` → importar y relacionar modelos AFIP
9. `server/database/models/Pedido.js` → agregar campos facturaStatus, invoiceId
10. `server/index.js` → montar ruta `/api/afip`
11. `server/routes/admin.routes.js` → integrar facturación auto en marcar-pagado
12. `client/src/pages/admin/index.js` �� exportar Facturacion
13. `client/src/pages/admin/Caja.js` → agregar columna factura + botón facturar + modal
14. `client/src/App.js` → agregar ruta /admin/facturacion
15. `client/src/components/Layout.js` → agregar link en sidebar
16. `client/src/pages/admin/Dashboard.js` → agregar acceso rápido
17. `client/src/services/api.js` → agregar afipAPI