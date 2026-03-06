# Restogomax — Brief para Diseñador Web

> Documento técnico-visual de la aplicación para referencia del diseñador.
> Última actualización: Febrero 2026

---

## 1. ¿Qué es Restogomax?

**Restogomax** es un **sistema integral de gestión gastronómica** (SaaS) orientado a restaurantes, bares y locales de comida. Es una **Progressive Web App (PWA)** que funciona en cualquier navegador y se puede instalar en celulares/tablets como si fuera una app nativa.

La app maneja **todo el flujo operativo** de un restaurante: desde que el cliente hace un pedido (ya sea desde la mesa, por delivery o desde una tienda online), pasando por la cocina, hasta el cobro y la facturación electrónica.

**Nombre comercial actual:** "Resto Go Max" (aparece como "AlasExpress App" en el título del HTML, pendiente de unificar).

---

## 2. Arquitectura de Roles

La app tiene **7 roles** diferenciados, cada uno con su propia interfaz y permisos. El usuario elige su rol al ingresar:

| Rol | Icono | Color principal | Acceso | Descripción |
|-----|-------|----------------|--------|-------------|
| **Administrador** | `User` | Azul (`blue-600`) | Email + contraseña | Controla todo: menú, personal, mesas, caja, facturación, configuración |
| **Mozo** | `ChefHat` | Violeta (`purple-600`) | Selección de nombre | Toma pedidos desde las mesas asignadas |
| **Cocina** | `Flame` | Naranja (`orange-600`) | QR directo (sin PIN) | Ve pedidos entrantes y marca como listos |
| **Cajero** | `Wallet` | Cyan (`cyan-600`) | PIN de 4 dígitos | Cobra, factura y controla la caja |
| **Delivery** | `Truck` | Naranja (`orange-600`) | QR directo | Gestiona pedidos de delivery entrantes |
| **Conductor** | `Bike` | Esmeralda (`emerald-600`) | QR directo | Repartidor: ve pedidos listos, navega con Maps, marca entregado |
| **Cliente** | `Utensils` | Verde (`green-600`) | QR de mesa | Escanea QR en la mesa, ve el menú, pide y paga |

---

## 3. Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| **Frontend** | React 18 + Vite |
| **Estilos** | Tailwind CSS + shadcn/ui (componentes Radix UI) |
| **Iconos** | Lucide React (exclusivamente) |
| **Animaciones** | Framer Motion |
| **Base de datos** | Supabase (PostgreSQL + Realtime + Storage + Auth) |
| **Backend** | Node.js + Express + TypeScript (chat-platform) |
| **Bot de delivery** | Socket.IO (chat en tiempo real con IA vía Groq/Llama) |
| **Facturación** | AFIP WebServices (certificado digital) |
| **Deploy** | Railway |
| **PWA** | Service Worker + manifest.json |

---

## 4. Paleta de Colores y Diseño Visual

### 4.1 Identidad global

| Elemento | Valor |
|----------|-------|
| **Color tema PWA** | `#7c3aed` (violeta) |
| **Fondo general** | Gradiente: `indigo-900 → purple-900 → slate-900` (oscuro profundo) |
| **Fondo de contenido** | `bg-slate-50` o `bg-white` según la pantalla |
| **Tipografía principal** | DM Sans (Google Fonts) |
| **Tipografía decorativa** | Pacifico (importada, poco usada) |
| **Logo** | Imagen redonda 96×96px, con borde `border-4 border-slate-100` y sombra |
| **Branding texto** | "Resto Go Max" en `text-purple-600 uppercase tracking-widest font-bold text-[10px]` |

### 4.2 Colores por rol

Cada rol tiene un color distintivo que se usa consistentemente en headers, badges y acentos:

```
Administrador  → Azul       (#2563EB / blue-600)
Mozo           → Violeta    (#9333EA / purple-600)
Cocina         → Naranja    (#EA580C / orange-600)  — Interfaz completamente oscura
Cajero         → Cyan       (#0891B2 / cyan-600)
Delivery       → Azul       (#2563EB / blue-600)
Conductor      → Esmeralda  (#059669 / emerald-600)
Cliente        → Verde      (#16A34A / green-600)
```

### 4.3 Patrones de diseño recurrentes

| Componente | Clases Tailwind |
|------------|----------------|
| **Cards principales** | `bg-white rounded-2xl shadow-sm` o `shadow-xl` |
| **Cards con acento lateral** | `border-l-4 border-l-{color}-500` |
| **Botones primarios** | `bg-slate-900 text-white hover:bg-slate-800 h-12 rounded-lg` |
| **Botones de éxito** | `bg-green-600 hover:bg-green-700 text-white` |
| **Botones de peligro/logout** | `text-red-600 hover:bg-red-50` |
| **Labels de formulario** | `text-xs font-bold text-slate-500 uppercase` |
| **Inputs con foco** | `border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none` |
| **Badges** | `text-xs px-2 py-0.5 rounded-full font-bold` |
| **Modales** | shadcn `Dialog` con overlay oscuro |
| **Notificaciones** | shadcn `Toast` |
| **Dropdowns** | `absolute bg-white shadow-xl rounded-lg border p-1 z-50` |

---

## 5. Pantallas Principales (por rol)

### 5.1 Login / Registro

- **Card centrada** `max-w-md`, fondo blanco, `rounded-2xl shadow-2xl`
- Logo redondo arriba, título "Resto Go Max" con **gradiente azul→violeta** (`bg-gradient-to-r from-blue-500 to-purple-500 text-transparent bg-clip-text`)
- Formulario: email + contraseña
- Toggle Login / Registro
- Link "Olvidé mi contraseña"
- **Selector de idioma** (ES/EN/PT): 3 botones pequeños arriba a la derecha
- Botón principal: `bg-slate-900 text-white h-12 text-lg`

### 5.2 Selección de Rol

- Fondo oscuro (gradiente púrpura del body)
- Título blanco con nombre del restaurante
- **Grilla de 7 cards** (`grid-cols-2` mobile, `grid-cols-7` desktop)
- Cada card: fondo blanco, `rounded-2xl shadow-xl`, icono en círculo coloreado de 64×64px
- Animación hover: `scale(1.05)` con Framer Motion

### 5.3 Panel Administrador (15 pestañas)

**Header blanco** con logo, nombre del restaurante, menú hamburguesa en mobile.

**Pestañas con scroll horizontal** en mobile, tabs inline en desktop:

| # | Pestaña | Icono | Qué muestra |
|---|---------|-------|-------------|
| 1 | **Dashboard** | `LayoutDashboard` | Métricas (estado servicio, mesas activas, delivery), configuración del restaurante |
| 2 | **Venta Rápida** | `ShoppingCart` | POS: selección de items con cards visuales por subcategoría, carrito, checkout |
| 3 | **Cobros** | `DollarSign` | Órdenes activas pendientes de cobro, cálculo de totales, descuentos, procesamiento de pago |
| 4 | **Mesas** | `Armchair` | Grid visual de mesas (Libre 🟢 / Ocupada 🔴 / Reservada 🟡), crear mesas, hacer reservas |
| 5 | **Caja** | `Archive` | Historial de cobros del día, detalle expandible por item, totales |
| 6 | **Inventario** | `Package` | Control de stock (CRUD de productos de inventario) |
| 7 | **Carga Stock** | `ArrowDownToLine` | Formulario de ingreso de mercadería al inventario |
| 8 | **Proveedores** | `Truck` | Gestión de proveedores |
| 9 | **Delivery** | `Truck` | Pedidos de delivery entrantes, estados, confirmación y cobro |
| 10 | **Personal** | `Users` | Gestión de mozos (nombre, PIN, mesas asignadas) |
| 11 | **Menú** | `UtensilsCrossed` | CRUD completo de ítems del menú con imagen, precio, categoría, subcategoría, descripción, visibilidad (delivery/mostrador), tiempo de preparación |
| 12 | **Descuentos** | `Percent` | Configuración de descuentos |
| 13 | **QR** | `QrCode` | Generador de QR codes para cada rol (Cocina, Cajero, Delivery, Conductor) con botones copiar/abrir/descargar |
| 14 | **Facturación AFIP** | `FileText` | Wizard de 5 pasos para configurar facturación electrónica (datos fiscales, certificado digital, punto de venta, test, activación) |
| 15 | **Suscripción** | `ShieldCheck` | Plan y estado de suscripción |

**Tab activa:** `bg-slate-900 text-white rounded-lg`
**Tab inactiva:** `text-slate-600`
**Badge de notificación:** Punto rojo `bg-red-500 text-white text-[10px] rounded-full` en la pestaña de Cobros

### 5.4 Dashboard del Admin

- **3 cards de estadísticas** en grilla (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`):
  1. **Estado del servicio** — Card oscura `bg-slate-900 text-white`, contador grande `text-5xl`
  2. **Mesas activas** — Card blanca, barra de progreso azul, icono `Armchair`
  3. **Estado delivery** — Card blanca, 3 filas (Pendiente amarillo, Preparando naranja, En camino violeta)

- **Configuración del restaurante** — Sección expandible con grid de 2 columnas:
  - Izquierda: nombre, email, teléfono, dirección
  - Derecha: alias de transferencia, PIN maestro, API keys (con toggle ver/ocultar)
  - Cada campo con icono prefijo, modo lectura vs modo edición

### 5.5 Panel Cocina (tema oscuro completo)

- **Fondo completamente oscuro**: `bg-slate-900`
- Header sticky con llama naranja pulsante (`animate-pulse`)
- Tabs estilo pill: "Pendientes" (naranja) / "Listos" (verde)
- **Grilla de cards de pedidos** (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`):
  - Borde lateral según estado: naranja (pendiente), verde (listo)
  - Número de orden grande `text-2xl font-bold text-white`
  - Badges: Delivery (azul), Takeaway (ámbar), TARDE (rojo pulsante)
  - Items: cantidad en naranja, nombre en blanco
  - Botones grandes: "Preparar" (naranja), "Listo" (verde)
  - **Timer de cuenta regresiva** con barra de progreso (se pone rojo si queda poco tiempo)
- Sonido de notificación al recibir nuevo pedido
- Botón de activar/desactivar lectura en voz alta

### 5.6 Panel Cajero

- **Fondo claro:** `bg-slate-50`
- Header blanco con acento cyan (icono `Wallet` en círculo `bg-cyan-100`)
- **5 pestañas** (grilla, no scroll): Venta Rápida, Cobros, Caja, Carga Stock, Facturación
  - Tab activa: `bg-cyan-100 text-cyan-700`
- Sistema de PIN para ingreso (4 dígitos)
- Funcionalidad "Olvidé PIN" con recuperación vía admin
- Diálogo de cambio de PIN

### 5.7 Vista Cliente (QR de mesa)

- **Layout mobile-first**: `max-w-md mx-auto shadow-2xl` (simula pantalla de celular)
- Header con logo del restaurante + número de mesa
- **3 secciones** con navegación bottom-bar fija:
  1. **Menú**: Items agrupados por subcategoría, botón circular agregar `bg-slate-900 text-white`
  2. **Carrito**: Controles de cantidad (+/-), total, botón enviar pedido verde
  3. **Pedidos**: Historial con badges de estado (cocinando=amarillo, listo=verde, entregado=azul)
- **Bottom Nav** fija: 3 iconos (Menú, Carrito con badge rojo, Pedidos)
- **Modal de pago**: 3 opciones visuales (Efectivo=verde, Tarjeta/MP=azul, Transferencia=violeta)
- Diálogo para ingresar nombre del comensal
- Push notifications para estado del pedido

### 5.8 Panel Mozo

- Header blanco con logo y nombre del mozo
- **5 pestañas** en grilla: Pedidos/Listos, Pedido Manual, Estado Mesas, Venta Rápida, Carga Stock
  - Tab activa: `bg-white text-slate-900 shadow-sm`
  - Badge verde pulsante cuando hay pedidos listos
- **Cards de pedidos** en grilla, con borde según estado:
  - Listo: borde verde + fondo `bg-green-50`
  - Cocinando: borde amarillo
  - Botón "Entregar" verde grande
- **Grilla de mesas**: Botones cuadrados `aspect-square`, hover azul
- Panel de notificaciones lateral azul

### 5.9 Panel Delivery

- Card blanca simple con icono azul `Truck`
- Contenido: lista de pedidos delivery con estados (pendiente, preparando, en camino, entregado)
- Botones de acción para cambiar estados

### 5.10 Panel Conductor

- Header con acento esmeralda, icono `Bike`
- **2 estadísticas** en grilla: Listos para retirar (ámbar), En camino (azul)
- **Cards de pedidos** con:
  - ID monoespaciado + badges de estado y pago
  - Info del cliente (nombre, teléfono clickeable, dirección)
  - Items y total
  - Notas en fondo ámbar
  - **3 botones de acción**: Google Maps (azul), Llamar (verde), Entregado (esmeralda)

---

## 6. Gestión de Menú

El administrador puede gestionar los ítems del menú con:

- **Nombre** del item
- **Precio** (numérico)
- **Categoría** y **subcategoría** (agrupación visual)
- **Imagen** (subida a Supabase Storage, formato WebP recomendado 800×600px)
  - Zona de drag & drop con preview
  - Overlay oscuro al hover con botones de cambiar/eliminar
- **Descripción** (texto libre)
- **Asignación** (Cocina o Mozos)
- **Visibilidad**: toggles para Delivery 🚗 y Mostrador 🏪
- **Tiempo de preparación** (minutos, opcional — alimenta el timer de cocina)

La lista de items se muestra agrupada por subcategoría, cada item con thumbnail, precio y badges de visibilidad.

---

## 7. Gestión de Mesas

- **Crear mesas** en bulk (Ej: crear 20 mesas de una vez)
- **Grilla visual** con estados por color:
  - 🟢 **Libre** — Verde
  - 🔴 **Ocupada** — Rojo (se marca automáticamente cuando se crea un pedido)
  - 🟡 **Reservada** — Amarillo (con nombre de cliente, fecha y hora)
- **Reservas** con cliente, fecha y hora
- Sincronización realtime entre dispositivos

---

## 8. Sistema de Delivery

### Bot de atención (chat)
- Chat embebido vía Socket.IO
- IA conversacional (Groq/Llama 3.1)
- Flujo: identificación cliente → menú por categorías → carrito → dirección → método de pago (efectivo/transferencia) → confirmación
- Multi-idioma (ES/EN/PT)

### Tienda E-commerce (en desarrollo)
- URL: `/tienda/{slug-del-restaurante}`
- Catálogo público con fotos
- Modos: delivery y takeaway (retiro en local)
- Fotos de productos desde Supabase Storage

---

## 9. Facturación AFIP

Wizard de 5 pasos para el Admin:

1. **Datos Fiscales** — CUIT, razón social, condición IVA (Monotributo/RI/Exento), domicilio
2. **Certificado Digital** — Generación de CSR, subida a AFIP, carga del .crt
3. **Punto de Venta** — Configuración del PdV electrónico
4. **Test** — Homologación con AFIP testing
5. **Activación** — Pasar a producción

El cajero puede facturar desde su panel, seleccionando tipo de documento y número del cliente.

---

## 10. Funcionalidades Transversales

| Feature | Detalle |
|---------|---------|
| **Multi-tenant** | Cada restaurante tiene su propia data aislada (Row Level Security en Supabase) |
| **Multi-idioma** | Español, Inglés, Portugués. Selector siempre visible |
| **Realtime** | Pedidos, mesas y estados se sincronizan instantáneamente entre todos los dispositivos vía Supabase Channels |
| **PWA** | Instalable, funciona offline parcialmente, push notifications |
| **QR Codes** | Generación automática para acceso a Cocina, Cajero, Delivery, Conductor y mesas de clientes |
| **Notificaciones Push** | Al cliente cuando su pedido cambia de estado. Al mozo/admin cuando hay pedidos nuevos |
| **Responsive** | Todas las vistas son mobile-first, con adaptación a desktop |
| **Animaciones** | Framer Motion para transiciones, hover effects y entradas de elementos |
| **Dark mode** | Soportado via clase CSS (actualmente solo Cocina usa tema oscuro) |

---

## 11. Flujo del Usuario Final (Cliente en mesa)

```
┌─────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Escanea QR │────▶│  Ve el Menú  │────▶│  Arma Pedido │────▶│  Envía a     │
│  de la mesa │     │  por categoría│     │  (carrito)   │     │  Cocina      │
└─────────────┘     └──────────────┘     └──────────────┘     └──────┬───────┘
                                                                      │
┌─────────────┐     ┌──────────────┐     ┌──────────────┐            │
│  Recibe     │◀────│  Mozo entrega│◀────│ Cocina marca │◀───────────┘
│  notificación│     │  el plato    │     │  "Listo"     │
└─────────────┘     └──────────────┘     └──────────────┘
        │
        ▼
┌─────────────┐     ┌──────────────┐
│ Pide la     │────▶│ Cajero cobra │
│ cuenta      │     │ y factura    │
└─────────────┘     └──────────────┘
```

---

## 12. Flujo de Delivery

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ Cliente abre │────▶│ Bot/Tienda   │────▶│ Arma carrito │────▶│ Confirma     │
│ chat/tienda  │     │ muestra menú │     │ + dirección  │     │ + pago       │
└──────────────┘     └──────────────┘     └──────────────┘     └──────┬───────┘
                                                                       │
┌──────────────┐     ┌──────────────┐     ┌──────────────┐            │
│ Conductor    │◀────│ Cocina lo    │◀────│ Llega a panel│◀───────────┘
│ lo retira    │     │ prepara      │     │ de delivery  │
└──────┬───────┘     └──────────────┘     └──────────────┘
       │
       ▼
┌──────────────┐     ┌──────────────┐
│ Navega con   │────▶│ Marca        │
│ Google Maps  │     │ "Entregado"  │
└──────────────┘     └──────────────┘
```

---

## 13. Componentes UI Reutilizables

Basados en **shadcn/ui** (Radix UI primitives + Tailwind):

| Componente | Uso |
|------------|-----|
| `Dialog` | Modales (editar item, cambiar PIN, confirmar pago, etc.) |
| `AlertDialog` | Confirmaciones destructivas (eliminar item, cancelar pedido) |
| `Tabs` | Navegación principal en Admin, Cajero, Mozo |
| `Toast` | Notificaciones flotantes de éxito/error |
| `DropdownMenu` | Menús contextuales, selector de idioma |
| `Checkbox` | Toggles de visibilidad (delivery/mostrador) |
| `Slider` | Ajustes numéricos |
| `Label` | Labels consistentes de formulario |
| `Avatar` | Imágenes de perfil/logo |
| `Button` | Variantes: default, outline, ghost, destructive |

---

## 14. Requerimientos de Diseño Pendientes

Estas son áreas que podrían beneficiarse de un rediseño profesional:

1. **Landing page / Página de marketing** — No existe actualmente, la app va directo al login
2. **Tienda e-commerce pública** — En desarrollo, necesita diseño completo del catálogo de productos
3. **Unificación de branding** — Hay inconsistencia entre "Resto Go Max", "AlasExpress", "Restogomax"
4. **Onboarding del usuario** — No hay guía de primer uso dentro de la app
5. **Diseño de facturas / tickets impresos** — Layout de impresión de facturas AFIP
6. **Modo oscuro global** — Solo cocina lo usa, podría expandirse
7. **Animaciones y micro-interacciones** — Hay Framer Motion pero se puede pulir
8. **Optimización de la experiencia móvil del cliente** — Es la vista más crítica (QR de mesa)

---

## 15. URLs de Acceso

| Interfaz | URL |
|----------|-----|
| **App principal** | `https://restogomax.netlify.app/` (o dominio propio) |
| **Chat delivery** | `https://botrg.alastecno.com/chat.html?r={restaurantId}` |
| **Tienda** | `https://botrg.alastecno.com/tienda/{slug}` |
| **Cocina (QR)** | `{origin}/?role=kitchen&r={restaurantId}` |
| **Cajero (QR)** | `{origin}/?role=cashier&r={restaurantId}` |
| **Delivery (QR)** | `{origin}/?role=delivery&r={restaurantId}` |
| **Conductor (QR)** | `{origin}/?role=driver&r={restaurantId}` |
| **Cliente mesa** | `{origin}/?table={número}&r={restaurantId}` |

---

*Documento generado para referencia del equipo de diseño. Cualquier duda sobre componentes específicos, consultar el código fuente en `/src/components/`.*
