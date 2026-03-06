# 🧾 Guía del Usuario — Facturación Electrónica AFIP

> **¿Para quién es esta guía?** Para el administrador del restaurant que quiere habilitar la facturación electrónica desde la app. No se necesitan conocimientos técnicos.

---

## 📋 Antes de empezar

Asegurate de tener lo siguiente:

| Requisito | ¿Dónde lo consigo? |
|-----------|-------------------|
| **CUIT** del contribuyente | Ya lo tenés si estás inscripto en AFIP |
| **Clave Fiscal nivel 3 o superior** | [Portal AFIP](https://auth.afip.gob.ar/contribuyente_/login.xhtml) |
| **Condición frente al IVA** definida | Monotributo, Responsable Inscripto o Exento |
| Acceso al panel de administración de la app | Sección **Configuración → Facturación AFIP** |

---

## 🚀 Paso a Paso

La configuración tiene **5 pasos** guiados. Seguí cada uno en orden.

---

### Paso 1 — Datos Fiscales

En este paso cargás la información de tu negocio.

1. Ingresá tu **CUIT** (11 dígitos, sin guiones).
2. Escribí la **Razón Social** exactamente como aparece en AFIP (ej: "Fede Viajes").
3. Seleccioná tu **Condición frente al IVA**:
   - **Monotributo** → emite Factura C
   - **Responsable Inscripto** → emite Factura A o B
   - **Exento** → emite Factura C
4. Ingresá tu **Domicilio Fiscal** (dirección completa).
5. Hacé clic en **"Guardar y Continuar"**.

> 💡 **Tip:** Si no sabés tu condición IVA, consultala en [AFIP Constancia de Inscripción](https://seti.afip.gob.ar/padron-puc-constancia-internet/ConsultaConstanciaAction.do).

---

### Paso 2 — Certificado Digital (3 sub-pasos)

Este es el paso más importante. AFIP necesita un **certificado digital** para verificar tu identidad. La app lo hace casi todo automático.

#### Sub-paso 2.1 — Generar la Solicitud

1. Hacé clic en **"Generar Solicitud de Certificado"**.
2. Esperá unos segundos. La app genera automáticamente:
   - 🔐 Una **clave privada** (se guarda en la base de datos, no necesitás hacer nada con ella).
   - 📄 Un **archivo de solicitud (.csr)** que necesitás descargar.

> ⚠️ Si ya tenías una clave privada anterior, al generar una nueva **se reemplaza**. Si ya habías creado un certificado con la clave anterior, vas a tener que repetir el proceso.

#### Sub-paso 2.2 — Subir la Solicitud a AFIP

Ahora necesitás subir ese archivo `.csr` al portal de AFIP. Seguí estas instrucciones:

1. **Descargá el archivo .csr** haciendo clic en "Descargar archivo de solicitud (.csr)".

2. **Abrí el portal de AFIP** con tu clave fiscal:
   👉 [https://auth.afip.gob.ar/contribuyente_/login.xhtml](https://auth.afip.gob.ar/contribuyente_/login.xhtml)

3. Buscá el servicio **"Administración de Certificados Digitales"** en tu panel.

   > ❓ **¿No lo encontrás?** Primero tenés que habilitarlo:
   > - Entrá a **"Administrador de Relaciones de Clave Fiscal"**
   > - Buscá **"AFIP" → "Administración de Certificados Digitales"**
   > - Adherite al servicio

4. Dentro de "Administración de Certificados Digitales":
   - Si ya tenés un alias de computadora, podés usarlo.
   - Si no, hacé clic en **"Agregar alias de computadora"**.
   - Poné como nombre: **`restogomax`** (o el que prefieras, es solo un identificador).
   - Hacé clic en **"Crear alias"**.

5. Hacé clic en **"Elegir archivo"** y seleccioná el archivo `.csr` que descargaste.
   - El archivo se llama `solicitud_certificado_TUCUIT.csr`

6. Hacé clic en **"Agregar"** o **"Crear certificado"**.

7. AFIP te va a generar un **archivo .crt** (el certificado). **Descargalo a tu computadora.**

8. **Asociá el certificado al servicio de facturación:**
   - Volvé al panel de AFIP
   - Buscá **"Administrador de Relaciones de Clave Fiscal"**
   - Seleccioná **tu empresa → "WebServices - Testing"** (para probar) o **"WebServices - Producción"** (cuando estés seguro)
   - Buscá el servicio **"wsfe"** (Facturación Electrónica)
   - Asocialo con el alias que creaste (`restogomax`)

9. Volvé a la app y hacé clic en **"Ya lo hice, subir certificado"**.

#### Sub-paso 2.3 — Subir el Certificado a la App

1. Hacé clic en **"Seleccionar archivo"** y elegí el archivo `.crt` que descargaste de AFIP.
2. La app te muestra el estado:
   - ✅ Clave Privada → ya la tenés guardada del sub-paso 2.1
   - ✅ Certificado AFIP → ✅ al subir el .crt
3. Hacé clic en **"Continuar al siguiente paso"**.

> 💡 **¿Ya tenés el certificado y la clave privada de otro lado?** Podés subirlos manualmente: en el sub-paso 2.1, hacé clic en *"¿Ya tenés el certificado y la clave privada? Subilo manualmente"* y cargá ambos archivos (.crt y .key).

---

### Paso 3 — Punto de Venta

Necesitás un punto de venta habilitado para facturación electrónica en AFIP.

1. Si ya tenés uno, poné el **número** en el campo (ej: `1`).
2. Si no tenés, crealo en AFIP:

   **¿Cómo habilitar un punto de venta electrónico?**
   
   a. Entrá a AFIP con clave fiscal nivel 3+
   
   b. Buscá el servicio **"Administración de Puntos de Venta y Domicilios"**
   
   c. Hacé clic en **"Alta de punto de venta"**
   
   d. Elegí el tipo: **"Web Services"**
   
   > ⚠️ **MUY IMPORTANTE:** El tipo debe ser **"Web Services"**, NO "RCEL" ni "CAEA". Si elegís otro tipo, no va a funcionar.
   
   e. Completá los datos (domicilio, etc.) y confirmá
   
   f. Anotá el **número asignado** (ej: 1, 2, 3...)

3. Poné el número en la app y hacé clic en **"Guardar y Continuar"**.

---

### Paso 4 — Test de Homologación

Antes de activar la facturación real, la app genera una **factura de prueba** de $1 en el entorno de testing de AFIP.

1. Hacé clic en **"🧪 Test de Homologación"**.
2. Esperá unos segundos.
3. Si todo está bien, vas a ver:
   - ✅ **CAE** (Código de Autorización Electrónica) 
   - ✅ **Número de comprobante**
   - ✅ **Punto de venta**

4. Si falla, verificá:
   - Que el certificado esté **asociado al servicio "wsfe"** en AFIP
   - Que el certificado sea el correcto (del mismo CUIT)
   - Que el punto de venta sea tipo **"Web Services"**
   - Que la asociación sea en **"WebServices - Testing"** (no producción, para esta prueba)

5. Una vez exitoso, hacé clic en **"Continuar a Producción"**.

> 🔁 **¿Falló?** Podés volver a intentar las veces que necesites. Las facturas de testing no tienen validez fiscal.

---

### Paso 5 — Producción (¡En Vivo!)

Este es el último paso. Acá activás la facturación real.

#### Antes de activar:

1. **Verificá que el certificado esté asociado a "WebServices - Producción"** en AFIP (no solo Testing).
   - Volvé al "Administrador de Relaciones de Clave Fiscal"
   - Buscá **"WebServices - Producción" → "wsfe"**
   - Asociá el alias `restogomax`

2. Revisá el resumen que te muestra la app:
   - CUIT correcto ✅
   - Razón Social correcta ✅
   - Condición IVA correcta ✅
   - Punto de Venta correcto ✅
   - Certificado subido ✅
   - Clave privada guardada ✅

#### Activar:

- Hacé clic en **"Activar Facturación Electrónica"** (botón verde).
- A partir de ese momento, cada venta genera automáticamente una factura electrónica con AFIP.

#### Desactivar (si necesitás):

- Podés hacer clic en **"Desactivar"** en cualquier momento. Las ventas seguirán funcionándose pero sin generar factura electrónica.

---

## 📊 Historial de Facturas

Una vez que la facturación está activa (Paso 5), vas a poder ver:

- **Listado de facturas** emitidas con fecha, CAE, tipo (A/B/C), número, cliente y total
- **Estado**: ✅ Aprobada | ❌ Rechazada | ⚠️ Pendiente
- **Impresión**: hacé clic en el ícono 🖨️ para ver e imprimir una factura
- **Paginación**: 10 facturas por página

---

## ❓ Preguntas Frecuentes

### ¿Qué tipo de factura se emite?
Depende de tu condición IVA:
- **Monotributo** → Factura **C** (tipo 11)
- **Responsable Inscripto** → Factura **B** a consumidores finales (tipo 6), Factura **A** a otros RI (tipo 1)
- **Exento** → Factura **C** (tipo 11)

### ¿Qué pasa si AFIP está caído?
La venta se procesa normalmente. Si AFIP no responde, la factura queda en estado "pendiente" o "error". La venta **no se bloquea**.

### ¿Puedo cambiar el punto de venta después?
Sí, volvé al Paso 3 y cambiá el número. Pero las facturas ya emitidas quedan con el punto de venta anterior.

### ¿Necesito hacer algo cada vez que renuevo el certificado?
Sí. Los certificados de AFIP vencen (generalmente a los 2 años). Cuando venza:
1. Volvé al Paso 2
2. Generá una nueva solicitud
3. Subila a AFIP
4. Descargá el nuevo .crt
5. Subilo a la app

### ¿Puedo probar sin activar facturación real?
¡Sí! El Paso 4 (Test de Homologación) genera facturas en el entorno de testing de AFIP, sin ninguna validez fiscal. Podés probar todas las veces que quieras.

### ¿Qué datos del cliente aparecen en la factura?
Para facturas C (Monotributo/Exento), el cliente figura como **"Consumidor Final"** y el documento como **"99" (Sin identificar)**. Para facturas A, se requiere el CUIT del cliente.

### ¿Puedo volver a un paso anterior?
Sí, hacé clic en los círculos de los pasos en la barra superior para navegar entre pasos.

### ¿Qué es el CAE?
El **Código de Autorización Electrónica** es el número que AFIP asigna a cada factura aprobada. Es lo que valida que la factura es auténtica. Aparece impreso en la factura junto con su fecha de vencimiento.

---

## 🆘 Errores Comunes y Soluciones

| Error | Causa probable | Solución |
|-------|---------------|----------|
| "Certificado no asociado a wsfe" | Falta asociar el alias al servicio | Ir a Relaciones de Clave Fiscal → WebServices → wsfe → asociar alias |
| "CUIT no habilitado" | No tenés habilitado el servicio de facturación | Habilitar "Administración de Certificados Digitales" en AFIP |
| "Punto de venta inválido" | El PV no es tipo "Web Services" | Dar de alta un nuevo PV tipo Web Services |
| "Error de autenticación" | Certificado vencido o incorrecto | Generar nuevo certificado (Paso 2) |
| "Error de red" | AFIP no responde | Intentar nuevamente en unos minutos |
| No aparece "Adm. de Certificados Digitales" | Servicio no habilitado | Adherirlo desde "Administrador de Relaciones de Clave Fiscal" |

---

## 📞 ¿Necesitás ayuda?

Si tenés problemas con la configuración de AFIP que no podés resolver:
- **AFIP Mesa de Ayuda:** 0800-999-2347
- **AFIP Portal:** [https://www.afip.gob.ar](https://www.afip.gob.ar)
- **Horario:** Lunes a Viernes de 8 a 20hs

Para problemas con la app (no con AFIP), contactá al soporte técnico.

---

*Última actualización: Febrero 2026*
