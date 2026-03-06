# NOTA PARA DESARROLLADORES Y ASISTENTES IA

Este documento y la lógica implementada están diseñados para asegurar que la app funcione correctamente tanto en Brasil como en Argentina, con integración de Mercado Pago para suscripciones y una validación robusta de la configuración regional (país, idioma, moneda, zona horaria).

Puntos clave:
- La app fuerza a todos los usuarios a completar la configuración regional antes de usar cualquier funcionalidad, validando que los campos no sean nulos y usando un flag persistente en la base de datos (`region_config_completed`).
- El frontend consulta este flag tras el login y redirige a la configuración si es necesario.
- La integración de Mercado Pago es dinámica según el país configurado.
- El documento y la lógica son reutilizables en cualquier app similar, solo deben adaptarse los nombres de archivos y rutas si hay diferencias técnicas.

Esta explicación garantiza que cualquier IA o desarrollador que continúe el proyecto entienda el flujo y no dependa de localStorage ni de validaciones superficiales.

- El frontend debe consultar el flag y solo permitir el uso de la app si está en true, evitando depender de localStorage.

### Lógica frontend implementada

- Tras login exitoso, el frontend consulta el endpoint de configuración regional y, si el flag `region_config_completed` es false, redirige automáticamente a la pantalla de configuración y muestra un mensaje explicativo.
- Al guardar la configuración regional, si todos los campos están completos, el frontend llama al endpoint para marcar el flag como true.
- Solo cuando el flag está en true, el usuario puede acceder al resto de la app.
### Implementación de endpoint y rutina de validación

- Se implementó el endpoint GET `/api/business/:businessId/region-config-status` en el backend, que verifica si los campos país, idioma, moneda y zona horaria están completos (no nulos) para un negocio.
- El endpoint responde con `{ valid: true }` si todo está completo, o `{ valid: false, missing: [...] }` si falta algún campo.
- El frontend debe consultar este endpoint al iniciar sesión y, si la configuración está incompleta, redirigir a la pantalla de configuración regional y mostrar un mensaje explicativo.
- Esta rutina debe ejecutarse solo la primera vez (o hasta que la configuración esté completa), usando un flag en localStorage o la base de datos.

### Mejoras de robustez: flag en base de datos

- Se agregó el campo `region_config_completed` a la tabla `businesses` (boolean, default false).
- El endpoint GET ahora también devuelve el valor de este flag.
- Se agregó un endpoint POST `/api/business/:businessId/region-config-complete` que marca el flag como true solo si todos los campos requeridos están completos.
- El frontend debe consultar el flag y solo permitir el uso de la app si está en true, evitando depender de localStorage.
# Propuesta de Incorporación de Sistema de Cobro de Suscripción para Mercado Pago Brasil

## Objetivo

Incorporar un sistema de cobro de suscripción utilizando Mercado Pago Brasil, permitiendo que los usuarios puedan elegir el país desde donde pagarán la suscripción (Argentina o Brasil). El sistema debe detectar el idioma seleccionado (español o portugués) y, opcionalmente, cambiar el tipo de suscripción automáticamente, o bien permitir al usuario seleccionar el país de pago manualmente.

## Requerimientos

1. **Integración con Mercado Pago Brasil**
   - Implementar la API de suscripciones de Mercado Pago Brasil.
   - Mantener la integración actual con Mercado Pago Argentina.
   - Gestionar credenciales y endpoints separados para cada país.

2. **Flujo de Activación de Suscripción (actual)**
   - El sistema NO utiliza el webhook de Mercado Pago para activar la suscripción.
   - La activación se realiza cuando el backend detecta el parámetro `preapproval_id` en la URL (redirección de MP tras el pago exitoso).
   - El endpoint `/api/subscription/activate` actualiza la tabla `businesses` con el tipo de suscripción y la fecha de expiración.
   - Se registra el pago en la tabla `subscription_payments`.
   - El webhook puede usarse solo para sincronización secundaria o cambios de estado, pero no es el flujo principal.

2. **Selección de País para el Pago**
   - Agregar una opción en la UI para que el usuario seleccione el país desde donde pagará la suscripción.
   - Alternativamente, detectar el idioma (español/portugués) y sugerir el país correspondiente, permitiendo al usuario modificar la selección.

3. **Flujo de Suscripción**
   - Al seleccionar Brasil, utilizar la integración de Mercado Pago Brasil para crear y gestionar la suscripción.
   - Al seleccionar Argentina, mantener el flujo actual.
   - Mostrar precios y condiciones según el país seleccionado.

4. **Gestión de Estados y Renovaciones**
   - Sincronizar el estado de la suscripción (activa, cancelada, pendiente) según la respuesta de la API de Mercado Pago correspondiente.
   - Gestionar renovaciones y cancelaciones de acuerdo a la lógica de cada país.

5. **Internacionalización (i18n)**
   - Adaptar textos, mensajes y monedas según el país e idioma seleccionado.

## Consideraciones Técnicas

- Reutilizar la lógica y componentes existentes para Mercado Pago Argentina donde sea posible.
- Crear servicios y rutas específicas para la integración con Mercado Pago Brasil en el backend.
- Asegurar el manejo seguro de credenciales y datos sensibles.
- Documentar el flujo de integración y los endpoints utilizados.

### Hallazgos sobre configuración regional y valores por defecto

- Actualmente, los campos de configuración regional (país, moneda, idioma, zona horaria) tienen valores por defecto (por ejemplo, país: 'AR', moneda: 'ARS', idioma: 'es', zona horaria: 'America/Argentina/Buenos_Aires').
- Esto implica que, si se quiere forzar la configuración obligatoria, se debe validar explícitamente que el usuario haya revisado y confirmado estos campos, ya que el sistema podría considerar un valor por defecto como válido aunque el usuario no lo haya seleccionado manualmente.
- Se recomienda mostrar un modal o pantalla de bienvenida que obligue a guardar la configuración regional la primera vez (o si está incompleta), y registrar un flag en la base de datos o localStorage para evitar que se omita este paso.
- El label del campo país en la configuración regional fue corregido para usar la traducción i18n correspondiente ("País", "Country", etc.) en vez de la key interna.

### Mejora propuesta: valores iniciales nulos y validación obligatoria

- Los selects de país, idioma, moneda y zona horaria deben tener como valor inicial null y mostrar un placeholder como "Seleccione su país".
- El sistema debe impedir guardar la configuración si alguno de estos campos está vacío.
- Se debe crear un endpoint backend que permita verificar si la configuración regional está completa (sin valores nulos) para un negocio.
- Al iniciar sesión, el frontend debe consultar este endpoint y, si la configuración está incompleta, redirigir automáticamente a la pantalla de configuración regional y mostrar un mensaje explicativo.
- Esta rutina debe ejecutarse solo la primera vez (o hasta que la configuración esté completa), usando un flag en localStorage o la base de datos.

### Cambios y archivos a modificar

- **Backend**
   - `backend/src/server/routes/subscription.ts`: Adaptar endpoints para soportar tokens, monedas y lógica de Brasil.
   - Variables de entorno: agregar `MP_ACCESS_TOKEN_BR` y lógica para elegir token según país.
- **Frontend**
   - `src/components/admin/AdminSubscription.jsx`: Confirmar y mantener lógica de selección de plan según país.
   - `src/components/Login.jsx` y `src/components/AdminPanel.jsx`: Asegurar que la activación de suscripción pase el país correcto y refresque el estado.
   - UI: permitir elegir país de pago o sugerirlo según idioma.
- **Base de datos**
   - `subscription_payments`: Registrar correctamente moneda y país en cada pago.

### Seguridad

- Los tokens de Mercado Pago deben mantenerse solo en el backend.
- Validar siempre el preapproval_id recibido y el usuario/negocio asociado.
- Solo actualizar la suscripción si la redirección proviene de Mercado Pago y el pago fue exitoso.

## Sugerencia de UI

- Agregar un selector de país en la pantalla de suscripción.
- Mostrar banderas o nombres de país para mayor claridad.
- Cambiar automáticamente el país sugerido al detectar el idioma, pero permitir la modificación manual.

- Mejorar la experiencia obligando a todos los usuarios (nuevos y actuales) a completar y guardar la configuración regional antes de usar la app, validando que no solo existan valores por defecto sino que el usuario haya confirmado la selección.

- Corregir y mantener los labels de los campos de configuración regional traducidos correctamente según el idioma.

## Próximos Pasos

1. Auditar la integración actual de Mercado Pago Argentina.
2. Investigar la documentación de la API de Mercado Pago Brasil.
3. Diseñar el flujo de selección de país e idioma.
4. Implementar la integración y pruebas.
5. Actualizar la documentación y capacitar a los usuarios.

---

**Notas de la auditoría:**
- El flujo principal de activación de suscripción es mediante la redirección de Mercado Pago con el parámetro `preapproval_id` y no mediante webhook.
- El webhook puede servir para sincronización secundaria o cambios de estado, pero no es crítico para la activación inicial.

---

**Documento generado automáticamente para planificación y desarrollo.**
