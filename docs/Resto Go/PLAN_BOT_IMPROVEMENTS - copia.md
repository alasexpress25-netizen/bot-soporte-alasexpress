# PLAN DE MEJORAS – Bot Delivery + E-commerce + Cocina

> Documento de referencia para implementar 5 mejoras mayores.  
> Generado tras auditoría completa del código el 28/01/2025.  
> Limpiar el chat y retomar desde este doc.

---

## ÍNDICE

1. [Arquitectura Actual](#arquitectura-actual)
2. [Tarea 1: Botones Clickeables en Chat UI](#tarea-1-botones-clickeables-en-chat-ui)
3. [Tarea 2: Flag Bot en E-commerce](#tarea-2-flag-bot-en-e-commerce)
4. [Tarea 3: Persistencia de Estado con LocalStorage](#tarea-3-persistencia-de-estado-con-localstorage)
5. [Tarea 4: Notificación "Pedido Listo" al Cliente](#tarea-4-notificación-pedido-listo-al-cliente)
6. [Tarea 5: Sistema de Tiempo de Preparación (Cocina + Cliente)](#tarea-5-sistema-de-tiempo-de-preparación-cocina--cliente)
7. [Tarea 6: Timer de Inactividad en Tienda (15 min)](#tarea-6-timer-de-inactividad-en-tienda-15-min)
8. [Migraciones SQL Requeridas](#migraciones-sql-requeridas)
9. [Orden de Implementación](#orden-de-implementación)

---

## ARQUITECTURA ACTUAL

### Stack Técnico
- **Frontend Admin**: Vite 4.5.5 + React 18.3.1 + Tailwind CSS → Railway (Nixpacks)
- **Backend (chat-platform)**: Node.js + TypeScript Express → Railway (Dockerfile), port 3000
- **URL Producción**: `https://botrg.alastecno.com`
- **Database**: Supabase (`ovntbxcbegvthijutdmw`)
- **Storage**: Supabase Storage bucket `menu-images` (público, 5MB)
- **Push**: Firebase Cloud Messaging (proyecto `alaspelu`) + web-push estándar
- **Chat**: Socket.IO (eventos: `bot_response`, `bot_typing`, `send_message`, `connected`)
- **Comunicación tienda↔chat**: BroadcastChannel `tienda_orders`

### Archivos Clave

| Archivo | Líneas | Propósito |
|---------|--------|-----------|
| `chat-platform/public/chat.html` | 2310 | Chat widget SPA – cliente final |
| `chat-platform/public/tienda.html` | 883 | E-commerce SPA – catálogo visual con fotos |
| `chat-platform/src/server/services/deliveryMenuService.ts` | 1476 | Bot state machine – TODA la lógica de conversación |
| `chat-platform/src/server/handlers/deliveryChatHandler.ts` | 356 | Socket.IO handler – procesa mensajes, emite respuestas |
| `chat-platform/src/server/i18n/delivery.ts` | 544 | Traducciones ES/EN/PT para el bot |
| `chat-platform/src/server/services/webPushService.ts` | 448 | Push notifications (solo turnos, NO delivery) |
| `chat-platform/src/server/repositories/deliveryRepository.ts` | 636 | Supabase queries – clientes, menú, pedidos, cocina |
| `chat-platform/src/server/routes/tiendaRoutes.ts` | ~200 | API REST para tienda (3 endpoints) |
| `src/components/KitchenPanel.jsx` | 281 | Panel de cocina React |
| `src/components/AdminDelivery.jsx` | ~500 | Panel admin delivery con badges |
| `src/components/AdminDashboard.jsx` | ~600 | Config general del restaurante |

### Estado del Bot (In-Memory)

```typescript
// deliveryMenuService.ts
const conversationStates = new Map<string, DeliveryConversationState>();

interface DeliveryConversationState {
    step: 'welcome' | 'identify' | 'select_client' | 'confirm_identity' | 
          'register_phone' | 'confirm_phone' | 'register_name' | 'confirm_name' |
          'register_address' | 'main_menu' | 'view_menu' | 'view_category' | 
          'add_to_cart' | 'view_cart' | 'confirm_address' | 'enter_address' | 
          'add_notes' | 'confirm_order' | 'select_payment_method' | 'view_orders' | 
          'order_status' | 'view_inventory' | 'view_inventory_category' | 
          'add_inventory_to_cart' | 'enter_unit_quantity' | 'enter_weight_quantity';
    language?: Language;
    customerId?: string;
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
    cart: DeliveryOrderItem[];
    menuByCategory?: Record<string, MenuItem[]>;
    paymentMethod?: 'cash' | 'transfer';
    currentPage: number;
    itemsPerPage: number;
    // ... más campos
}
```

**⚠️ PROBLEMA**: Estado se pierde si el servidor reinicia o si el usuario cierra la pestaña.

### Menú Principal del Bot (actual)

```
¿Qué querés hacer? 😊

A. 🛵 Pedir Delivery (te lo enviamos)
B. 🏠 Retirar en local (Takeaway)
C. 📦 Ver mis pedidos
D. 📍 Cambiar dirección

Respondé con la letra 👆
```

Al presionar A o B → abre tienda.html con `?mode=delivery` o `?mode=takeaway` → auto-redirect.

### Flujo Actual Bot ↔ Tienda

```
1. Chat: usuario elige A o B
2. Bot: envía redirect URL a tienda.html?mode=X
3. chat.html: window.open(redirect) - abre tienda en nueva pestaña
4. tienda.html: fromBot=true (detecta ?mode=), muestra catálogo
5. Usuario navega catálogo, agrega items al carrito
6. tienda.html: botón "Confirmar y volver al chat" → sendCartToBot()
7. BroadcastChannel: envía cart_ready {items, mode}
8. chat.html: recibe cart_ready, envía "carrito_tienda_MODE_JSON" al bot
9. Bot: parsea items, carga en state.cart, muestra showCart()
10. Bot: G=Confirmar → payment → address → notes → confirm → createOrder
```

### Cocina (KitchenPanel.jsx)

**Kitchen statuses**: `pending` → `cooking` → `ready` → `delivered`
- Muestra orders con `kitchen_status: pending/cooking` en vista "Todo"
- Botón **"Mark Ready"** cambia a `ready`
- Cuando status → `ready`: actualiza `delivery_orders.status` a `ready_for_packing`
- Inserta notification para mozos/admin, pero **NO envía web push al cliente**
- Muestra elapsed time desde `created_at`, badge "LATE" si > 15 min
- **NO hay botón "Start Cooking"** ni estado `preparing` visible

### Notificaciones Push (webPushService.ts)

- Almacena suscripciones en Firestore (`{salonId}/data/web_push_subscriptions/`)
- FCM para Chrome, web-push estándar para Firefox/Safari
- **Solo notifica sobre turnos** (appointments): `notifyNewAppointmentWeb`, `notifyAppointmentCancelledWeb`
- **NO tiene métodos para delivery**: no existe `notifyOrderReady`, `notifyOrderStatus`, etc.
- chat.html SÍ solicita permiso push y guarda FCM token con `clientName`

### Tablas DB Relevantes

| Tabla | Propósito |
|-------|-----------|
| `delivery_orders` | Pedido maestro: status, customer_id, total, items, delivery_address, order_mode, order_source |
| `orders` | Espejo contable/cocina: kitchen_status, source='delivery', delivery_id, items |
| `delivery_customers` | Clientes delivery: name, phone, address |
| `menu_items` | Menú: name, price, category, subcategory, show_in_delivery |
| `restaurants` | Config: slug, address, business_hours, transfer_alias |
| `notifications` | Notificaciones internas (DB, no push) |
| `payments` | Registros de pago vinculados a orders |

---

## TAREA 1: BOTONES CLICKEABLES EN CHAT UI

### Objetivo
Reemplazar el sistema de "escribí una letra" por botones visuales clickeables en la interfaz del chat.

### Situación Actual
- `addMessage(content, type)` en chat.html renderiza con `innerHTML = content.replace(/\n/g, '<br>')`
- Los mensajes del bot son texto plano con opciones como "A. 🛵 Pedir Delivery"
- El usuario debe escribir "A", "B", etc. en el textarea

### Plan de Implementación

#### Enfoque: Structured Buttons Protocol

El bot (backend) enviará metadata de botones junto con el mensaje. El frontend los detectará y renderizará.

**1. Modificar `DeliveryMenuResponse` (deliveryMenuService.ts):**
```typescript
export interface DeliveryMenuResponse {
    message: string;
    useAI?: boolean;
    redirect?: string;
    buttons?: Array<{
        label: string;    // "🛵 Pedir Delivery"
        value: string;    // "a" (lo que se envía al bot)
        style?: 'primary' | 'secondary' | 'danger';
    }>;
}
```

**2. Modificar cada handler para incluir buttons:**
```typescript
// Ejemplo: mainMenu
function showMainMenu(state): DeliveryMenuResponse {
    const txt = getText(state);
    return { 
        message: txt.mainMenu(state.customerName || ''),
        buttons: [
            { label: '🛵 Pedir Delivery', value: 'a', style: 'primary' },
            { label: '🏠 Retirar en local', value: 'b', style: 'primary' },
            { label: '📦 Ver mis pedidos', value: 'c', style: 'secondary' },
            { label: '📍 Cambiar dirección', value: 'd', style: 'secondary' },
        ]
    };
}
```

**3. Pasar buttons al frontend (deliveryChatHandler.ts):**
```typescript
// En processDeliveryBotResponse(), agregar:
if (menuResponse.buttons) {
    botMessage.buttons = menuResponse.buttons;
}
```

**4. Renderizar en chat.html:**
```javascript
function addMessage(content, type, animate = true, buttons = null) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = content.replace(/\n/g, '<br>');

    // Renderizar botones si existen
    if (buttons && buttons.length > 0) {
        const btnContainer = document.createElement('div');
        btnContainer.className = 'bot-buttons';
        buttons.forEach(btn => {
            const button = document.createElement('button');
            button.className = `bot-btn bot-btn-${btn.style || 'primary'}`;
            button.textContent = btn.label;
            button.onclick = () => {
                sendBotAction(btn.value);
                // Deshabilitar botones después de click
                btnContainer.querySelectorAll('button').forEach(b => b.disabled = true);
            };
            btnContainer.appendChild(button);
        });
        messageDiv.appendChild(btnContainer);
    }

    chatContainer.appendChild(messageDiv);
    scrollToBottom();
}

function sendBotAction(value) {
    // Simula enviar la letra/número como si el usuario la escribiera
    socket.emit('send_message', {
        conversationId: conversationId,
        content: value
    }, (response) => {
        if (!response.success) {
            addMessage('Error al enviar. Intentá de nuevo.', 'system');
        }
    });
    addMessage(value, 'user');
}
```

**5. Actualizar bot_response handler en chat.html:**
```javascript
socket.on('bot_response', (message) => {
    hideTyping();
    addMessage(message.content, 'bot', true, message.buttons || null);
    // redirect logic...
});
```

**6. CSS para botones (agregar en chat.html):**
```css
.bot-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
}
.bot-btn {
    padding: 10px 16px;
    border-radius: 20px;
    border: none;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.2s;
    flex: 0 0 auto;
}
.bot-btn-primary {
    background: var(--primary-color);
    color: white;
}
.bot-btn-secondary {
    background: var(--bg-color);
    color: var(--text-primary);
    border: 1px solid #e5e7eb;
}
.bot-btn-danger {
    background: #ef4444;
    color: white;
}
.bot-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
.bot-btn:hover:not(:disabled) {
    transform: scale(1.05);
}
```

### Handlers que necesitan buttons

| Handler / Step | Opciones | buttons[] |
|---------------|----------|-----------|
| `showMainMenu` (main_menu) | A,B,C,D | 4 botones |
| `confirmIdentity` (confirm_identity) | A=Sí, B=No | 2 botones |
| `confirmPhone` (confirm_phone) | C=Sí, D=No | 2 botones |
| `confirmName` (confirm_name) | E=Sí, F=No | 2 botones |
| `addedToCart` (add_to_cart) | P=Seguir, Q=Carrito | 2 botones |
| `addedToCartInventory` (add_inventory_to_cart) | R=Seguir, S=Carrito | 2 botones |
| `showCart/cartSummary` (view_cart) | G=Confirmar, H=Seguir, I=Vaciar | 3 botones |
| `selectPaymentMethod` (select_payment_method) | V=Efectivo, X=Transferencia | 2 botones |
| `confirmDeliveryAddress` (confirm_address) | J=Sí, K=No | 2 botones |
| `confirmOrderPrompt` (confirm_order) | L=Confirmar, M=Volver | 2 botones |
| `selectCategory` (view_menu) | N botones dinámicos (categorías) + 0=Volver | dinámico |
| `categoryItemsPaginated` (view_category) | N botones dinámicos (items) + nav | dinámico |
| `emptyCart` | A,B,D | 3 botones |
| `cartCleared` | A,B,D | 3 botones |

### Archivos a Modificar
1. `chat-platform/src/server/services/deliveryMenuService.ts` — agregar `buttons` a cada return
2. `chat-platform/src/server/handlers/deliveryChatHandler.ts` — pasar `buttons` al botMessage
3. `chat-platform/public/chat.html` — `addMessage()`, CSS, `bot_response` handler
4. `chat-platform/src/server/i18n/delivery.ts` — las funciones de traducción podrían no necesitar cambios (los buttons usan labels independientes)

### Notas Técnicas
- Mantener compatibilidad: el texto sigue mostrándose, los botones son adicionales
- Los botones del carrito (items dinámicos para quitar) podrían ser números 1-N
- Para categorías/items paginados, generar botones dinámicamente
- Considerar límite de botones visibles (si hay 50 items, no poner 50 botones → usar paginación visual)
- Los botones de navegación (más/anterior) también deben ser clickeables

---

## TAREA 2: FLAG BOT EN E-COMMERCE

### Objetivo
Formalizar la detección de que la tienda fue abierta desde el bot, para mostrar UI diferenciada.

### Situación Actual
- `fromBot = !!urlMode` en tienda.html (línea 174) — detecta si hay `?mode=` en la URL
- Cuando `fromBot=true`: botón "Confirmar y volver al chat" reemplaza checkout
- `sendCartToBot()` envía items por BroadcastChannel y cierra pestaña
- **Funciona**, pero hay un posible bug: `sendCartToBot()` intenta acceder a `.cart-items` que podría no existir en el DOM

### Plan de Implementación

**1. Mejorar detección del flag:**
```javascript
// tienda.html - más explícito
const urlParams = new URLSearchParams(window.location.search);
const urlMode = urlParams.get('mode'); // 'delivery' | 'takeaway' | null
const fromBot = urlMode === 'delivery' || urlMode === 'takeaway';
```

**2. Agregar botón "Volver al chat" visible en todo momento cuando fromBot=true:**
- Header de la tienda: mostrar botón flotante "↩ Volver al chat"
- Si el usuario cierra la tienda sin enviar carrito, puede volver al chat manualmente

**3. Mejorar sendCartToBot():**
```javascript
function sendCartToBot() {
    try {
        const channel = new BroadcastChannel('tienda_orders');
        channel.postMessage({
            type: 'cart_ready',
            items: state.cart.map(item => ({
                id: item.id,
                name: item.name,
                price: item.price,
                qty: item.qty,
                image: item.image // para posible preview en chat
            })),
            mode: state.mode
        });
        channel.close();
        
        // Feedback visual
        showToast('✅ Carrito enviado al chat');
        setTimeout(() => window.close(), 2000);
    } catch (e) {
        // Fallback si BroadcastChannel no funciona
        showToast('⚠️ Volvé al chat manualmente');
    }
}
```

**4. Persistir carrito de tienda en localStorage:**
```javascript
// Al agregar/quitar items
function saveCartToStorage() {
    localStorage.setItem(`tienda_cart_${state.restaurant.slug}`, JSON.stringify(state.cart));
}
function loadCartFromStorage() {
    const saved = localStorage.getItem(`tienda_cart_${state.restaurant.slug}`);
    if (saved) state.cart = JSON.parse(saved);
}
```

### Archivos a Modificar
1. `chat-platform/public/tienda.html` — mejorar fromBot, agregar botón volver, persistir carrito

---

## TAREA 3: PERSISTENCIA DE ESTADO CON LOCALSTORAGE

### Objetivo
Cuando el usuario vuelve de la tienda al chat, el bot debe retomar exactamente donde quedó (carrito, paso de la conversación), NO reiniciar desde cero.

### Situación Actual
- Estado en memoria: `const conversationStates = new Map<string, DeliveryConversationState>()`
- Si el servidor reinicia → se pierde todo
- Si el usuario recarga el chat → nuevo socket → nuevo clientId → estado nuevo
- chat.html guarda `chat_name_${SALON_ID}` en localStorage para pre-completar nombre

### Plan de Implementación

#### Enfoque Híbrido: Backend guarda en Supabase + Frontend caché en localStorage

**1. Backend: Persistir estado en Supabase (nueva tabla):**

```sql
CREATE TABLE IF NOT EXISTS delivery_bot_states (
    id TEXT PRIMARY KEY,           -- clientKey (tenantId_clientId)  
    tenant_id TEXT NOT NULL,
    customer_id TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    customer_address TEXT,
    step TEXT DEFAULT 'welcome',
    cart JSONB DEFAULT '[]',
    payment_method TEXT,
    delivery_notes TEXT,
    language TEXT DEFAULT 'es',
    last_active TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bot_states_tenant ON delivery_bot_states(tenant_id);
CREATE INDEX idx_bot_states_active ON delivery_bot_states(last_active);
```

**2. Modificar deliveryMenuService.ts:**

```typescript
// Al inicio de processDeliveryMenu():
if (!state) {
    // Intentar cargar de Supabase
    state = await loadStateFromDB(clientKey);
    if (!state) {
        state = { step: 'welcome', language, cart: [], ... };
    }
    conversationStates.set(clientKey, state);
}

// Al final de cada handler (después de modificar state):
await saveStateToDB(clientKey, state);  // async, non-blocking

// Funciones helper:
async function loadStateFromDB(clientKey: string): Promise<DeliveryConversationState | null> {
    const supabase = getSupabase();
    const { data } = await supabase
        .from('delivery_bot_states')
        .select('*')
        .eq('id', clientKey)
        .single();
    if (!data) return null;
    return {
        step: data.step,
        language: data.language,
        customerId: data.customer_id,
        customerName: data.customer_name,
        customerPhone: data.customer_phone,
        customerAddress: data.customer_address,
        cart: data.cart || [],
        paymentMethod: data.payment_method,
        deliveryNotes: data.delivery_notes,
        currentPage: 0,
        itemsPerPage: 10,
    };
}

async function saveStateToDB(clientKey: string, state: DeliveryConversationState): Promise<void> {
    const supabase = getSupabase();
    const [tenantId] = clientKey.split('_');
    await supabase.from('delivery_bot_states').upsert({
        id: clientKey,
        tenant_id: tenantId,
        customer_id: state.customerId,
        customer_name: state.customerName,
        customer_phone: state.customerPhone,
        customer_address: state.customerAddress,
        step: state.step,
        cart: state.cart,
        payment_method: state.paymentMethod,
        delivery_notes: state.deliveryNotes,
        language: state.language,
        last_active: new Date().toISOString(),
    });
}
```

**3. Frontend: Guardar clientId en localStorage (chat.html):**

```javascript
// Al recibir connected:
socket.on('connected', (data) => {
    clientId = data.clientId;
    conversationId = data.conversationId;
    // Guardar para reconexión
    localStorage.setItem(`chat_clientId_${SALON_ID}`, clientId);
    localStorage.setItem(`chat_convId_${SALON_ID}`, conversationId);
});

// Al reconectar/recargar, enviar clientId guardado:
function joinChat() {
    const savedClientId = localStorage.getItem(`chat_clientId_${SALON_ID}`);
    socket.emit('join_chat', {
        tenantId: SALON_ID,
        clientName: clientName,
        clientId: savedClientId,  // <-- para reconexión
        language: currentLanguage
    }, (response) => { ... });
}
```

**4. Backend: Reusar clientId si viene del frontend (deliveryChatHandler.ts):**

```typescript
// En join_chat handler:
let client = clients.get(`${tenantId}_${clientName}`);
if (!client && data.clientId) {
    // Intentar recuperar por clientId guardado
    client = { id: data.clientId, tenantId, name: clientName };
    clients.set(`${tenantId}_${clientName}`, client);
}
```

**5. Cleanup: borrar estados antiguos (cron o al arranque):**

```typescript
// Limpiar estados con más de 24h de inactividad
async function cleanOldStates() {
    const supabase = getSupabase();
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    await supabase.from('delivery_bot_states')
        .delete()
        .lt('last_active', cutoff);
}
```

### Archivos a Modificar
1. `chat-platform/src/server/services/deliveryMenuService.ts` — loadState/saveState de Supabase
2. `chat-platform/src/server/handlers/deliveryChatHandler.ts` — reusar clientId, pasar a processDeliveryMenu
3. `chat-platform/public/chat.html` — guardar/restaurar clientId en localStorage
4. Nueva migración SQL: `delivery_bot_states` table

---

## TAREA 4: NOTIFICACIÓN "PEDIDO LISTO" AL CLIENTE

### Objetivo
Cuando la cocina marca una orden como "ready", el bot debe notificar al cliente que su pedido está listo para retirar (takeaway) o que está saliendo (delivery), e incluir la dirección del local si es pickup.

### Situación Actual
- KitchenPanel.jsx → `updateOrderStatus('ready')` → actualiza `orders.kitchen_status='ready'` + `delivery_orders.status='ready_for_packing'` + inserta en tabla `notifications`
- **NO envía web push al cliente**
- webPushService.ts solo tiene métodos para turnos (appointments), NO para delivery
- chat.html ya solicita permiso push y guarda FCM token con clientName
- Las suscripciones push de clientes ya se guardan en Firestore

### Plan de Implementación

#### Enfoque: WebPush desde el backend cuando cocina cambia status

**1. Agregar métodos de delivery a WebPushService (webPushService.ts):**

```typescript
static async notifyOrderReadyWeb(
    tenantId: string,
    clientName: string,
    orderNumber: string,
    mode: 'delivery' | 'takeaway',
    restaurantAddress?: string
): Promise<void> {
    try {
        // Buscar suscripción del cliente por nombre
        const subscriptions = await this.getClientWebPushSubscription(tenantId, clientName);
        
        if (subscriptions.length === 0) {
            console.log(`[${tenantId}] No push subscription for client: ${clientName}`);
            return;
        }

        const title = mode === 'takeaway' 
            ? `🏪 ¡Tu pedido #${orderNumber} está listo!`
            : `🛵 ¡Tu pedido #${orderNumber} sale en camino!`;

        const body = mode === 'takeaway'
            ? `Pasá a retirarlo${restaurantAddress ? ` por ${restaurantAddress}` : ''}`
            : 'Tu pedido está siendo despachado. ¡Ya llega!';

        await this.sendWebPushNotification(subscriptions, {
            title,
            body,
            icon: '/icon-192.png',
            tag: `order-ready-${orderNumber}`,
            data: { 
                type: 'order_ready',
                orderNumber,
                mode,
                tenantId
            }
        }, tenantId);

        console.log(`[${tenantId}] ✅ Push sent to ${clientName}: order ${orderNumber} ready`);
    } catch (error) {
        console.error(`[${tenantId}] Error sending order-ready push:`, error);
    }
}
```

**2. Trigger desde KitchenPanel cuando marca "ready":**

Opción A — **API endpoint (recomendado)**: el KitchenPanel llama a un endpoint que envía el push.

```typescript
// Nueva ruta en el servidor:
// POST /api/delivery/notify-ready
router.post('/api/delivery/notify-ready', async (req, res) => {
    const { tenantId, orderId, orderNumber, clientName, mode, restaurantAddress } = req.body;
    
    await WebPushService.notifyOrderReadyWeb(
        tenantId, clientName, orderNumber, mode, restaurantAddress
    );
    
    res.json({ success: true });
});
```

```jsx
// KitchenPanel.jsx - al marcar ready:
const updateOrderStatus = async (orderId, newStatus) => {
    // ... update Supabase ...
    
    if (newStatus === 'ready' && order.source === 'delivery' && order.delivery_id) {
        // Obtener datos del delivery order
        const { data: deliveryOrder } = await supabase
            .from('delivery_orders')
            .select('*, delivery_customers(*)')
            .eq('id', order.delivery_id)
            .single();
        
        if (deliveryOrder) {
            fetch('/api/delivery/notify-ready', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tenantId: restaurant.id,
                    orderId: order.delivery_id,
                    orderNumber: orderId.slice(0, 8),
                    clientName: deliveryOrder.delivery_customers?.name,
                    mode: deliveryOrder.order_mode?.includes('takeaway') ? 'takeaway' : 'delivery',
                    restaurantAddress: restaurant.address
                })
            });
        }
    }
};
```

Opción B — **Socket.IO**: buscar el socket del cliente y enviar directamente.

**3. Notificación en chat (además del push):**

Si el usuario tiene el chat abierto, mostrar un mensaje del bot:

```typescript
// deliveryChatHandler.ts o nuevo módulo
export function notifyClientInChat(
    io: SocketIOServer,
    tenantId: string,
    clientId: string,
    message: string
): void {
    const conversation = conversations.get(`${tenantId}_${clientId}`);
    if (!conversation) return;
    
    const roomId = `${tenantId}:${conversation.id}`;
    const botMsg = createLocalMessage(tenantId, conversation.id, {
        senderId: 'bot',
        senderType: 'bot',
        senderName: 'Delivery Bot 🛵',
        content: message,
    });
    conversation.messages.push(botMsg);
    io.to(roomId).emit('bot_response', botMsg);
}
```

**4. Vincular cliente del chat con delivery_customer:**

Problema: el bot identifica clientes por `clientKey = tenantId_clientId` (UUID interno), pero KitchenPanel solo tiene `delivery_id` → `delivery_customers.name`.

Solución: cuando el bot crea un pedido (`createOrderWithPayment`), guardar `clientKey` en `delivery_orders`:

```typescript
// deliveryMenuService.ts - createOrderWithPayment():
const order = await createDeliveryOrder(restaurantId, {
    customer_id: state.customerId!,
    items: state.cart,
    // ...
    bot_client_key: clientKey  // <-- NUEVO: para vincular socket
});
```

**5. Agregar traducciones (delivery.ts):**

```typescript
orderReady: (orderNumber: string) => 
    `🎉 *¡Tu pedido #${orderNumber} está listo!*\n\nPodés retirarlo en el local.`,
orderOutForDelivery: (orderNumber: string) => 
    `🛵 *¡Tu pedido #${orderNumber} ya salió!*\n\nEstá en camino a tu dirección.`,
```

### Archivos a Modificar
1. `chat-platform/src/server/services/webPushService.ts` — `notifyOrderReadyWeb()`
2. `chat-platform/src/server/handlers/deliveryChatHandler.ts` — `notifyClientInChat()`, export io
3. `src/components/KitchenPanel.jsx` — llamar a `/api/delivery/notify-ready` al marcar ready
4. `chat-platform/src/server/routes/` — nuevo endpoint `notify-ready`
5. `chat-platform/src/server/i18n/delivery.ts` — traducciones `orderReady`, `orderOutForDelivery`
6. Posible nueva columna `bot_client_key` en `delivery_orders`

---

## TAREA 5: SISTEMA DE TIEMPO DE PREPARACIÓN (Cocina + Cliente)

### Objetivo
- Agregar tiempo de preparación estimado a los items del menú
- Mostrar countdown en **cocina** (KitchenPanel) Y en el **cliente** (chat/bot)
- Auto-marcar como listo cuando el timer llega a 0
- Nuevo estado "preparing" visible en cocina con countdown
- Botón manual "Ready" para cocina si termina antes
- **El cliente ve el countdown en tiempo real** en el chat cuando consulta su pedido

### Situación Actual
- `menu_items` no tiene campo de tiempo de preparación
- KitchenPanel muestra `elapsedMinutes` desde `created_at` → badge "LATE" > 15 min
- Kitchen statuses: `pending` → `cooking` → `ready` → `delivered`
- No hay timestamp de cuándo empezó a prepararse

### Plan de Implementación

#### Fase A: Base de Datos

**1. Migración SQL:**

```sql
-- Agregar prep_time a menu_items
ALTER TABLE menu_items 
ADD COLUMN IF NOT EXISTS prep_time_minutes INTEGER DEFAULT NULL;

-- Agregar timestamps de preparación a orders
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS preparing_started_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS estimated_ready_at TIMESTAMPTZ DEFAULT NULL;

-- Agregar timestamps a delivery_orders
ALTER TABLE delivery_orders
ADD COLUMN IF NOT EXISTS preparing_started_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS estimated_ready_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS bot_client_key TEXT DEFAULT NULL;
```

#### Fase B: Backend - Calcular Tiempo de Preparación

**2. Al crear pedido, calcular estimated_ready_at:**

```typescript
// deliveryMenuService.ts - createOrderWithPayment():

// Obtener el mayor prep_time de los items del pedido
const maxPrepTime = await getMaxPrepTime(restaurantId, state.cart);

const order = await createDeliveryOrder(restaurantId, {
    // ...existing fields...
    estimated_prep_minutes: maxPrepTime,
    bot_client_key: clientKey
});

// Helper:
async function getMaxPrepTime(restaurantId: string, cart: DeliveryOrderItem[]): Promise<number> {
    const supabase = getSupabase();
    const productIds = cart.filter(i => i.product_id).map(i => i.product_id);
    if (productIds.length === 0) return 30; // default 30 min
    
    const { data } = await supabase
        .from('menu_items')
        .select('prep_time_minutes')
        .in('id', productIds)
        .not('prep_time_minutes', 'is', null);
    
    if (!data || data.length === 0) return 30;
    return Math.max(...data.map(d => d.prep_time_minutes));
}
```

**3. En confirmación de pedido, informar tiempo estimado:**

```typescript
orderConfirmedWithTime: (orderId: string, total: number, prepMinutes: number) =>
    `🎉 *¡PEDIDO CONFIRMADO!*\n\n` +
    `📦 Pedido #${orderId}\n` +
    `💰 Total: $${total}\n` +
    `⏱️ Tiempo estimado: ~${prepMinutes} minutos\n\n` +
    `Te avisaremos cuando esté listo. 🛵`,
```

#### Fase C: Cocina - Estado "Preparing" con Countdown

**4. KitchenPanel.jsx - Agregar botón "Empezar a preparar":**

```jsx
// Botones de acción por estado:
// pending → Botón "🔥 Empezar a preparar" → cambia a 'cooking', guarda preparing_started_at
// cooking → Muestra countdown timer + Botón "✅ Listo" → cambia a 'ready'

const startPreparing = async (orderId) => {
    const now = new Date().toISOString();
    const prepMinutes = order.estimated_prep_minutes || 30;
    const estimatedReady = new Date(Date.now() + prepMinutes * 60000).toISOString();
    
    await supabase.from('orders').update({
        kitchen_status: 'cooking',
        preparing_started_at: now,
        estimated_ready_at: estimatedReady
    }).eq('id', orderId);
};
```

**5. Countdown timer en cocina:**

```jsx
// Componente CountdownTimer
function CountdownTimer({ estimatedReadyAt, onExpired }) {
    const [remaining, setRemaining] = useState('');
    
    useEffect(() => {
        const interval = setInterval(() => {
            const diff = new Date(estimatedReadyAt) - new Date();
            if (diff <= 0) {
                setRemaining('¡LISTO!');
                onExpired();
                clearInterval(interval);
            } else {
                const mins = Math.floor(diff / 60000);
                const secs = Math.floor((diff % 60000) / 1000);
                setRemaining(`${mins}:${secs.toString().padStart(2, '0')}`);
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [estimatedReadyAt]);
    
    return <span className="countdown">{remaining}</span>;
}
```

**6. Auto-marcar como ready cuando timer expira:**

Opción A — **Frontend auto-mark**: KitchenPanel detecta timer=0 y llama updateOrderStatus('ready')
Opción B — **Backend cron**: cada minuto, buscar órdenes con `estimated_ready_at < NOW()` y `kitchen_status = 'cooking'`, marcar como ready y enviar push

**Recomendación**: Opción A es más simple. El cron es más robusto pero agrega complejidad.

#### Fase D: Admin - Configurar Prep Time por Item

**7. MenuAdmin.jsx - Campo de prep_time:**

```jsx
// En el formulario de edición de item:
<label>Tiempo de preparación (minutos)</label>
<input 
    type="number" 
    value={item.prep_time_minutes || ''} 
    onChange={e => setItem({...item, prep_time_minutes: parseInt(e.target.value) || null})}
    placeholder="Ej: 15"
    min="1" max="120"
/>
```

#### Fase E: Bot/Chat - Countdown Visible para el Cliente

El cliente debe ver el countdown en **dos lugares**:

**8a. En "Ver mis pedidos" (opción C del bot):**

```typescript
// deliveryMenuService.ts - formatear pedidos con countdown:
const formatOrder = (order, txt) => {
    let status = getStatusEmoji(order.status);
    let line = `${status} Pedido #${order.id.slice(0,6)} - $${order.total_amount}`;
    
    if (order.status === 'preparing' && order.estimated_ready_at) {
        const remaining = Math.max(0, Math.ceil((new Date(order.estimated_ready_at) - Date.now()) / 60000));
        line += `\n   ⏱️ Listo en ~${remaining} min`;
    }
    return line;
};
```

**8b. Countdown en tiempo real en chat.html (visual, dinámico):**

Cuando el pedido está en estado "preparing", el bot envía un mensaje con `estimated_ready_at` y el frontend renderiza un countdown animado que se actualiza cada segundo.

```javascript
// chat.html - Componente de countdown visual para el cliente
function renderClientCountdown(estimatedReadyAt, orderNumber) {
    const countdownDiv = document.createElement('div');
    countdownDiv.className = 'client-countdown-card';
    countdownDiv.id = `countdown-${orderNumber}`;
    
    const updateCountdown = () => {
        const diff = new Date(estimatedReadyAt) - new Date();
        if (diff <= 0) {
            countdownDiv.innerHTML = `
                <div class="countdown-done">
                    🎉 <strong>¡Pedido #${orderNumber} LISTO!</strong>
                </div>`;
            clearInterval(interval);
            return;
        }
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        countdownDiv.innerHTML = `
            <div class="countdown-active">
                👨‍🍳 Preparando pedido #${orderNumber}
                <div class="countdown-timer">⏱️ ${mins}:${secs.toString().padStart(2, '0')}</div>
                <div class="countdown-bar">
                    <div class="countdown-progress" style="width: ${Math.max(0, (diff / totalTime) * 100)}%"></div>
                </div>
            </div>`;
    };
    
    const totalTime = new Date(estimatedReadyAt) - new Date(); // total para barra de progreso
    const interval = setInterval(updateCountdown, 1000);
    updateCountdown();
    
    chatContainer.appendChild(countdownDiv);
    scrollToBottom();
}
```

**8c. CSS para countdown del cliente (chat.html):**
```css
.client-countdown-card {
    background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
    border: 1px solid #f59e0b;
    border-radius: 12px;
    padding: 16px;
    margin: 8px 0;
    max-width: 85%;
    align-self: flex-start;
    animation: fadeIn 0.3s ease;
}
.countdown-active {
    text-align: center;
    color: #92400e;
    font-weight: 500;
}
.countdown-timer {
    font-size: 28px;
    font-weight: 700;
    color: #d97706;
    margin: 8px 0;
}
.countdown-bar {
    background: #fde68a;
    border-radius: 10px;
    height: 8px;
    overflow: hidden;
    margin-top: 8px;
}
.countdown-progress {
    background: linear-gradient(90deg, #f59e0b, #d97706);
    height: 100%;
    border-radius: 10px;
    transition: width 1s linear;
}
.countdown-done {
    text-align: center;
    color: #065f46;
    font-size: 16px;
    padding: 8px;
}
```

**8d. Trigger: bot envía countdown al confirmar pedido:**

```typescript
// deliveryMenuService.ts - después de crear pedido:
// El response incluye estimated_ready_at para que el frontend lo renderice
return {
    message: txt.orderConfirmedWithTime(orderId, total, prepMinutes),
    countdown: {
        estimatedReadyAt: estimatedReadyISOString,
        orderNumber: orderId.slice(0, 8)
    }
};
```

```typescript
// DeliveryMenuResponse - agregar campo countdown:
export interface DeliveryMenuResponse {
    message: string;
    useAI?: boolean;
    redirect?: string;
    buttons?: Array<{ label: string; value: string; style?: string }>;
    countdown?: {
        estimatedReadyAt: string;  // ISO timestamp
        orderNumber: string;
    };
}
```

```javascript
// chat.html - en bot_response handler:
socket.on('bot_response', (message) => {
    hideTyping();
    addMessage(message.content, 'bot', true, message.buttons || null);
    
    // Renderizar countdown si viene
    if (message.countdown) {
        renderClientCountdown(message.countdown.estimatedReadyAt, message.countdown.orderNumber);
    }
    // redirect...
});
```

### Archivos a Modificar
1. Nueva migración SQL: `prep_time_minutes`, `preparing_started_at`, `estimated_ready_at`, `bot_client_key`
2. `chat-platform/src/server/services/deliveryMenuService.ts` — calcular prep time, formatear con countdown, enviar `countdown` en response
3. `chat-platform/src/server/handlers/deliveryChatHandler.ts` — pasar `countdown` al botMessage
4. `chat-platform/src/server/repositories/deliveryRepository.ts` — nuevos campos en interfaces
5. `chat-platform/src/server/i18n/delivery.ts` — mensajes con tiempo estimado
6. `chat-platform/public/chat.html` — renderizar countdown visual animado para el cliente
7. `src/components/KitchenPanel.jsx` — botón "Empezar a preparar", countdown timer, auto-ready
8. `src/components/MenuAdmin.jsx` — campo prep_time_minutes
9. Posible backend cron para auto-ready

---

---

## TAREA 6: TIMER DE INACTIVIDAD EN TIENDA (15 min)

### Objetivo
- Mostrar un **countdown de 15 minutos** visible al cliente mientras navega el catálogo en la tienda (e-commerce)
- Mensaje: "Tiene XX:XX minutos para crear su pedido"
- Botón **"+ Tiempo"** que suma 5 minutos y reinicia la cuenta regresiva
- Si el timer llega a 0 **sin items en carrito** → se vacía todo, se cierra la pestaña/chat queda inactivo
- Si el timer llega a 0 **con items en carrito** → los items se envían al bot automáticamente, el carrito se lista y queda esperando aprobación del cliente
- Si el cliente **no aprueba en 5 minutos** → se cierra el chat y se borran los datos del pedido

### Situación Actual
- No hay timer en tienda.html
- No hay timeout de inactividad en ningún lado
- El bot mantiene estado indefinidamente en memoria/Supabase

### Plan de Implementación

#### Fase A: Timer Visual en Tienda (tienda.html)

**1. Barra de countdown flotante en la tienda:**

```html
<!-- tienda.html - Barra flotante de timer -->
<div id="inactivityTimer" class="inactivity-timer-bar">
    <div class="timer-content">
        <span class="timer-icon">⏱️</span>
        <span class="timer-text">Tiene <strong id="timerDisplay">15:00</strong> para crear su pedido</span>
        <button id="addTimeBtn" class="add-time-btn" onclick="addMoreTime()">+ Tiempo</button>
    </div>
    <div class="timer-progress-bar">
        <div id="timerProgress" class="timer-progress"></div>
    </div>
</div>
```

**2. CSS para el timer:**

```css
.inactivity-timer-bar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    background: linear-gradient(135deg, #1e3a5f 0%, #0d1b2a 100%);
    color: white;
    padding: 10px 16px 6px;
    z-index: 1000;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
}
.timer-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    font-size: 14px;
}
.timer-icon { font-size: 18px; }
.timer-text strong {
    font-size: 18px;
    color: #fbbf24;
    font-family: 'Courier New', monospace;
}
.add-time-btn {
    background: linear-gradient(135deg, #22c55e, #16a34a);
    color: white;
    border: none;
    padding: 6px 14px;
    border-radius: 20px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.2s;
}
.add-time-btn:hover { transform: scale(1.05); }
.add-time-btn:active { transform: scale(0.95); }
.timer-progress-bar {
    background: rgba(255,255,255,0.2);
    border-radius: 4px;
    height: 4px;
    margin-top: 8px;
    overflow: hidden;
}
.timer-progress {
    background: linear-gradient(90deg, #22c55e, #fbbf24, #ef4444);
    height: 100%;
    border-radius: 4px;
    transition: width 1s linear;
}
/* Parpadeante cuando queda poco tiempo */
.timer-urgent .timer-text strong {
    animation: urgentBlink 0.5s infinite;
    color: #ef4444;
}
@keyframes urgentBlink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
}
```

**3. Lógica JavaScript del timer:**

```javascript
// tienda.html
let timerSeconds = 15 * 60;  // 15 minutos
let timerTotalSeconds = 15 * 60;  // para calcular barra de progreso
let timerInterval = null;

function startInactivityTimer() {
    clearInterval(timerInterval);
    document.getElementById('inactivityTimer').style.display = 'block';
    
    timerInterval = setInterval(() => {
        timerSeconds--;
        updateTimerDisplay();
        
        // Cuando queda menos de 2 min → modo urgente
        if (timerSeconds <= 120) {
            document.getElementById('inactivityTimer').classList.add('timer-urgent');
        }
        
        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            handleTimerExpired();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    document.getElementById('timerDisplay').textContent = 
        `${mins}:${secs.toString().padStart(2, '0')}`;
    
    // Barra de progreso
    const pct = (timerSeconds / timerTotalSeconds) * 100;
    document.getElementById('timerProgress').style.width = `${pct}%`;
}

function addMoreTime() {
    timerSeconds += 5 * 60;  // +5 minutos
    timerTotalSeconds = timerSeconds;  // recalcular barra
    document.getElementById('inactivityTimer').classList.remove('timer-urgent');
    // Feedback visual
    const btn = document.getElementById('addTimeBtn');
    btn.textContent = '✅ +5 min agregados';
    setTimeout(() => { btn.textContent = '+ Tiempo'; }, 2000);
}

function resetTimerOnActivity() {
    // NO resetear el timer con cada click (el usuario puede extender con botón)
    // Solo resetear el estado urgente si todavía hay tiempo
    if (timerSeconds > 120) {
        document.getElementById('inactivityTimer').classList.remove('timer-urgent');
    }
}

function handleTimerExpired() {
    if (state.cart.length > 0) {
        // Hay items en carrito → enviar automáticamente al bot
        sendCartToBot();  // ya existente, usa BroadcastChannel
    } else {
        // No hay items → limpiar todo y cerrar
        clearCartAndClose();
    }
}

function clearCartAndClose() {
    state.cart = [];
    localStorage.removeItem(`tienda_cart_${state.restaurant?.slug}`);
    
    // Notificar al chat que la sesión expiró
    try {
        const channel = new BroadcastChannel('tienda_orders');
        channel.postMessage({ type: 'session_expired' });
        channel.close();
    } catch(e) {}
    
    // Mostrar mensaje y cerrar
    document.body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;height:100vh;
                    background:#f3f4f6;flex-direction:column;text-align:center;padding:20px;">
            <div style="font-size:60px;margin-bottom:16px;">⏰</div>
            <h2 style="color:#1f2937;margin-bottom:8px;">Tiempo agotado</h2>
            <p style="color:#6b7280;">La sesión expiró por inactividad.<br>Volvé al chat para iniciar un nuevo pedido.</p>
        </div>`;
    
    setTimeout(() => { window.close(); }, 3000);
}

// Iniciar timer cuando la tienda carga
document.addEventListener('DOMContentLoaded', () => {
    // Solo activar timer cuando se abre desde el bot
    if (fromBot) {
        startInactivityTimer();
    }
});
```

#### Fase B: Timer de Aprobación en el Bot (5 min)

Cuando el carrito llega al bot (items enviados desde tienda o por expiración del timer), el bot muestra el resumen y da **5 minutos** para aprobar.

**4. Modificar deliveryMenuService.ts — agregar timeout de aprobación:**

```typescript
// Cuando se recibe carrito_tienda_:
if (msg.startsWith('carrito_tienda_')) {
    // ... parsear items, cargar en state.cart ...
    
    // Guardar timestamp de cuándo se recibió el carrito
    state.cartReceivedAt = new Date().toISOString();
    
    return showCart(clientKey, state);
}

// Agregar campo a DeliveryConversationState:
interface DeliveryConversationState {
    // ... campos existentes ...
    cartReceivedAt?: string;  // ISO timestamp de cuándo llegó el carrito
}
```

**5. Backend: verificar timeout antes de procesar en view_cart:**

```typescript
function handleViewCart(clientKey, state, msg): DeliveryMenuResponse {
    // Verificar si pasaron más de 5 minutos desde que llegó el carrito
    if (state.cartReceivedAt) {
        const elapsed = Date.now() - new Date(state.cartReceivedAt).getTime();
        if (elapsed > 5 * 60 * 1000) {
            // Timeout: limpiar todo
            state.cart = [];
            state.cartReceivedAt = undefined;
            state.step = 'main_menu';
            conversationStates.set(clientKey, state);
            return { 
                message: '⏰ *Tiempo agotado*\n\nPasaron 5 minutos sin confirmar.\nTu carrito fue vaciado.\n\n' + 
                         txt.mainMenu(state.customerName || '') 
            };
        }
    }
    // ... lógica normal de view_cart ...
}
```

**6. Frontend: countdown de 5 min en chat.html cuando llega carrito:**

```javascript
// chat.html - cuando el bot muestra el carrito (viene de tienda)
// Detectar mensaje de carrito y agregar countdown visual
function startApprovalCountdown() {
    let approvalSeconds = 5 * 60;  // 5 minutos
    
    const countdownDiv = document.createElement('div');
    countdownDiv.className = 'approval-countdown';
    countdownDiv.id = 'approvalCountdown';
    chatContainer.appendChild(countdownDiv);
    
    const interval = setInterval(() => {
        approvalSeconds--;
        const mins = Math.floor(approvalSeconds / 60);
        const secs = approvalSeconds % 60;
        countdownDiv.innerHTML = `
            <span>⏱️ Confirmá en <strong>${mins}:${secs.toString().padStart(2, '0')}</strong> o se vaciará el carrito</span>`;
        
        if (approvalSeconds <= 60) {
            countdownDiv.classList.add('countdown-urgent');
        }
        
        if (approvalSeconds <= 0) {
            clearInterval(interval);
            countdownDiv.innerHTML = '<span>⏰ Tiempo agotado. Carrito vaciado.</span>';
            // Enviar mensaje al bot para triggear cleanup
            socket.emit('send_message', {
                conversationId: conversationId,
                content: 'timeout_carrito'
            });
        }
    }, 1000);
}
```

**7. Bot: manejar timeout_carrito:**

```typescript
// deliveryMenuService.ts - en handleMainMenu o como intercepción global:
if (msg === 'timeout_carrito') {
    state.cart = [];
    state.cartReceivedAt = undefined;
    state.step = 'main_menu';
    conversationStates.set(clientKey, state);
    return {
        message: '⏰ *Sesión expirada*\n\nEl carrito fue vaciado por inactividad.\n\n' +
                 'Escribí *menu* si querés volver a empezar.'
    };
}
```

**8. Escuchar session_expired desde tienda en chat.html:**

```javascript
// chat.html - en BroadcastChannel listener:
orderChannel.onmessage = (event) => {
    if (event.data.type === 'session_expired') {
        addMessage('⏰ La sesión en la tienda expiró por inactividad.', 'system');
        // Notificar al bot
        socket.emit('send_message', {
            conversationId: conversationId,
            content: 'timeout_carrito'
        });
    }
    // ... otros handlers existentes ...
};
```

### Flujo Completo del Timer

```
Cliente abre tienda desde bot
    ↓
⏱️ Timer 15:00 comienza (visible en barra superior)
    ↓
[Cliente navega catálogo, agrega items]
    ↓
¿Necesita más tiempo? → Botón "+ Tiempo" → +5 min, timer reinicia
    ↓
¿Timer llega a 0?
    ├── SIN items en carrito → Vaciar todo, cerrar pestaña, chat inactivo
    └── CON items en carrito → Auto-enviar al bot via BroadcastChannel
                                    ↓
                              Bot muestra carrito
                              ⏱️ Timer 5:00 para aprobar
                                    ↓
                              ¿Aprueba? → Continuar pedido normal
                              ¿No aprueba en 5 min? → Vaciar carrito, cerrar sesión
```

### Archivos a Modificar
1. `chat-platform/public/tienda.html` — barra de timer, lógica 15 min, botón "+ Tiempo", handleTimerExpired
2. `chat-platform/public/chat.html` — countdown 5 min de aprobación, listener session_expired
3. `chat-platform/src/server/services/deliveryMenuService.ts` — `cartReceivedAt`, `timeout_carrito` handler, cleanup
4. `chat-platform/src/server/i18n/delivery.ts` — mensajes de timeout

---

## MIGRACIONES SQL REQUERIDAS

### Migración 1: Estado del Bot (Tarea 3)

```sql
-- database/migrations/add_bot_state_persistence.sql

CREATE TABLE IF NOT EXISTS delivery_bot_states (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    customer_id TEXT,
    customer_name TEXT,
    customer_phone TEXT,
    customer_address TEXT,
    step TEXT DEFAULT 'welcome',
    cart JSONB DEFAULT '[]',
    payment_method TEXT,
    delivery_notes TEXT,
    language TEXT DEFAULT 'es',
    last_active TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bot_states_tenant ON delivery_bot_states(tenant_id);
CREATE INDEX IF NOT EXISTS idx_bot_states_active ON delivery_bot_states(last_active);
```

### Migración 2: Tiempo de Preparación (Tareas 4+5)

```sql
-- database/migrations/add_preparation_time.sql

-- Tiempo de preparación por item del menú
ALTER TABLE menu_items 
ADD COLUMN IF NOT EXISTS prep_time_minutes INTEGER DEFAULT NULL;

-- Timestamps de preparación en orders (cocina)
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS preparing_started_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS estimated_ready_at TIMESTAMPTZ DEFAULT NULL;

-- Timestamps y vinculación bot en delivery_orders
ALTER TABLE delivery_orders
ADD COLUMN IF NOT EXISTS preparing_started_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS estimated_ready_at TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS bot_client_key TEXT DEFAULT NULL;

-- Índice para buscar pedidos por bot_client_key
CREATE INDEX IF NOT EXISTS idx_delivery_orders_bot_key ON delivery_orders(bot_client_key);
```

### Cómo ejecutar las migraciones

Ejecutar en el Supabase SQL Editor:
1. Ir a https://supabase.com/dashboard → proyecto `ovntbxcbegvthijutdmw` → SQL Editor
2. Pegar y ejecutar cada migración

---

## ORDEN DE IMPLEMENTACIÓN

### Fase 1: Fundamentos (hacer primero)
1. **Tarea 3** — Persistencia de Estado (antes de todo, para no perder trabajo)
   - Crear tabla `delivery_bot_states`
   - Implementar `loadStateFromDB` / `saveStateToDB`
   - Frontend: guardar clientId

2. **Tarea 2** — Flag Bot (rápido, mejora inmediata)
   - Formalizar fromBot
   - Botón "Volver al chat" en tienda
   - Persistir carrito tienda en localStorage

### Fase 2: UX (mejora visual grande)
3. **Tarea 1** — Botones Clickeables
   - Crear interfaz en DeliveryMenuResponse
   - Implementar en cada handler
   - CSS y renderizado en chat.html
   - Testear cada flujo

4. **Tarea 6** — Timer de Inactividad en Tienda
   - Barra flotante con countdown 15 min
   - Botón "+ Tiempo" (+5 min)
   - Auto-enviar carrito o cerrar al expirar
   - Countdown 5 min de aprobación en chat

### Fase 3: Notificaciones + Cocina
5. **Tarea 4** — Notificación "Pedido Listo"
   - WebPushService.notifyOrderReadyWeb()
   - Endpoint /api/delivery/notify-ready
   - KitchenPanel trigger
   - Notificación en chat via Socket

6. **Tarea 5** — Sistema de Tiempo de Preparación (Cocina + Cliente)
   - Migración SQL (prep_time, timestamps)
   - KitchenPanel: botón "Empezar", countdown, auto-ready
   - MenuAdmin: campo prep_time
   - Bot: mostrar tiempo estimado
   - **Chat del cliente: countdown visual animado con barra de progreso**
   - Bot: countdown en "Ver mis pedidos"

### Estimación de Esfuerzo
| Tarea | Complejidad | Archivos | Estimado |
|-------|------------|----------|----------|
| T1: Botones | Media-Alta | 4 archivos, +60 buttons | 2-3h |
| T2: Flag Bot | Baja | 1 archivo | 30min |
| T3: Persistencia | Media | 4 archivos + SQL | 1-2h |
| T4: Notif Ready | Media | 5 archivos + SQL | 1-2h |
| T5: Prep Time + Client Countdown | Alta | 9 archivos + SQL | 3-4h |
| T6: Timer Inactividad Tienda | Media | 4 archivos | 1-2h |
| **TOTAL** | | | **~10-14h** |

---

## DEPLOY

Después de cada tarea completada:
```bash
cd /workspaces/Restogomax
git add -A
git commit -m "feat: [descripción de la tarea]"
git push
# Railway auto-deploya desde main
```

Verificar en: `https://botrg.alastecno.com`

---

## DATOS DE REFERENCIA

- **Supabase URL**: https://ovntbxcbegvthijutdmw.supabase.co
- **Supabase Anon Key**: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im92bnRieGNiZWd2dGhpanV0ZG13Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY2MTc4MzMsImV4cCI6MjA4MjE5MzgzM30.yUELCLLE_LnLdRRJUMg9qhtTrfBuDE7bek0rJ-YDj7Y
- **Producción URL**: https://botrg.alastecno.com
- **Repo**: alasexpress25-netizen/Restogomax, branch main
- **7 restaurantes** con slugs: restaurant-del-sur, alas-resto, dgomes, pizza-rap, batata, la-pizza-nostra, pipoca
- **Firebase proyecto**: alaspelu (proyecto central para push)

---

*Documento generado automáticamente tras auditoría completa del código. Listo para iniciar implementación en una sesión nueva.*
