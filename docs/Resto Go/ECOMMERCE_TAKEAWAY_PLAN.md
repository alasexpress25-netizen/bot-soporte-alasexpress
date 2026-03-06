# 🛒 Plan de Implementación: E-Commerce + Takeaway

## Documento de Referencia para Restogomax
**Fecha:** Febrero 2026  
**Objetivo:** Agregar tienda pública online con delivery propio y takeaway (retiro en local)

---

## 📊 Estado Actual del Sistema

### Lo que YA tenemos
| Feature | Componente | Ubicación |
|---------|-----------|-----------|
| Bot IA Delivery | Socket.IO + chat.html | `chat-platform/public/chat.html` + `deliveryMenuService.ts` |
| QR Mesa (pedir desde mesa) | ClientView.jsx | `src/components/ClientView.jsx` |
| Menú Admin (CRUD) | MenuAdmin.jsx | `src/components/MenuAdmin.jsx` |
| Stock/Inventario | AdminStockEntry.jsx | `src/components/AdminStockEntry.jsx` |
| Facturación AFIP | afipService.ts | `chat-platform/src/server/services/afipService.ts` |
| Multi-tenant | Supabase RLS | `restaurants` table + `restaurant_id` FK |
| Cocina Digital | KitchenPanel.jsx | `src/components/KitchenPanel.jsx` |
| Sistema de Pagos | CashierPanel.jsx | `src/components/CashierPanel.jsx` |

### Lo que FALTA
| Feature | Prioridad | Fase |
|---------|-----------|------|
| Fotos de productos | 🔴 Crítico | Fase 1 |
| Descripción de productos | 🔴 Crítico | Fase 1 |
| Slug de restaurante (URL amigable) | 🟡 Media | Fase 1 |
| Tienda pública web (e-commerce) | 🔴 Crítico | Fase 2 |
| Modo Takeaway (retiro) | 🟡 Media | Fase 3 |
| Estimación de tiempo | 🟢 Baja | Fase 3 |

---

## 🏗️ Arquitectura

### ¿Dónde se guardan las fotos?
**En Supabase Storage** (incluido gratis hasta 1GB, después $0.021/GB)

```
Supabase Storage
└── Bucket: "menu-images"
    └── {restaurant_id}/
        ├── milanesa-napolitana.webp
        ├── pizza-muzzarella.webp
        └── flan-casero.webp
```

**Flujo de upload:**
1. Admin sube foto desde `MenuAdmin.jsx`
2. Frontend la sube a Supabase Storage via `supabase.storage.from('menu-images').upload()`
3. Se obtiene la URL pública: `https://ovntbxcbegvthijutdmw.supabase.co/storage/v1/object/public/menu-images/{restaurant_id}/{filename}`
4. Se guarda la URL en `menu_items.image_url`

**Formato:** WebP (mejor compresión, soportado por todos los navegadores modernos)  
**Tamaño sugerido:** Redimensionar a 800x600px antes de subir (~50-100KB por imagen)  
**NO necesitamos otro servidor** — Supabase Storage es suficiente.

### ¿Dónde va la tienda pública?
**Nueva página HTML en `chat-platform/public/tienda.html`** servida por Express.

```
chat-platform/
├── public/
│   ├── chat.html        ← Bot de delivery (YA EXISTE)
│   ├── tienda.html      ← NUEVA - Tienda e-commerce pública
│   └── index.html       ← Landing del servidor (YA EXISTE)
└── src/server/
    └── index.ts         ← Agregar ruta: /tienda/:slug → tienda.html
```

**URL de la tienda:**
```
https://botrg.alastecno.com/tienda/{slug}
```

**Ejemplo real:**
```
https://botrg.alastecno.com/tienda/restaurant-del-sur
```

**¿Por qué en chat-platform y no en la app principal?**
- chat-platform ya tiene **dominio público** en Railway
- Ya tiene Express configurado para servir HTML estático
- Ya tiene conexión a Supabase
- La app principal (Vite/React) requiere login — no es pública

### Diagrama de Arquitectura

```
                    ┌─────────────────────────────────┐
                    │         CLIENTE (Browser)        │
                    └──────┬──────────┬───────────────┘
                           │          │
              ┌────────────▼──┐  ┌────▼──────────────┐
              │  Bot Delivery  │  │  Tienda Pública   │
              │  /chat/{id}    │  │  /tienda/{slug}   │
              │  (chat.html)   │  │  (tienda.html)    │
              └───────┬────────┘  └────┬──────────────┘
                      │                │
              ┌───────▼────────────────▼──────────────┐
              │       Express Server (chat-platform)   │
              │       Puerto 3000 - Railway            │
              ├────────────────────────────────────────┤
              │  Socket.IO  │  REST API  │  Static     │
              └───────┬────────────────────────────────┘
                      │
              ┌───────▼────────────────────────────────┐
              │            Supabase                     │
              ├────────────────────────────────────────┤
              │  PostgreSQL    │  Storage (fotos)       │
              │  - menu_items  │  - menu-images bucket  │
              │  - orders      │                        │
              │  - delivery_*  │  Realtime              │
              │  - restaurants │  - notificaciones      │
              └────────────────────────────────────────┘
```

---

## 📋 Fase 1: Base de Datos (Prerequisitos)

### 1.1 Migración: Agregar campos a `menu_items`

```sql
-- Agregar soporte para fotos y descripciones
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT NULL;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS description TEXT DEFAULT NULL;

COMMENT ON COLUMN menu_items.image_url IS 'URL de la foto del producto en Supabase Storage';
COMMENT ON COLUMN menu_items.description IS 'Descripción corta del producto para e-commerce';
```

### 1.2 Migración: Agregar slug a `restaurants`

```sql
ALTER TABLE restaurants ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE DEFAULT NULL;

COMMENT ON COLUMN restaurants.slug IS 'URL amigable para la tienda pública: /tienda/{slug}';

-- Generar slug inicial a partir del nombre
UPDATE restaurants 
SET slug = LOWER(REGEXP_REPLACE(REGEXP_REPLACE(name, '[^a-zA-Z0-9\s-]', '', 'g'), '\s+', '-', 'g'))
WHERE slug IS NULL;
```

### 1.3 Crear Bucket en Supabase Storage

```
Ir a Supabase Dashboard → Storage → New Bucket
- Nombre: menu-images
- Public: ✅ Sí (las imágenes deben ser accesibles sin auth)
- File size limit: 5MB
- Allowed MIME types: image/jpeg, image/png, image/webp
```

**Policy (RLS) para el bucket:**
```sql
-- Permitir lectura pública
CREATE POLICY "Public read menu images" ON storage.objects
  FOR SELECT USING (bucket_id = 'menu-images');

-- Permitir upload solo a usuarios autenticados
CREATE POLICY "Auth upload menu images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'menu-images');

CREATE POLICY "Auth update menu images" ON storage.objects  
  FOR UPDATE USING (bucket_id = 'menu-images');

CREATE POLICY "Auth delete menu images" ON storage.objects
  FOR DELETE USING (bucket_id = 'menu-images');
```

### 1.4 Modificar MenuAdmin.jsx

Agregar al formulario de producto:
- **Campo de foto**: Drag & drop o click para subir imagen
  - Preview de la imagen
  - Redimensionar a 800x600 antes de subir (usar canvas)
  - Convertir a WebP si el browser soporta
  - Subir a Supabase Storage
  - Guardar URL en `image_url`
- **Campo descripción**: Textarea de 1-2 líneas
  - Ejemplo: "Milanesa de ternera con jamón, queso, salsa y papas fritas"

---

## 📋 Fase 2: Tienda Pública (E-Commerce)

### 2.1 Nuevo archivo: `chat-platform/public/tienda.html`

**Diseño (Mobile First):**
```
┌─────────────────────────────────┐
│  🍕 Restaurant Del Sur          │
│  📍 Av. Corrientes 1234, CABA   │
│  ⏰ Abierto hasta 23:00         │
│                                  │
│  [🛵 Delivery] [🏪 Takeaway]    │
│                                  │
│  ─── 🔍 Buscar producto ───     │
│                                  │
│  ── PARRILLA ──                  │
│  ┌───────┐ ┌───────┐            │
│  │ 📷    │ │ 📷    │            │
│  │Asado  │ │Vacío  │            │
│  │$15000 │ │$12000 │            │
│  │ [+]   │ │ [+]   │            │
│  └───────┘ └───────┘            │
│                                  │
│  ── PASTAS ──                    │
│  ┌───────┐ ┌───────┐            │
│  │ 📷    │ │ 📷    │            │
│  │Ñoquis │ │Raviol │            │
│  │$8000  │ │$9000  │            │
│  │ [+]   │ │ [+]   │            │
│  └───────┘ └───────┘            │
│                                  │
│  ┌─────────────────────────┐    │
│  │ 🛒 Ver Carrito (3) $35K │    │
│  └─────────────────────────┘    │
└─────────────────────────────────┘
```

**Páginas/Vistas (SPA en el mismo HTML):**

1. **Catálogo** — Grid de productos con fotos, precios, botón agregar
2. **Detalle Producto** — Modal con foto grande, descripción, opciones
3. **Carrito** — Lista de items, cantidades, subtotales, total
4. **Checkout** — Formulario:
   - Nombre
   - Teléfono (WhatsApp)
   - Si delivery: Dirección con sugerencia de Google Places
   - Si takeaway: Solo hora estimada de retiro
   - Método de pago: Efectivo / Transferencia / MercadoPago (futuro)
   - Notas adicionales
5. **Confirmación** — Resumen + estado del pedido en tiempo real

### 2.2 API Endpoints necesarios (agregar a Express)

```typescript
// Obtener restaurante por slug (público)
GET /api/tienda/:slug
→ { restaurant, menuItems (con fotos), categories, isOpen }

// Crear pedido desde tienda
POST /api/tienda/:slug/order
→ Body: { items, customer: {name, phone, address?}, 
          mode: 'delivery'|'takeaway', paymentMethod, notes }
→ Response: { orderId, estimatedTime, status }

// Consultar estado del pedido (público)
GET /api/tienda/order/:orderId/status
→ { status, estimatedTime, items }
```

### 2.3 Ruta en Express

```typescript
// En chat-platform/src/server/index.ts
app.get('/tienda/:slug', (req, res) => {
  res.sendFile(path.join(__dirname, '../../public/tienda.html'));
});
```

### 2.4 Características de la tienda

- **Responsive**: Mobile first, funciona perfecto en celulares
- **Sin login**: El cliente no necesita registrarse
- **Sin app**: Todo en el browser, cualquier link directo
- **Compartible**: Meta tags OpenGraph para preview en WhatsApp/Instagram
- **SEO**: Title, description, structured data para Google
- **PWA**: Installable como app desde el browser (manifest.json)
- **Animaciones**: Smooth, moderno (CSS transitions)
- **Dark/Light**: Adaptable al tema del sistema

---

## 📋 Fase 3: Takeaway

### 3.1 Diferencias con Delivery

| Aspecto | Delivery | Takeaway |
|---------|----------|----------|
| Dirección | Requerida | No |
| Costo envío | Puede tener | $0 |
| Tiempo estimado | "30-45 min" | "20 min para retirar" |
| Notificación | "Tu pedido está en camino" | "Tu pedido está listo para retirar" |
| Estado final | "Entregado" | "Retirado" |

### 3.2 Flujo Takeaway

```
Cliente abre link → Elige "Takeaway" → Arma carrito → Checkout:
  - Nombre
  - Teléfono  
  - Hora preferida de retiro (opcional)
  - Método de pago
→ Pedido llega a cocina con badge "TAKEAWAY"
→ Cocina prepara
→ Dueño/cajero marca "Listo para retirar"
→ Notificación al cliente (browser push o WhatsApp)
→ Cliente retira
```

### 3.3 Tabla: Nuevo campo en delivery_orders

```sql
ALTER TABLE delivery_orders ADD COLUMN IF NOT EXISTS order_mode TEXT DEFAULT 'delivery';
-- Valores: 'delivery', 'takeaway'

ALTER TABLE delivery_orders ADD COLUMN IF NOT EXISTS pickup_time TIMESTAMPTZ DEFAULT NULL;
-- Hora solicitada de retiro (para takeaway)

COMMENT ON COLUMN delivery_orders.order_mode IS 'Modo: delivery (envío) o takeaway (retiro en local)';
```

---

## 🎨 Diseño Visual de la Tienda

### Paleta de colores (configurable por restaurante)
- Usa `primaryColor` de `restaurants.settings` JSONB
- Fallback: Slate/Blue (moderno, neutro)

### Tipografía
- Inter o system fonts (sin carga extra)

### Componentes clave
1. **ProductCard**: Foto + nombre + precio + botón agregar (animación de "fly to cart")
2. **CartDrawer**: Panel lateral/bottom sheet con lista de items
3. **CategoryNav**: Scroll horizontal de categorías (sticky)
4. **SearchBar**: Búsqueda por nombre de producto
5. **OrderTracker**: Estado del pedido con timeline visual

---

## 🔗 Flujo del Dueño del Restaurante

### Configuración (una sola vez)
1. Ir a **Admin Panel → Menú**
2. Subir fotos y descripciones de productos
3. Ir a **Admin Panel → Configuración**
4. Configurar slug, horarios, logo
5. Copiar link de la tienda

### Uso diario
1. Compartir link en WhatsApp Business (saludo automático)
2. Compartir en Instagram (link en bio)
3. Los pedidos llegan a la app como cualquier otro pedido
4. Cocina prepara, mozo/cajero cobra

---

## 📱 Ventaja Competitiva vs Competencia

### vs TapTapChef ($$$)
- ✅ **Gratis** (Restogomax no cobra comisión)
- ✅ **Bot IA** para clientes que prefieren conversar
- ✅ **Dual mode**: Bot + Tienda visual
- ✅ **Multi-tenant**: Un solo deploy, infinitos restaurantes

### vs PedidosYa/Rappi (30% comisión)
- ✅ **0% comisión** — el restaurante se queda con todo
- ✅ **Marca propia** — el link es del restaurante, no de un marketplace
- ✅ **Datos del cliente** — el restaurante tiene los datos, no la plataforma

### vs WhatsApp manual
- ✅ **Menú visual con fotos** — el cliente ve y elige
- ✅ **Carrito automático** — no hay errores de transcripción
- ✅ **Seguimiento** — el cliente ve el estado del pedido

---

## 📅 Cronograma Estimado

| Fase | Duración | Entregables |
|------|----------|-------------|
| **Fase 1** | 1 sesión | Fotos en menú, descripción, slug |
| **Fase 2** | 2-3 sesiones | Tienda pública completa (HTML/CSS/JS) |
| **Fase 3** | 1 sesión | Modo takeaway |
| **Extras** | Ongoing | MercadoPago, PWA, notificaciones push |

---

## 🚀 Próximo Paso

**Ejecutar las migraciones SQL de Fase 1** y empezar a implementar:
1. Upload de fotos en MenuAdmin.jsx
2. Crear bucket en Supabase Storage
3. Agregar slug a restaurants
4. Crear `tienda.html` inicial

---

*Documento generado para Restogomax - Guía de implementación E-Commerce + Takeaway*
