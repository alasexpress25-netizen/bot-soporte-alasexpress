# 💳 Guía de Configuración de MercadoPago para Lavaderos

## ⚠️ IMPORTANTE: Dos opciones de configuración

### Opción A: UN Token para todos (Tu cuenta)
- Todos los pagos van a TU cuenta de MercadoPago
- Vos después transferís a cada lavadero
- Más simple pero requiere gestión manual de pagos

### Opción B: Cada lavadero con SU cuenta (Recomendado)
- Cada lavadero tiene su cuenta de MercadoPago
- Los pagos van directo a cada uno
- Sin intermediarios, más profesional

---

## 📋 Opción B: Configuración por Lavadero (Paso a Paso)

### Paso 1: El lavadero crea su cuenta de MercadoPago

1. Ir a [mercadopago.com.ar](https://www.mercadopago.com.ar) (o .com.mx, .cl, etc según país)
2. Click en **"Creá tu cuenta"**
3. Registrarse con:
   - Email del lavadero
   - CUIT/CUIL del dueño
   - Datos bancarios para retiros

### Paso 2: Verificar identidad (OBLIGATORIO)

1. Ir a **Configuración > Tu negocio > Datos de tu negocio**
2. Completar:
   - Razón social o nombre
   - CUIT/CUIL
   - Rubro: "Servicios de limpieza" o "Lavadero de autos"
3. Subir documentación:
   - DNI frente y dorso
   - Selfie con DNI
4. Esperar verificación (24-48 horas)

⚠️ **Sin verificación no puede recibir pagos mayores a cierto monto**

### Paso 3: Acceder al Panel de Desarrolladores

1. Ir a [mercadopago.com.ar/developers](https://www.mercadopago.com.ar/developers)
2. Iniciar sesión con la cuenta del lavadero
3. Click en **"Tus integraciones"** (menú lateral izquierdo)

### Paso 4: Crear una Aplicación

1. Click en **"Crear aplicación"**
2. Completar:
   - **Nombre**: `Lav-Pro - [Nombre del Lavadero]`
   - **Modelo de negocio**: "Marketplace" o "Pagos online"
   - **¿Qué producto estás integrando?**: "Checkout Pro"
   - **¿Planeas usar Checkout Pro?**: Sí
3. Click en **"Crear aplicación"**

### Paso 5: Obtener Credenciales de PRODUCCIÓN

⚠️ **MUY IMPORTANTE: Usar credenciales de PRODUCCIÓN, no de prueba**

1. En la aplicación creada, ir a **"Credenciales de producción"**
2. Es posible que pida completar requisitos:
   - Aceptar términos y condiciones
   - Verificar email
   - Verificar teléfono
3. Una vez habilitado, verás:
   ```
   Public Key: APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   Access Token: APP_USR-1234567890123456-010115-xxxxxxxxxxxx-123456789
   ```
4. **Copiar el Access Token** (el que empieza con APP_USR-)

### Paso 6: Configurar en Lav-Pro

1. El lavadero inicia sesión en su panel de Lav-Pro
2. Ir a **Integraciones > Pagos Online**
3. Pegar el Access Token
4. Click en **"Guardar configuración"**
5. ¡Listo! Ya puede recibir pagos

---

## 🧪 Para TESTING (Antes de ir a producción)

Si querés probar antes de usar dinero real:

### Credenciales de Prueba
1. En el panel de desarrolladores, ir a **"Credenciales de prueba"**
2. Copiar el Access Token de prueba (empieza con `TEST-`)
3. Usar ese token en Lav-Pro

### Tarjetas de Prueba
Para pagar en modo prueba:

| Tarjeta | Número | CVV | Vencimiento |
|---------|--------|-----|-------------|
| Mastercard (aprobado) | 5031 7557 3453 0604 | 123 | 11/25 |
| Visa (aprobado) | 4509 9535 6623 3704 | 123 | 11/25 |
| Amex (aprobado) | 3711 803032 57522 | 1234 | 11/25 |
| Mastercard (rechazado) | 5031 7557 3453 0604 | 123 | 11/25 (usar DNI: 12345678) |

### Usuarios de Prueba
MercadoPago crea usuarios de prueba automáticamente. Usá cualquier DNI ficticio.

---

## 💰 Comisiones de MercadoPago (Argentina 2024)

| Método de pago | Comisión |
|----------------|----------|
| Tarjeta de crédito | 4.99% + IVA |
| Tarjeta de débito | 2.99% + IVA |
| Dinero en cuenta MP | 4.99% + IVA |
| Transferencia bancaria | 0.80% + IVA |

**Ejemplo**: Cobro de $10.000
- Con tarjeta crédito: Recibe $9.396 (descuenta ~$604)
- Con transferencia: Recibe $9.903 (descuenta ~$97)

---

## 🔧 Webhook (Configuración Automática)

Lav-Pro configura el webhook automáticamente en cada pago. No hace falta configurar nada manualmente en MercadoPago.

El webhook notifica cuando:
- El pago fue aprobado
- El pago fue rechazado
- El pago está pendiente

---

## ❓ Preguntas Frecuentes

### ¿Puedo usar mi cuenta personal de MercadoPago?
Sí, pero es mejor crear una cuenta de negocio para:
- Mejor seguimiento de ventas
- Facturación más clara
- Límites de recepción más altos

### ¿Cuánto tarda en llegar el dinero?
- **Tarjeta de crédito**: Al instante en cuenta MP, retiro a banco en 24-48hs
- **Transferencia**: Al instante

### ¿Qué pasa si un cliente pide reembolso?
El lavadero debe gestionarlo desde su cuenta de MercadoPago:
1. Ir a Actividad > Ventas
2. Buscar la transacción
3. Click en "Devolver dinero"

### ¿Necesito facturar los pagos?
Sí, MercadoPago NO factura por vos. El lavadero debe emitir factura por cada servicio.

---

## 📞 Soporte de MercadoPago

- **Centro de ayuda**: [mercadopago.com.ar/ayuda](https://www.mercadopago.com.ar/ayuda)
- **Teléfono**: 0810-333-6729 (Argentina)
- **Chat**: Disponible desde el panel de MercadoPago

---

## ✅ Checklist de Configuración

- [ ] Lavadero creó cuenta en MercadoPago
- [ ] Verificó identidad (DNI + CUIT)
- [ ] Accedió al panel de desarrolladores
- [ ] Creó aplicación "Lav-Pro"
- [ ] Obtuvo Access Token de PRODUCCIÓN
- [ ] Configuró token en Lav-Pro
- [ ] Hizo pago de prueba (opcional pero recomendado)

## ⚠️ Configuración de País (IMPORTANTE)

Para que MercadoPago funcione correctamente, **configurá el país** en la app:

- **Argentina (AR)**: Moneda ARS, credenciales de MercadoPago Argentina
- **Brasil (BR)**: Moneda BRL, credenciales de Mercado Pago Brasil

**No mezcles credenciales** de distintos países. Las credenciales de Argentina NO funcionan en Brasil y viceversa.
