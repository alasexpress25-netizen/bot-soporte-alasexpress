# Roles y permisos en Resto Go

## Palabras clave
rol, roles, permisos, usuario, administrador, cajero, mozo, cocina, conductor, repartidor, cliente, acceso, crear usuario

## Roles disponibles

### 👑 Administrador
**Acceso completo al sistema.** Puede:
- Gestionar el menú (crear, editar, eliminar productos)
- Administrar mesas y zonas del local
- Crear y gestionar usuarios (mozos, cajeros, cocineros, etc.)
- Configurar MercadoPago, AFIP y otros ajustes
- Ver reportes de ventas y estadísticas
- Gestionar suscripción del local

### 💰 Cajero
**Gestiona cobros y caja.** Puede:
- Acceder con PIN rápido (sin email/contraseña)
- Cobrar pedidos (efectivo, tarjeta, MercadoPago)
- Ver historial de ventas del día
- Hacer cierre de caja
- Emitir facturas (si AFIP está configurado)

### 🍽️ Mozo
**Atiende mesas y toma pedidos.** Puede:
- Ver solo las mesas asignadas a él
- Tomar pedidos por mesa
- Enviar pedidos a cocina
- Cerrar mesa y solicitar cobro
- Ver estado de los pedidos

### 👨‍🍳 Cocina
**Recibe y prepara pedidos.** Puede:
- Ver los pedidos entrantes en tiempo real
- Marcar pedidos como "en preparación"
- Marcar pedidos como "listos"
- Pantalla optimizada para visualización en cocina

### 🚗 Conductor / Repartidor
**Gestiona entregas de delivery.** Puede:
- Ver pedidos asignados para delivery
- Ver dirección y datos del cliente
- Marcar pedido como "en camino"
- Marcar pedido como "entregado"
- Ver ruta en Google Maps

### 📱 Cliente
**Hace pedidos desde la app o web.** Puede:
- Ver el menú del restaurante
- Hacer pedidos para delivery o takeaway
- Elegir método de pago
- Ver estado de su pedido
- Ver historial de pedidos anteriores

## Cómo crear un usuario nuevo

1. Ingresá como **Administrador**
2. Andá a **Usuarios** → **"Agregar usuario"**
3. Completá:
   - Nombre
   - Email (será su login)
   - Contraseña
   - Rol (seleccioná de la lista)
4. Tocá **"Guardar"**
5. El usuario puede ingresar con el email y contraseña

### Acceso especial del Cajero
El cajero puede ingresar con un **PIN de 4 dígitos** en lugar de email y contraseña, ideal para cambios rápidos de turno.

## Cambiar rol de un usuario
1. Andá a **Usuarios**
2. Seleccioná el usuario
3. Cambiá el **Rol** en el desplegable
4. Guardá los cambios

## Contacto
- WhatsApp: +54 9 11 3465-9651
- Email: contacto@alastecno.com
