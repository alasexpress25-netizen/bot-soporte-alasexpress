# RestoGo / AlasExpress App
## Documento de Descripción para Diseñador Web

---

## 1. Resumen General

**RestoGo** es un **Sistema Profesional de Gestión Gastronómica** tipo SaaS multi-tenant diseñado para restaurantes. Es una Progressive Web App (PWA) que funciona en móviles, tablets y desktop.

### Stack Tecnológico
- **Frontend:** React 18 + Vite
- **UI Framework:** Tailwind CSS + Radix UI (shadcn/ui components)
- **Animaciones:** Framer Motion
- **Iconos:** Lucide React
- **Backend:** Supabase (Auth, Database, Realtime, Storage)
- **PWA:** Service Worker para funcionamiento offline

### Colores Base
- **Fondo principal:** `#0f172a` (slate-900)
- **Acentos UI:** Azul (#3b82f6), Verde (#22c55e), Rojo (#dc2626)
- **Textos:** slate-900 (oscuro), slate-400/500 (secundario)
- **Cards/Paneles:** Blanco (#ffffff)

---

## 2. Arquitectura de Roles/Usuarios

La app tiene **7 roles diferentes**, cada uno con su propio panel y funcionalidades:

| Rol | Descripción | Acceso |
|-----|-------------|--------|
| **Owner/Admin** | Dueño del restaurante, acceso total | Login + PIN |
| **Mozo/Waiter** | Personal de servicio en mesas | Login + Selección de nombre |
| **Cocina/Kitchen** | Personal de cocina | Acceso directo o QR |
| **Cajero/Cashier** | Gestión de cobros y caja | Login + PIN |
| **Delivery** | Gestión de pedidos delivery | Acceso directo |
| **Conductor/Driver** | Repartidores | Acceso directo o QR |
| **Cliente/Client** | Clientes en mesa (escanean QR) | QR con número de mesa |

---

## 3. Pantallas y Funcionalidades por Rol

### 3.1 Panel de Login
**Archivo:** `Login.jsx`

**Pantallas:**
1. **Login de Email/Password** - Autenticación principal
2. **Registro de Restaurante** - Crear nueva cuenta
3. **Recuperar Contraseña** - Reset vía email
4. **Selector de Rol** - Elegir rol después de autenticar

**Características UI:**
- Selector de idioma flotante (ES/EN/PT) arriba derecha
- Tarjetas animadas para selección de rol
- Iconos representativos por cada rol
- Input de PIN numérico para roles que lo requieren

---

### 3.2 Panel de Administrador (Owner)
**Archivo:** `AdminPanel.jsx`

El panel más completo con pestañas/tabs para acceder a todas las funciones:

| Pestaña | Icono | Funcionalidad |
|---------|-------|---------------|
| **Dashboard** | LayoutDashboard | Métricas, ventas del día, gráficos |
| **Menú** | UtensilsCrossed | CRUD de items del menú con fotos |
| **Caja** | DollarSign | Registro de movimientos de caja |
| **Arqueo** | Archive | Historial de arqueos/cierres |
| **Personal** | Users | Gestión de mozos y staff |
| **Mesas** | Armchair | Configuración de mesas y reservas |
| **Descuentos** | Percent | Gestión de promociones |
| **QR** | QrCode | Generación de códigos QR |
| **AFIP** | FileText | Configuración de facturación |
| **Delivery** | Truck | Configuración de pedidos delivery |
| **Suscripción** | ShieldCheck | Plan y pagos |
| **Venta Rápida** | ShoppingCart | POS simplificado |

**Características UI:**
- Header con logo + nombre del restaurante
- Menú hamburguesa en móvil
- Sistema de notificaciones en tiempo real (campana)
- Selector de zona horaria
- Selector de idioma
- Modal de ayuda

---

### 3.3 Panel de Mozo/Waiter
**Archivo:** `WaiterPanel.jsx`

**Vistas:**
1. **Órdenes** - Lista de pedidos activos de sus mesas asignadas
2. **Mesas** - Vista de estado de mesas asignadas
3. **Venta Rápida** - POS simplificado para ventas en mesa

**Características:**
- Filtro por mesas asignadas
- Estados de pedido con colores (pendiente, preparando, listo, entregado)
- Notificaciones de cocina en tiempo real
- Botón de confirmar entrega
- Animaciones de entrada/salida de pedidos

---

### 3.4 Panel de Cocina
**Archivo:** `KitchenPanel.jsx`

**Vistas:**
1. **Por Hacer** - Pedidos pendientes de preparar
2. **Listos** - Pedidos ya preparados

**Características:**
- Tarjetas de pedido con timer de tiempo transcurrido
- Indicadores visuales de prioridad (fuego = urgente)
- Estados: Coffee (bebidas), Flame (cocina caliente)
- Botón de marcar como listo
- Audio de voz con síntesis de speech (TTS) para anunciar pedidos
- Botón de habilitar/deshabilitar voz
- Diferenciación visual de pedidos delivery vs salón

---

### 3.5 Panel de Cajero
**Archivo:** `CashierPanel.jsx`

**Pestañas:**
1. **Venta Rápida** - POS para cobrar
2. **Caja** - Movimientos del día
3. **Arqueo** - Cierre de caja
4. **Facturación** - Emisión de comprobantes AFIP

**Características:**
- Sistema de notificaciones de pago
- Cambio de PIN personal
- Historial de ventas

---

### 3.6 Panel de Delivery
**Archivo:** `DeliveryPanel.jsx` + `AdminDelivery.jsx`

**Funcionalidades:**
- Lista de pedidos delivery con estados:
  - `pending` - Pendiente
  - `confirmed` - Confirmado
  - `preparing` - En preparación
  - `ready_for_packing` - Listo para empaquetar
  - `out_for_delivery` - En camino
  - `delivered` - Entregado
  - `cancelled` - Cancelado
- Información de cliente (nombre, teléfono, dirección)
- Botón de abrir dirección en Google Maps
- Filtros por estado
- Link a tienda online para compartir

---

### 3.7 Panel de Conductor/Driver
**Archivo:** `DriverPanel.jsx`

**Características:**
- Solo ve pedidos `ready_for_packing` y `out_for_delivery`
- Info del cliente con teléfono clickeable
- Indicador de método de pago (efectivo/tarjeta)
- Acciones: Marcar como recogido, Marcar como entregado
- Botón de navegación GPS a dirección

---

### 3.8 Vista de Cliente (Mesa)
**Archivo:** `ClientView.jsx`

**Pestañas:**
1. **Menú** - Catálogo de productos con fotos
2. **Carrito** - Items seleccionados
3. **Mis Pedidos** - Historial de pedidos de la sesión

**Características:**
- Input de nombre del comensal
- Selector de idioma independiente
- Tarjetas de menú con:
  - Foto del producto
  - Nombre y descripción
  - Precio
  - Botones +/- para cantidad
- Carrito flotante con badge de cantidad
- Animaciones al agregar items
- Notificaciones push de pedido listo
- Modal de solicitar cuenta/pago
- Indicador de método de pago preferido

---

## 4. Componentes UI Reutilizables

### 4.1 Sistema de Diseño (shadcn/ui + Radix)

| Componente | Uso |
|------------|-----|
| `Button` | Botones con variantes: default, ghost, destructive, outline |
| `Card` | Contenedores con sombra |
| `Dialog/Modal` | Diálogos modales |
| `Tabs` | Navegación por pestañas |
| `Input` | Campos de texto |
| `Label` | Etiquetas de formulario |
| `Switch` | Toggles on/off |
| `Toast/Toaster` | Notificaciones temporales |
| `Alert` | Mensajes de alerta |

### 4.2 Patrones de Diseño Comunes

**Headers:**
- Logo circular pequeño (48-56px)
- Nombre del restaurante truncado en móvil
- Acciones en la derecha (logout, menú, etc.)

**Cards de Pedido:**
- Número de mesa grande
- Lista de items con cantidades
- Estado con color y animación
- Timestamp
- Botones de acción

**Formularios:**
- Labels arriba del input
- Validación inline
- Botones de submit centrados o a la derecha

---

## 5. Responsive Design

La app sigue **Mobile First**:

| Breakpoint | Comportamiento |
|------------|----------------|
| < 640px (sm) | Una columna, menú hamburguesa, tabs scrollables |
| 640-1024px (md) | Dos columnas en grids, sidebar colapsable |
| > 1024px (lg/xl) | Layout completo, sidebars visibles |

**Clases Tailwind comunes:**
```css
/* Container */
.max-w-7xl .mx-auto .px-2 .sm:px-4 .py-6

/* Grid Responsive */
.grid .grid-cols-1 .sm:grid-cols-2 .lg:grid-cols-3 .gap-4

/* Flex Responsive */
.flex .flex-col .sm:flex-row .gap-4

/* Texto Responsive */
.text-xl .sm:text-3xl .font-bold

/* Ocultar en móvil */
.hidden .sm:flex
.sm:hidden
```

---

## 6. Estados y Animaciones

### Estados de Pedidos
| Estado | Color | Badge |
|--------|-------|-------|
| pending | Amarillo/Orange | ⏳ |
| preparing | Azul | 🔥 |
| ready | Verde | ✅ |
| delivered | Gris | ✓✓ |
| cancelled | Rojo | ❌ |

### Animaciones (Framer Motion)
- **Entrada de cards:** fadeIn + slideUp
- **Salida de cards:** fadeOut + slideDown
- **Hover en botones:** scale(1.02)
- **Pulse en notificaciones:** animate-pulse
- **Spin en loading:** animate-spin

---

## 7. Flujos de Usuario Principales

### 7.1 Cliente Escanea QR
```
QR -> URL con ?r=RESTAURANT_ID&table=MESA
-> Ingresa nombre
-> Ve menú
-> Agrega items al carrito
-> Confirma pedido
-> Ve estado en tiempo real
-> Solicita cuenta
-> Elige método de pago
```

### 7.2 Mozo Toma Pedido
```
Login -> Elige rol Mozo
-> Ve mesas asignadas
-> Selecciona mesa
-> Crea pedido
-> Cocina recibe notificación
-> Mozo ve cuando está listo
-> Marca como entregado
```

### 7.3 Delivery Order
```
Cliente pide por WhatsApp/Tienda online
-> Bot crea pedido en sistema
-> Admin ve pedido nuevo
-> Confirma pedido
-> Cocina prepara
-> Driver recoge
-> Driver entrega
-> Pedido completado
```

---

## 8. Consideraciones de UX

### Accesibilidad
- Contraste alto en textos
- Iconos con textos de apoyo
- Áreas de toque mínimo de 44px
- Labels en inputs

### Performance
- Lazy loading de paneles pesados
- Imágenes de menú redimensionadas (max 800x600, WebP)
- Service Worker para cache
- Skeleton loaders durante carga

### Internacionalización
- 3 idiomas: Español, English, Português
- Selector visible en todas las pantallas
- Traducciones en `lib/translations.js`

---

## 9. Assets y Recursos

### Iconos
- **Librería:** Lucide React
- **Tamaños comunes:** w-4, w-5, w-6, w-8
- **Colores:** Inherit del texto o específicos (text-blue-600)

### Imágenes
- **Logo:** `/icons/icon-192x192.png`
- **Menú items:** Almacenadas en Supabase Storage
- **Formato recomendado:** WebP, max 800x600px

### Tipografía
- **Font Family:** System fonts (sans-serif)
- **Headings:** font-bold
- **Body:** font-normal

---

## 10. Notas para el Diseñador

1. **Multi-tenant:** Cada restaurante tiene su propio espacio aislado. El diseño debe soportar personalización por restaurante (nombre, logo).

2. **Real-time:** Muchas pantallas actualizan en tiempo real. Considerar indicadores visuales de actualización.

3. **QR Codes:** Se generan QR para mesas, cocina, delivery. El diseño de impresión de QR es importante.

4. **Notificaciones:** Sistema de toasts en esquina inferior derecha. Las notificaciones push son para clientes.

5. **Dark Mode:** El fondo slate-900 ya es oscuro. Las cards son blancas para contraste.

6. **Estados vacíos:** Considerar diseños para cuando no hay pedidos, no hay items, etc.

7. **Errores:** Modal/toast de error en rojo destructivo.

8. **Loading:** Skeletons, spinners centrados, mensajes de carga.

---

## Contacto

Este documento fue generado automáticamente basándose en el código fuente de la aplicación RestoGo.

Para consultas técnicas adicionales, revisar los archivos fuente en `/src/components/`.
