# PROMPT - Pasar datos del cliente del bot a la tienda via URL query params

## Contexto

En el archivo `Bot-text-ServicePro/src/server/services/menuService.ts`, en la función `routeAfterIdentification`, cuando `state.bookingMode === 'self'`, el bot actualmente construye la URL de booking así:

```typescript
const bookingUrl = `${webappUrl}/book/${tenantId}`;
```

Necesito que pase los datos del cliente que ya recopiló como query params en la URL.

## Cambio requerido

Reemplazar el bloque completo de `if (state.bookingMode === 'self')` con esto:

```typescript
if (state.bookingMode === 'self') {
    // El cliente quiere agendarse solo → abrir booking con datos pre-cargados
    state.step = 'main_menu';
    conversationStates.set(clientKey, state);

    const webappUrl = process.env.WEBAPP_URL || 'https://serviceproweb-production.up.railway.app';
    // Construir URL con datos del cliente para pre-llenar el formulario
    const params = new URLSearchParams();
    if (state.clientName) params.set('clientName', state.clientName);
    if (state.clientPhone) params.set('clientPhone', state.clientPhone);
    if (state.clientId) params.set('clientId', state.clientId);
    const queryString = params.toString();
    const bookingUrl = `${webappUrl}/book/${tenantId}${queryString ? '?' + queryString : ''}`;

    return {
        message: txt.selfBooking(bookingUrl)
    };
}
```

## Qué hace

Cuando el usuario elige opción 2 ("agendarme solo"), el bot ya tiene `clientName`, `clientPhone` y `clientId` en el state. Ahora los pasa como query params en la URL de booking, por ejemplo:

```
https://serviceproweb-production.up.railway.app/book/mi-negocio?clientName=Laura+Santillan&clientPhone=541122334455&clientId=abc123
```

## Cambios necesarios en la tienda (ClientBooking.jsx)

### 1. Agregar import de useSearchParams

Cambiar:
```jsx
import { useParams } from 'react-router-dom';
```

Por:
```jsx
import { useParams, useSearchParams } from 'react-router-dom';
```

### 2. Agregar hook useSearchParams

Después de:
```jsx
const { slug } = useParams();
```

Agregar:
```jsx
const [searchParams] = useSearchParams();
```

### 3. Agregar useEffect para pre-llenar datos desde URL

Después de la línea donde se declaran `clientInfo` y `countryCode`:
```jsx
const [clientInfo, setClientInfo] = useState({ name: '', phone: '', email: '', notes: '' });
const [countryCode, setCountryCode] = useState('54');
```

Agregar este bloque:
```jsx
// Pre-fill client data from URL query params (sent by bot or direct link)
useEffect(() => {
  const paramName = searchParams.get('clientName');
  const paramPhone = searchParams.get('clientPhone');
  const paramId = searchParams.get('clientId');

  if (paramName || paramPhone) {
    const updates = {};
    if (paramName) updates.name = paramName;

    if (paramPhone) {
      const full = paramPhone.replace(/\D/g, '');
      const knownCodes = ['598', '595', '593', '591', '54', '55', '56', '57', '52', '58', '34', '1'];
      let detectedCode = '54';
      let phoneNum = full;
      for (const code of knownCodes) {
        if (full.startsWith(code)) {
          detectedCode = code;
          phoneNum = full.substring(code.length);
          break;
        }
      }
      setCountryCode(detectedCode);
      updates.phone = phoneNum;
      // Also set identifyPhone so the slot step can detect own appointments
      setIdentifyPhone(full);
    }

    setClientInfo(prev => ({ ...prev, ...updates }));
  }
}, []); // eslint-disable-line react-hooks/exhaustive-deps
```

### 4. Auto-llenado inteligente desde base de datos (cuando el cliente ingresa teléfono manualmente)

En el handler `onClick` del botón de slot disponible (donde dice `onClick={() => { setSelectedSlot(slot); ...`), después de la parte que hace pre-fill del teléfono, agregar la búsqueda en base de datos:

Cambiar el `onClick` de:
```jsx
onClick={() => {
```
A:
```jsx
onClick={async () => {
```

Y después de `setClientInfo(prev => ({ ...prev, phone: phoneNum }));` agregar:

```jsx
// Smart auto-fill: search client by phone in database
if (business?.id && full.length >= 8) {
  try {
    const { data: found } = await supabase
      .from('clients')
      .select('first_name, last_name, phone, email')
      .eq('business_id', business.id)
      .eq('active', true)
      .ilike('phone', `%${full.slice(-8)}`)
      .limit(1)
      .maybeSingle();
    if (found) {
      const fullName = [found.first_name, found.last_name].filter(Boolean).join(' ');
      setClientInfo(prev => ({
        ...prev,
        phone: phoneNum,
        name: prev.name || fullName,
        email: prev.email || found.email || '',
      }));
    }
  } catch (e) { /* silently ignore lookup errors */ }
}
```

## Notas importantes

- **No cambiar nada más en el flujo.** Solo agregar los query params a la URL existente.
- El marcador `[OPEN_BOOKING:url]` y el template `selfBooking()` siguen funcionando igual porque la regex `.+?` captura la URL completa con params.
- La tienda sigue funcionando perfectamente sola (sin bot) — si no hay query params, simplemente no pre-llena nada.
- El auto-llenado inteligente desde la base de datos funciona SIEMPRE (con o sin bot): cuando el cliente ingresa su teléfono en el paso de identificación y selecciona un horario, la tienda busca automáticamente si ese teléfono ya existe como cliente registrado.
