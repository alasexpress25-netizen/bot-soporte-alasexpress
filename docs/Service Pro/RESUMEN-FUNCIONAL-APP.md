# Resumen funcional de la aplicación ServiceProWeb

## 1. Gestión de Turnos y Agenda
- Visualización de turnos por día y semana para administradores y profesionales.
- Alta, edición y cancelación de turnos.
- Filtro especial: solo se muestra el último turno cancelado de cada día para evitar saturación visual.
- Confirmación, inicio y finalización de turnos.
- Asignación de servicios, profesionales y clientes a cada turno.
- Visualización de horarios disponibles y generación automática de slots según duración del servicio y agenda del profesional.

## 2. Panel de Administración
- Panel para gestionar turnos, profesionales, clientes, servicios, caja, suscripciones y configuración general.
- Alta, baja y edición de profesionales, servicios y clientes.
- Visualización de estadísticas de turnos y caja.
- Configuración de horarios de atención y feriados.
- Gestión de suscripciones y planes del negocio.

## 3. Panel del Profesional
- Acceso mediante código único o login.
- Visualización de agenda personal y turnos asignados.
- Confirmación, inicio, finalización y cancelación de turnos propios.
- Estadísticas personales de turnos realizados y pendientes.

## 4. Clientes
- Registro y gestión de clientes.
- Asignación de turnos a clientes existentes o nuevos (walk-in).
- Visualización de datos de contacto y notas.

## 5. Servicios
- Alta, baja y edición de servicios ofrecidos.
- Definición de duración, precio y color para cada servicio.

## 6. Caja y Movimientos
- Registro automático de ingresos al finalizar turnos pagos.
- Visualización y gestión de movimientos de caja.

## 7. Notificaciones y Realtime
- Actualización en tiempo real de turnos y agenda mediante canales de Supabase.
- Notificaciones visuales y toasts para acciones importantes.

## 8. Seguridad y Acceso
- Autenticación de administradores y profesionales.
- Acceso restringido por roles.

## 9. Otros
- Responsive y diseño mobile-first.
- Uso de Tailwind CSS y componentes UI personalizados.
- Integración con AFIP para facturación (si aplica).

---

Este documento es un resumen funcional para referencia de diseño y experiencia de usuario. Si necesitas detalles técnicos o wireframes, avísame.