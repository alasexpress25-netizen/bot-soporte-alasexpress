# Cómo configurar MercadoPago en Resto Go

## Palabras clave
mercadopago, mercado pago, pago, cobrar, configurar, vincular, token, credenciales, cobros, tarjeta

## ¿Para qué sirve?
MercadoPago te permite cobrar a tus clientes con tarjeta de crédito, débito o transferencia directamente desde Resto Go.

## Pasos para configurar

### Paso 1: Crear cuenta en MercadoPago
1. Si no tenés cuenta, registrate en [mercadopago.com.ar](https://www.mercadopago.com.ar)
2. Completá la verificación de identidad
3. Asociá una cuenta bancaria para recibir el dinero

### Paso 2: Obtener credenciales
1. Ingresá a [mercadopago.com.ar/developers](https://www.mercadopago.com.ar/developers)
2. Andá a **"Tus integraciones"** → **"Crear aplicación"**
3. Nombre: "Resto Go" (o el nombre de tu local)
4. Seleccioná **"Pagos online"**
5. Copiá el **Access Token** de producción

### Paso 3: Configurar en Resto Go
1. Ingresá como **Administrador** en Resto Go
2. Andá a **Configuración** → **Pagos**
3. Activá la opción **MercadoPago**
4. Pegá tu **Access Token**
5. Guardá los cambios

### Paso 4: Verificar
1. Hacé un pedido de prueba
2. Seleccioná pagar con MercadoPago
3. Verificá que el cobro aparezca en tu cuenta de MercadoPago

## Problemas comunes

### "El pago fue rechazado"
- Verificá que el Access Token sea el de **producción** (no el de prueba)
- Asegurate de tener la cuenta de MercadoPago verificada

### "No aparece la opción de MercadoPago"
- Verificá que activaste MercadoPago en Configuración → Pagos
- Cerrá sesión y volvé a entrar

### Comisiones
MercadoPago cobra una comisión por cada transacción. Consultá las tarifas vigentes en mercadopago.com.ar

## ⚠️ Configuración de País (IMPORTANTE)

Para que MercadoPago y las suscripciones funcionen correctamente, **configurá el país** en la app:

- **Argentina (AR)**: Moneda ARS, credenciales de MercadoPago Argentina
- **Brasil (BR)**: Moneda BRL, credenciales de Mercado Pago Brasil

**No mezcles credenciales** de distintos países. Las credenciales de Argentina NO funcionan en Brasil y viceversa.

Si cambiás de país, las suscripciones activas pueden necesitar recrearse.

## Contacto
Si tenés problemas configurando MercadoPago, contactanos:
- WhatsApp: +54 9 11 3465-9651
- Email: contacto@alastecno.com
