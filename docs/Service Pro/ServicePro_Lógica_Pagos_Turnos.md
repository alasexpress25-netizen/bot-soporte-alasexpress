# Especificación de Lógica de Pagos y Turnos para ServicePro

## 1. Reglas de Negocio

### Pagos desde Clientes (Paquetes Adelantados)
- El cliente puede registrar y pagar cualquier cantidad de turnos adelantados (paquetes) desde la sección Clientes.
- No existe restricción por cantidad de turnos pagos pendientes.
- Cada pago adelantado debe asociarse a un profesional seleccionado.
- El pago debe registrarse en la caja (`cash_movements`) con los campos: cliente_id, profesional_id, cantidad, descripción, etc.
- El campo `cantidad` indica cuántos turnos pagos se compran (ej: 5 si es un paquete, 1 si es un pago por turno completado).
- La descripción debe indicar si es “turnos adelantados” o “turno pagado”.

### Pagos desde Caja (Turnos Completados)
- Solo se permite registrar el pago de un turno si:
  1. El turno está en estado "completado".
  2. El cliente no tiene turnos pagos adelantados para ese profesional (la suma de cantidad en caja para ese cliente y profesional es 0).
- Si el cliente tiene turnos pagos adelantados para ese profesional, NO se debe permitir registrar un pago por turno completado hasta que los use.
- El pago debe asociarse al turno completado, al cliente y al profesional.
- Al completar un turno, se descuenta 1 del total de turnos pagos para ese profesional en la tabla de caja (campo cantidad).

### Cálculo de turnos pagos por profesional
- Para saber cuántos turnos pagos tiene un cliente con cada profesional: sumar en `cash_movements` todas las filas con cliente_id y profesional_id, agrupando por profesional, y restando los turnos consumidos (cantidad negativa al consumir).
- El total general es la suma de todos los valores por profesional.

## 2. Cambios en la App

### Sección Clientes
- El formulario de carga de paquete de turnos debe incluir un dropdown para seleccionar el profesional.
- Al guardar, se debe registrar el pago en la caja, asociado al cliente y profesional, sin restricciones por pagos pendientes.
- Mostrar en la UI el detalle de turnos pagos por profesional y el total.

### Sección Caja
- Al intentar registrar un pago manual de turno:
  - Extraer el cliente de la descripción.
  - Verificar que el cliente tenga al menos un turno en estado "completado".
  - Verificar que el cliente no tenga pagos adelantados para ese profesional (suma de cantidad en caja = 0).
  - Si ambas condiciones se cumplen, permitir el registro y asociar el pago al turno completado.
  - Si no, mostrar un mensaje de error y no registrar el pago.
  - Al completar un turno, descontar 1 del campo cantidad en caja para ese profesional y cliente.

### General
- Los pagos adelantados (paquetes) pueden ser ilimitados y siempre se registran desde la sección Clientes.
- Los pagos de turnos individuales solo se permiten si el turno está completado y no hay pagos adelantados para ese profesional.
- El campo `paid_appointments` en clientes puede quedar solo como referencia rápida, pero la fuente de verdad será la tabla de caja.

## 3. Prompt para IA (formato documento)

---

**Prompt para IA: Implementar lógica de pagos y turnos en ServicePro**

1. Permitir registrar pagos adelantados (paquetes) desde la sección Clientes, sin restricción por turnos pagos pendientes. Cada pago debe asociarse a un profesional seleccionado y registrarse en caja (`cash_movements`) con cliente_id, profesional_id y cantidad.
2. En la sección Caja, solo permitir registrar el pago de un turno si el turno está en estado "completado" y el cliente no tiene pagos adelantados para ese profesional (suma de cantidad en caja = 0). Asociar el pago al turno, cliente y profesional.
3. Si el pago es de un paquete (desde Clientes), no aplicar ninguna restricción y permitir múltiples pagos adelantados, registrando la cantidad correspondiente.
4. Si el pago es de un turno individual (desde Caja), bloquear el registro si el cliente tiene pagos adelantados pendientes para ese profesional.
5. Mostrar mensajes claros al usuario cuando no se pueda registrar el pago por las restricciones anteriores.
6. Mantener la trazabilidad de los pagos, asociando siempre el movimiento de caja al cliente y al profesional correspondiente, y usando el campo cantidad para sumar/restar turnos pagos.
7. Al completar un turno, descontar 1 del campo cantidad en caja para ese profesional y cliente.
8. Mostrar en la UI el detalle de turnos pagos por profesional y el total.

---

Este documento resume la lógica y el prompt para que cualquier IA pueda implementar correctamente la gestión de pagos y turnos en la app estándar de ServicePro.

## Turnos Pagos por Profesional: Lógica y UI

### Lógica de Base de Datos
- Los turnos pagos adelantados se registran en la tabla `cash_movements`.
- Cada registro debe tener:
  - `client_id` (cliente)
  - `professional_id` (profesional)
  - `cantidad` (cantidad de turnos pagos disponibles)
  - `description` (debe contener la frase "paquete de turnos pagos" para máxima compatibilidad)
- Al completar un turno, se descuenta 1 de la cantidad del cash_movement más antiguo con cantidad > 0, client_id y professional_id correspondientes, y descripción compatible.
- El sistema ya no usa el campo global `paid_appointments` del cliente para la lógica de consumo, sino el desglose por profesional.

### UI: Detalle de Turnos Pagos por Profesional
- En la ficha del cliente, debajo del encabezado, se muestra un recuadro con el desglose de turnos pagos por profesional.
- Se agrupan y suman todos los cash_movements con cantidad > 0, professional_id válido y descripción compatible.
- Se muestra el nombre del profesional y la cantidad de turnos pagos restantes para cada uno.
- El título del recuadro es traducible (key: `clients.prepaidByProfessional`).
- Ejemplo visual:

  | Profesional      | Turnos restantes |
  |------------------|-----------------|
  | Horacio Toque    | 7               |
  | Jorge Dimitrio   | 2               |

- El campo global "Turnos Pagos" del cliente queda solo como referencia histórica.

### Prompt para desarrolladores
- Al registrar un paquete de turnos pagos, asegúrate de setear correctamente el `professional_id` y la descripción.
- Para compatibilidad, usa siempre la frase "paquete de turnos pagos" en la descripción.
- El consumo de turnos pagos se realiza descontando de los movimientos más antiguos con cantidad > 0, filtrando por cliente y profesional.
- El desglose por profesional debe mostrarse en la UI del cliente, agrupando y sumando por profesional.
- El título del recuadro debe ser traducible usando la key `clients.prepaidByProfessional`.

---

**Esta lógica y UI ya está implementada y validada en ServicePro Max.**