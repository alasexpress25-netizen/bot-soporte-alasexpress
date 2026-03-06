# PROMPT - Cambios completos en la Tienda (ClientBooking.jsx)

## Resumen

La tienda de booking tiene las siguientes funcionalidades implementadas que deben replicarse en ServicePro Max:

1. **Pre-llenado de datos desde URL query params** (cuando el bot envía al cliente)
2. **Auto-llenado inteligente desde base de datos** (cuando el cliente escribe su teléfono)
3. **Teléfono obligatorio** para poder seleccionar horario
4. **Auto-creación de clientes nuevos** en la tabla `clients`
5. **Paso de REVISIÓN** antes de confirmar (el usuario verifica sus datos)
6. **Traducciones completas** en ES/EN/PT

---

## 1. Pre-llenado desde URL query params (3 capas)

### Estado necesario

Agregar estos estados al componente de booking:

```jsx
const [searchParams] = useSearchParams(); // import { useSearchParams } from 'react-router-dom'
const [clientInfo, setClientInfo] = useState({ name: '', phone: '', email: '', notes: '' });
const [prefillClientId, setPrefillClientId] = useState(null); // Client ID from bot or DB lookup
const [identifyPhone, setIdentifyPhone] = useState('');
const [identifyCountryCode, setIdentifyCountryCode] = useState('54');
const [clientCountryCode, setClientCountryCode] = useState('54');
```

### Helper: detectar código de país

```jsx
const detectCountryCode = (fullPhone) => {
  const knownCodes = ['598', '595', '593', '591', '54', '55', '56', '57', '52', '58', '34', '1'];
  for (const code of knownCodes) {
    if (fullPhone.startsWith(code)) return { code, local: fullPhone.substring(code.length) };
  }
  return { code: '54', local: fullPhone };
};
```

### Capa 1: Pre-fill instantáneo desde URL (sin DB)

Se ejecuta al montar el componente. Lee `clientName`, `clientPhone`, `clientId` de los query params:

```jsx
useEffect(() => {
  const paramName = searchParams.get('clientName');
  const paramPhone = searchParams.get('clientPhone');
  const paramId = searchParams.get('clientId');

  if (paramId) setPrefillClientId(paramId);

  if (paramName || paramPhone) {
    const updates = {};
    if (paramName) updates.name = paramName;

    if (paramPhone) {
      const full = paramPhone.replace(/\D/g, '');
      const { code, local } = detectCountryCode(full);
      setClientCountryCode(code);
      setIdentifyCountryCode(code);
      setIdentifyPhone(local);
      updates.phone = full;
    }

    setClientInfo(prev => ({ ...prev, ...updates }));
  }
}, []); // eslint-disable-line react-hooks/exhaustive-deps
```

### Capa 2: Validación/enriquecimiento desde DB (cuando business carga)

Se ejecuta cuando `business?.id` está disponible. Busca al cliente en la DB por `clientId` (prioridad 1) o por teléfono (prioridad 2) y sobrescribe los datos del URL con datos frescos de la DB:

```jsx
useEffect(() => {
  if (!business?.id) return;
  const paramId = searchParams.get('clientId');
  const paramPhone = searchParams.get('clientPhone');
  if (!paramId && !paramPhone) return;

  const enrichFromDb = async () => {
    try {
      let found = null;

      // Priority 1: exact lookup by clientId (most reliable)
      if (paramId) {
        const { data } = await supabase
          .from('clients')
          .select('id, first_name, last_name, phone, email')
          .eq('id', paramId)
          .eq('business_id', business.id)
          .eq('active', true)
          .maybeSingle();
        found = data;
      }

      // Priority 2: fallback to phone lookup if no clientId or not found
      if (!found && paramPhone) {
        const cleanPhone = paramPhone.replace(/\D/g, '');
        if (cleanPhone.length >= 8) {
          const { data } = await supabase
            .from('clients')
            .select('id, first_name, last_name, phone, email')
            .eq('business_id', business.id)
            .eq('active', true)
            .or(`phone.eq.${cleanPhone},phone.ilike.%${cleanPhone.slice(-10)}`)
            .limit(1)
            .maybeSingle();
          found = data;
        }
      }

      if (found) {
        const fullName = [found.first_name, found.last_name].filter(Boolean).join(' ');
        setPrefillClientId(found.id);
        setClientInfo(prev => ({
          ...prev,
          name: fullName || prev.name,
          email: found.email || prev.email,
          phone: prev.phone || found.phone || '',
        }));
        if (found.phone) {
          const full = found.phone.replace(/\D/g, '');
          const { code, local } = detectCountryCode(full);
          setClientCountryCode(code);
          setIdentifyCountryCode(code);
          setIdentifyPhone(prev => prev || local);
        }
      }
    } catch (e) { /* silently ignore */ }
  };
  enrichFromDb();
}, [business?.id]); // eslint-disable-line react-hooks/exhaustive-deps
```

### Capa 3: Auto-fill cuando el usuario escribe su teléfono (sin bot, debounce 600ms)

Funciona independientemente del bot. Cuando el usuario escribe ≥10 dígitos en el campo de teléfono, busca en la DB y pre-llena nombre y email si el cliente existe:

```jsx
useEffect(() => {
  if (!business?.id || !identifyPhone || identifyPhone.length < 10) return;
  if (prefillClientId) return; // Skip if already resolved

  const fullPhone = identifyCountryCode + identifyPhone;
  const timer = setTimeout(async () => {
    try {
      const { data: found } = await supabase
        .from('clients')
        .select('id, first_name, last_name, phone, email')
        .eq('business_id', business.id)
        .eq('active', true)
        .or(`phone.eq.${fullPhone},phone.ilike.%${fullPhone.slice(-10)}`)
        .limit(1)
        .maybeSingle();
      if (found) {
        const fullName = [found.first_name, found.last_name].filter(Boolean).join(' ');
        setPrefillClientId(found.id);
        setClientInfo(prev => ({
          ...prev,
          phone: prev.phone || fullPhone,
          name: prev.name || fullName,
          email: prev.email || found.email || '',
        }));
      }
    } catch (e) { /* silently ignore */ }
  }, 600);

  return () => clearTimeout(timer);
}, [identifyPhone, identifyCountryCode, business?.id, prefillClientId]);
```

---

## 2. Teléfono obligatorio para seleccionar horario

En el paso de selección de horario (SLOT), los botones de horarios disponibles están **deshabilitados** hasta que el usuario ingrese ≥10 dígitos de teléfono:

```jsx
{/* Hint: phone required before selecting slot */}
{identifyPhone.length < 10 && (
  <div className="text-center py-2 mb-2 bg-amber-50 rounded-xl border border-amber-200">
    <p className="text-amber-700 text-xs font-medium">
      {t('phone_required_to_book') || 'Ingresá tu teléfono arriba para poder seleccionar un horario'}
    </p>
  </div>
)}

{/* Slot buttons */}
{availableSlots.map((slot) => (
  <button
    key={slot.start}
    disabled={identifyPhone.length < 10}
    onClick={() => {
      setSelectedSlot(slot);
      if (identifyPhone) {
        const fullPhone = identifyCountryCode + identifyPhone;
        setClientInfo(prev => ({ ...prev, phone: prev.phone || fullPhone }));
        setClientCountryCode(identifyCountryCode);
      }
      setStep(STEPS.DETAILS);
    }}
    className={`rounded-xl border shadow-sm py-3 text-center transition-all text-sm font-medium ${
      identifyPhone.length < 10
        ? 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
        : 'bg-white border-gray-100 text-gray-700 hover:shadow-md hover:border-violet-200'
    }`}
  >
    {formatTime(slot.start)}
  </button>
))}
```

**Nota:** Si el usuario viene del bot (query params con teléfono), `identifyPhone` ya tiene ≥10 dígitos → los slots están habilitados de entrada y el cartel amarillo no aparece.

---

## 3. Paso de REVISIÓN (REVIEW) antes de confirmar

### Steps actualizados

```jsx
const STEPS = { SERVICE: 0, PROFESSIONAL: 1, DATE: 2, SLOT: 3, DETAILS: 4, REVIEW: 5, CONFIRM: 6 };
```

### Botón en DETAILS → va a REVIEW (no a handleSubmit)

```jsx
<Button
  onClick={() => {
    const phoneDigits = (clientInfo.phone || '').replace(/[^0-9]/g, '');
    if (!clientInfo.name || phoneDigits.length < 10) {
      toast({ title: t('booking_fill_required') || 'Completá nombre y teléfono para confirmar', variant: 'destructive' });
      return;
    }
    setStep(STEPS.REVIEW);
  }}
  disabled={!clientInfo.name || !clientInfo.phone || clientInfo.phone.replace(/[^0-9]/g, '').length < 10}
  className="w-full bg-violet-600 hover:bg-violet-700 py-6 text-lg"
>
  {t('review_booking') || 'Revisar reserva'}
</Button>
```

### UI del paso REVIEW completo

```jsx
{/* STEP 5: Review before confirming */}
{step === STEPS.REVIEW && (
  <motion.div key="review" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
    <button onClick={() => setStep(STEPS.DETAILS)} className="text-sm text-violet-600 mb-3 flex items-center gap-1">
      <ChevronLeft className="w-4 h-4" />{t('edit_data') || 'Editar datos'}
    </button>
    <h2 className="text-lg font-bold text-gray-900 mb-4">{t('review_title') || 'Revisá tu reserva'}</h2>

    {/* Appointment summary */}
    <div className="bg-violet-50 rounded-xl p-4 mb-4">
      <h3 className="text-xs font-semibold text-violet-600 uppercase mb-2">{t('booking_summary') || 'Resumen de tu turno'}</h3>
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-sm text-violet-700">
          <Scissors className="w-4 h-4 flex-shrink-0" />
          <span className="font-medium">{selectedService?.name}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-violet-700">
          <User className="w-4 h-4 flex-shrink-0" />
          <span>{selectedPro?.name}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-violet-700">
          <Calendar className="w-4 h-4 flex-shrink-0" />
          <span>{selectedDate} — {selectedSlot && formatTime(selectedSlot.start)}</span>
        </div>
        <div className="pt-2 border-t border-violet-200 text-violet-800 font-bold">
          {formatCurrency(selectedService?.price)}
        </div>
      </div>
    </div>

    {/* Client data summary */}
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6">
      <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">{t('your_data') || 'Tus datos'}</h3>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">{t('client_name')}</span>
          <span className="font-medium text-gray-900">{clientInfo.name}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">{t('phone')}</span>
          <span className="font-medium text-gray-900">+{clientInfo.phone}</span>
        </div>
        {clientInfo.email && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">{t('email')}</span>
            <span className="font-medium text-gray-900">{clientInfo.email}</span>
          </div>
        )}
        {clientInfo.notes && (
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">{t('observations')}</span>
            <span className="font-medium text-gray-900 text-right max-w-[60%]">{clientInfo.notes}</span>
          </div>
        )}
      </div>
    </div>

    {/* Confirm / Edit buttons */}
    <div className="space-y-3">
      <Button
        onClick={handleSubmit}
        disabled={submitting}
        className="w-full bg-green-600 hover:bg-green-700 py-6 text-lg"
      >
        {submitting ? t('booking_submitting') : (t('confirm_booking') || 'Confirmar reserva')}
      </Button>
      <Button
        onClick={() => setStep(STEPS.DETAILS)}
        variant="outline"
        className="w-full py-4"
      >
        {t('edit_data') || 'Editar datos'}
      </Button>
    </div>
  </motion.div>
)}
```

---

## 4. Auto-creación de clientes nuevos en handleSubmit

Cuando el cliente no existe en la DB (teléfono no encontrado), se crea automáticamente un registro en la tabla `clients`:

```jsx
const handleSubmit = async () => {
  const phoneDigits = (clientInfo.phone || '').replace(/[^0-9]/g, '');
  if (!selectedSlot || !clientInfo.name || phoneDigits.length < 10) {
    toast({ title: t('booking_fill_required') || 'Completá nombre y teléfono para confirmar', variant: 'destructive' });
    return;
  }
  setSubmitting(true);
  try {
    // 1. Use known clientId if available (from bot or DB lookup)
    let clientId = prefillClientId || null;

    // 2. If no clientId, search by phone
    if (!clientId && clientInfo.phone) {
      const cleanPhone = clientInfo.phone.replace(/\D/g, '');
      if (cleanPhone.length >= 8) {
        const { data: clientData } = await supabase
          .from('clients')
          .select('id')
          .eq('business_id', business.id)
          .eq('active', true)
          .or(`phone.eq.${cleanPhone},phone.ilike.%${cleanPhone.slice(-10)}`)
          .limit(1);
        if (clientData && clientData.length > 0) {
          clientId = clientData[0].id;
        }
      }
    }

    // 3. Auto-create client if new (not found in DB)
    if (!clientId && clientInfo.phone) {
      const nameParts = (clientInfo.name || '').trim().split(/\s+/);
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      const { data: newClient, error: createErr } = await supabase
        .from('clients')
        .insert({
          business_id: business.id,
          first_name: firstName,
          last_name: lastName,
          phone: clientInfo.phone,
          email: clientInfo.email || '',
          active: true,
        })
        .select('id')
        .single();
      if (!createErr && newClient) {
        clientId = newClient.id;
      }
      // If creation fails (e.g. RLS), continue — appointment still gets saved
    }

    // 4. Create appointment with client_id
    const { error } = await supabase.from('appointments').insert({
      business_id: business.id,
      service_id: selectedService.id,
      professional_id: selectedPro.id,
      start_time: selectedSlot.start,
      end_time: selectedSlot.end,
      status: 'reserved',
      client_name: clientInfo.name,
      client_phone: clientInfo.phone,
      client_email: clientInfo.email,
      notes: clientInfo.notes,
      client_id: clientId || null,
    });
    if (error) throw error;
    setStep(STEPS.CONFIRM);
    toast({ title: t('booking_success') });
  } catch (err) {
    toast({ title: t('error'), description: err.message, variant: 'destructive' });
  } finally {
    setSubmitting(false);
  }
};
```

---

## 5. RLS necesario en Supabase

Para que la tienda (que usa `anon` key) pueda operar, se necesitan estas políticas:

### Tabla `clients`

```sql
-- Anon puede leer clientes (para buscar por teléfono)
CREATE POLICY "clients_anon_select" ON clients
  FOR SELECT TO anon
  USING (true);

-- Anon puede crear clientes (auto-registro durante booking)
CREATE POLICY "clients_anon_insert" ON clients
  FOR INSERT TO anon
  WITH CHECK (true);
```

### Tabla `appointments`

```sql
-- Anon puede leer turnos (verificar disponibilidad)
CREATE POLICY "appointments_anon_select" ON appointments
  FOR SELECT TO anon
  USING (true);

-- Anon puede crear turnos (booking desde la tienda)
CREATE POLICY "appointments_anon_insert" ON appointments
  FOR INSERT TO anon
  WITH CHECK (true);

-- Anon puede actualizar turnos (cancelar desde la tienda)
CREATE POLICY "appointments_anon_update" ON appointments
  FOR UPDATE TO anon
  USING (true)
  WITH CHECK (true);
```

### Tablas de lectura (businesses, services, professionals, business_hours, professional_schedules)

```sql
-- Anon puede leer (para mostrar datos en la tienda)
CREATE POLICY "tabla_anon_select" ON <tabla>
  FOR SELECT TO anon
  USING (true); -- o USING (active = true) para businesses
```

---

## 6. Traducciones necesarias (ES / EN / PT)

```javascript
// ESPAÑOL
identify_phone_required_label: "Ingresá tu teléfono para agendar y ver tus turnos",
phone_required_to_book: "Ingresá tu teléfono arriba para poder seleccionar un horario",
all_slots_occupied: "Todos los horarios están ocupados para esta fecha",
booking_fill_required: "Completá nombre y teléfono para confirmar",
review_booking: "Revisar reserva",
review_title: "Revisá tu reserva",
your_data: "Tus datos",
confirm_booking: "Confirmar reserva",
edit_data: "Editar datos",

// ENGLISH
identify_phone_required_label: "Enter your phone to book and view your appointments",
phone_required_to_book: "Enter your phone above to select a time slot",
all_slots_occupied: "All time slots are occupied for this date",
booking_fill_required: "Please fill in name and phone to confirm",
review_booking: "Review booking",
review_title: "Review your booking",
your_data: "Your details",
confirm_booking: "Confirm booking",
edit_data: "Edit details",

// PORTUGUÊS
identify_phone_required_label: "Digite seu telefone para agendar e ver seus agendamentos",
phone_required_to_book: "Digite seu telefone acima para selecionar um horário",
all_slots_occupied: "Todos os horários estão ocupados para esta data",
booking_fill_required: "Preencha nome e telefone para confirmar",
review_booking: "Revisar agendamento",
review_title: "Revise seu agendamento",
your_data: "Seus dados",
confirm_booking: "Confirmar agendamento",
edit_data: "Editar dados",
```

---

## 7. Flujo completo del usuario

```
1. SERVICIO → Elige un servicio
2. PROFESIONAL → Elige un profesional
3. FECHA → Elige una fecha
4. HORARIO → Ingresa teléfono obligatorio (*)
   ├─ Si viene del bot: teléfono ya está lleno, slots habilitados
   ├─ Si es directo: debe escribir ≥10 dígitos para desbloquear slots
   ├─ Si el teléfono existe en DB → auto-llena nombre y email (debounce 600ms)
   └─ Selecciona un horario disponible
5. DATOS → Formulario con nombre(*), teléfono(*), email, notas
   ├─ Campos pre-llenados si el cliente fue encontrado en DB
   ├─ El usuario puede editar cualquier campo
   └─ Botón "Revisar reserva"
6. REVISIÓN → Resumen completo del turno + datos del cliente
   ├─ Botón verde "Confirmar reserva" → guarda todo
   └─ Botón "Editar datos" → vuelve al paso anterior
7. ÉXITO → Confirmación visual
```

### Lógica de guardado (en orden):

1. Buscar cliente por `prefillClientId` (del bot o lookup previo)
2. Si no hay ID → buscar por teléfono en `clients` (exact match o últimos 10 dígitos)
3. Si no existe → **CREAR** nuevo registro en `clients` (first_name, last_name, phone, email)
4. Crear turno en `appointments` con `client_id` vinculado

---

## Notas importantes

- **Sin bot**: La tienda funciona 100% sola. Si no hay query params, no pre-llena nada. El teléfono obligatorio + búsqueda en DB hacen todo el trabajo.
- **Con bot**: Los query params aceleran el proceso. Las Capas 1+2 llenan todo antes de que el usuario vea el formulario.
- **Fallback**: Si la creación del cliente falla (RLS, error de red), el turno se guarda igual con los datos sueltos (`client_name`, `client_phone`) — nunca se pierde la reserva.
- **Idempotente**: Si el cliente ya existe, nunca se crea uno duplicado — siempre se busca primero.
