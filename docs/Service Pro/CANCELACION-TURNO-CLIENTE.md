# PROMPT: Cancelación de turno propio por el cliente en la vista de reserva pública

## Contexto

En la pantalla de reserva pública del cliente (ClientBooking / pantalla donde el cliente selecciona servicio → profesional → fecha → horario → datos → confirmación), los horarios ocupados se muestran tachados y deshabilitados. **Necesito que el cliente pueda identificar y cancelar sus propios turnos** desde esa misma pantalla.

## Requisito funcional

Cuando el cliente llega al paso de **"Seleccionar horario"** (donde se ven los slots disponibles y los ocupados), debe poder:

1. **Identificarse ingresando su número de teléfono** en un campo visible arriba de los horarios.
2. **Ver cuáles turnos ocupados son suyos**: si el teléfono ingresado (mínimo 4 caracteres) coincide con el `client_phone` del appointment que ocupa ese slot, el slot cambia de apariencia visual (de rojo/tachado a violeta/destacado con el texto "Tu turno").
3. **Cancelar su turno**: en los slots identificados como propios aparece un botón "Anular turno" con ícono de papelera. Al presionarlo se muestra una confirmación inline ("Sí, cancelar" + botón X para desistir). Al confirmar, el turno se actualiza a `status: 'cancelled'` en la tabla `appointments` y los slots se recargan automáticamente.
4. **Solo puede cancelar turnos propios** — los turnos de otros clientes siguen mostrándose como ocupados normales sin opción de cancelar.

## Cambios técnicos necesarios

### 1. Query de appointments existentes

En la consulta que obtiene los turnos existentes del profesional para el día seleccionado, agregar los campos `id`, `client_phone` y `client_name` además de `start_time` y `end_time`:

```
.select('id, start_time, end_time, client_phone, client_name')
```

### 2. Slots ocupados con metadata

Cuando se detecta conflicto con un appointment existente, en vez de solo guardar `{ start, end, occupied: true }`, guardar también:

```js
{
  start,
  end,
  occupied: true,
  appointmentId: appt.id,
  clientPhone: appt.client_phone,
  clientName: appt.client_name
}
```

Cambiar `.some()` a `.find()` para obtener el appointment que genera el conflicto.

### 3. Nuevos estados

```js
const [identifyPhone, setIdentifyPhone] = useState('');
const [cancellingId, setCancellingId] = useState(null);
const [showCancelConfirm, setShowCancelConfirm] = useState(null);
```

### 4. Función de normalización de teléfono

```js
const normalizePhone = (p) => (p || '').replace(/[\s\-()\+]/g, '');
```

Se usa para comparar el teléfono ingresado con el del appointment de forma flexible (ignorando espacios, guiones, paréntesis, +).

### 5. Función de cancelación

```js
const handleCancelAppointment = async (appointmentId) => {
  setCancellingId(appointmentId);
  try {
    // UPDATE appointments SET status = 'cancelled' WHERE id = appointmentId
    await supabase
      .from('appointments')
      .update({ status: 'cancelled' })
      .eq('id', appointmentId);
    toast({ title: 'Turno cancelado exitosamente' });
    setShowCancelConfirm(null);
    // Recargar slots (resetear y re-setear la fecha para disparar el useEffect)
    const d = selectedDate;
    setSelectedDate('');
    setTimeout(() => setSelectedDate(d), 50);
  } catch (err) {
    toast({ title: 'Error', description: err.message, variant: 'destructive' });
  } finally {
    setCancellingId(null);
  }
};
```

### 6. UI del paso de horarios

- **Arriba de los slots**: agregar un campo de input con label "Ingresá tu teléfono para ver/cancelar tus turnos" dentro de un recuadro violeta claro (bg-violet-50). Usa ícono de Phone.
- **Slots ocupados**: iterar con lógica condicional:

```js
const isOwn = identifyPhone.length >= 4
  && normalizePhone(slot.clientPhone).includes(normalizePhone(identifyPhone));
```

- **Si es propio (`isOwn = true`)**: mostrar con borde violeta, fondo violeta claro, texto "Tu turno", y botón "Anular turno" con ícono Trash2. Al presionar, mostrar confirmación inline con botón "Sí, cancelar" (rojo) y botón X (gris) para desistir.
- **Si NO es propio**: mostrar como antes (rojo tachado, "Ocupado", cursor-not-allowed).

### 7. Pre-cargar teléfono

Cuando el cliente selecciona un slot disponible para reservar, si ya ingresó teléfono para identificarse, pre-cargar ese valor en el campo phone del formulario de datos del cliente (paso DETAILS).

### 8. Traducciones (ES / EN / PT)

| Key                              | ES                                                  | EN                                                    | PT                                                          |
| -------------------------------- | --------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| `identify_phone_label`           | Ingresá tu teléfono para ver/cancelar tus turnos    | Enter your phone to view/cancel your appointments     | Digite seu telefone para ver/cancelar seus agendamentos     |
| `phone_placeholder`              | Ej: 1122334455                                      | E.g.: 1122334455                                      | Ex: 1122334455                                              |
| `your_appointment`               | Tu turno                                            | Your appointment                                      | Seu agendamento                                             |
| `cancel_my_appointment`          | Anular turno                                        | Cancel appointment                                    | Cancelar agendamento                                        |
| `confirm_cancel`                 | Sí, cancelar                                        | Yes, cancel                                           | Sim, cancelar                                               |
| `appointment_cancelled_success`  | Turno cancelado exitosamente                        | Appointment cancelled successfully                    | Agendamento cancelado com sucesso                           |

### 9. Iconos adicionales necesarios

Agregar `Trash2` y `X` de lucide-react (o equivalente en tu librería de iconos).

## Notas de seguridad

- La cancelación se hace directamente via Supabase client (o tu API equivalente) actualizando `status = 'cancelled'`.
- La "seguridad" es por coincidencia de teléfono — el cliente solo ve la opción de cancelar si el teléfono que ingresó coincide con el guardado en el appointment. No se expone información del turno de otros clientes.
- Si tu app tiene autenticación de clientes, podés reemplazar la verificación por teléfono con la identidad del usuario logueado.
