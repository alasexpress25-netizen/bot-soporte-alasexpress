# Cómo configurar AFIP en Resto Go

## Palabras clave
afip, factura, facturación, electrónica, fiscal, ticket, configurar, cuit, certificado, punto de venta

## ¿Para qué sirve?
La integración con AFIP te permite emitir facturas electrónicas (Factura A, B o C) directamente desde Resto Go cada vez que hacés una venta.

## Requisitos previos
- CUIT activo
- Clave fiscal nivel 3 o superior
- Punto de venta autorizado para factura electrónica
- Certificado digital de AFIP

## Pasos para configurar

### Paso 1: Obtener certificado digital de AFIP
1. Ingresá a [afip.gob.ar](https://www.afip.gob.ar) con tu CUIT y clave fiscal
2. Andá a **"Administración de Certificados Digitales"**
3. Creá un nuevo certificado para facturación electrónica
4. Descargá el certificado (.crt) y guardá la clave privada (.key)

### Paso 2: Crear punto de venta
1. En AFIP, andá a **"ABM de Puntos de Venta"**
2. Creá un nuevo punto de venta tipo **"RECE - Factura Electrónica"**
3. Anotá el número de punto de venta asignado

### Paso 3: Configurar en Resto Go
1. Ingresá como **Administrador**
2. Andá a **Configuración** → **Facturación AFIP**
3. Completá:
   - **CUIT**: Tu número de CUIT
   - **Razón Social**: Nombre de tu negocio
   - **Punto de Venta**: El número que te asignó AFIP
   - **Certificado**: Subí el archivo .crt
   - **Clave Privada**: Subí el archivo .key
   - **Condición IVA**: Responsable Inscripto, Monotributista, etc.
4. Guardá los cambios

### Paso 4: Probar facturación
1. Hacé una venta de prueba
2. Al cobrar, seleccioná "Emitir factura"
3. Elegí el tipo de factura (A, B o C)
4. Verificá que la factura se emitió correctamente en AFIP

## Tipos de factura
- **Factura A**: Para clientes que son Responsables Inscriptos
- **Factura B**: Para consumidores finales y monotributistas
- **Factura C**: Si sos monotributista, emitís siempre Factura C

## Problemas comunes

### "Error de autenticación con AFIP"
- Verificá que el certificado no esté vencido
- Asegurate de que la clave privada corresponda al certificado
- Revisá que tu clave fiscal tenga nivel 3

### "Punto de venta no autorizado"
- Verificá en AFIP que el punto de venta esté activo
- El tipo debe ser "RECE - Factura Electrónica"

### "Error de CUIT del receptor"
- Para Factura A, el CUIT del cliente debe ser válido
- Verificá que el CUIT del cliente esté activo en AFIP

## Contacto
- WhatsApp: +54 9 11 3465-9651
- Email: contacto@alastecno.com
