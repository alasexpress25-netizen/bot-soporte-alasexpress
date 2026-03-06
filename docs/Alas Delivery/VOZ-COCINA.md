# Prompt para agregar sistema de voz TTS a la sección Cocina

Necesito agregar un sistema de voz (Text-to-Speech) a la sección de Cocina de mi app. La app tiene la misma estructura que alas Delivery Max con estos componentes: App.jsx, KitchenPanel.jsx, y el archivo de traducciones en src/lib/translations.js.

## ¿Qué quiero?

1. **Toggle de sonido/voz** — Un botón en el header de la cocina que activa/desactiva la voz. El estado se persiste en localStorage.
2. **Anuncio de nueva comanda** — Cuando llega una nueva comanda (INSERT en realtime de Supabase), si la voz está activada, el sistema dice en voz alta: *"¡Atención cocina! Hay una nueva comanda. Pedido número [número]."*
3. **Dictado de comanda al preparar** — Cuando se presiona el botón "Empezar a preparar" (Preparando), el sistema dicta en voz alta el contenido de la comanda: *"Preparando comanda [delivery/retiro/mesa], pedido número [número]. Cliente: [nombre]. Los items son: [cantidad] [nombre del item], [cantidad] [nombre del item]. ¡Manos a la obra!"*
4. **Hook reutilizable** — Todo el sistema de voz está encapsulado en un hook `useKitchenVoice` que se puede reutilizar en otras secciones de la app.

## Tecnología utilizada

- **Web Speech API** (`SpeechSynthesis`) nativa del navegador — no necesita dependencias externas.
- Preferencia por voces en español (`es-AR`), con fallback a `es-*`, luego `en-*`.
- Rate de 0.85-0.95 para claridad en cocina ruidosa.

## Archivos involucrados:

### 1. CREAR `src/hooks/useKitchenVoice.js`

Custom hook que encapsula toda la lógica de TTS. Exporta:
- `voiceEnabled` (boolean) — estado del toggle
- `toggleVoice()` — alterna el estado
- `announceNewOrder(orderNumber)` — anuncia nueva comanda con número
- `dictateOrder(orderNumber, items, orderInfo)` — dicta los items de la comanda
- `speak(text, options)` — función base de TTS
- `stopSpeaking()` — cancela audio en curso

Internamente:
- Usa `useRef` para mantener la referencia a `SpeechSynthesis` y la voz seleccionada
- Inicializa la voz en un `useEffect`, escuchando `onvoiceschanged`
- Persiste el toggle en `localStorage` con key `kitchen_voice_enabled`
- `announceNewOrder` habla con rate 0.9 y pitch 1.1 (tono de alerta)
- `dictateOrder` construye un texto descriptivo del pedido y lo habla con rate 0.85 (más lento, claro)
- `speak` cancela cualquier audio anterior antes de iniciar uno nuevo

### 2. MODIFICAR `src/components/KitchenPanel.jsx`

**Imports a agregar:**
```jsx
import { useRef } from 'react'; // agregar useRef al import existente de React
import { Volume2, VolumeX } from 'lucide-react'; // agregar a los iconos existentes
import { useKitchenVoice } from '@/hooks/useKitchenVoice';
```

**En el componente KitchenPanel:**
- Invocar el hook: `const { voiceEnabled, toggleVoice, announceNewOrder, dictateOrder, stopSpeaking } = useKitchenVoice();`
- Agregar `useRef` para tracking de IDs previos: `const prevOrderIdsRef = useRef(new Set());`

**En el bloque de realtime subscription (INSERT handler):**
Después de `playNotificationSound()`, agregar:
```jsx
const orderNum = payload.new.table_number || (payload.new.id ? payload.new.id.slice(0, 6).toUpperCase() : '');
announceNewOrder(orderNum);
```

**En el header, antes del botón de logout:**
```jsx
<Button
  variant="ghost"
  onClick={toggleVoice}
  className={`transition-all ${voiceEnabled ? 'text-green-400 hover:text-green-300 bg-green-900/30 hover:bg-green-900/50' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
  title={voiceEnabled ? 'Desactivar voz' : 'Activar voz de cocina'}
>
  {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
</Button>
```

**Pasar `dictateOrder` y `voiceEnabled` como props al OrderCard (solo en vista `todo`):**
```jsx
<OrderCard ... dictateOrder={dictateOrder} voiceEnabled={voiceEnabled} />
```

**En el componente OrderCard:**
- Recibir `dictateOrder` y `voiceEnabled` en las props
- En el onClick del botón "Empezar a preparar", además de llamar a `onStartPreparing`, llamar a:
```jsx
if (dictateOrder) {
  const orderNum = order.table_number || (order.id ? order.id.slice(0, 6).toUpperCase() : '');
  dictateOrder(orderNum, cocinaItems, {
    isDelivery: isDelivery && !isTakeaway,
    isTakeaway,
    customerName: order.customer_name,
  });
}
```

### 3. MODIFICAR `src/lib/translations.js`

Agregar estas keys en las 3 secciones de idioma.

**Español (es):**
```
voice_enabled: "Voz activada",
voice_disabled: "Voz desactivada",
kitchen_voice_toggle: "Activar/Desactivar voz de cocina",
```

**English (en):**
```
voice_enabled: "Voice enabled",
voice_disabled: "Voice disabled",
kitchen_voice_toggle: "Enable/Disable kitchen voice",
```

**Português (pt):**
```
voice_enabled: "Voz ativada",
voice_disabled: "Voz desativada",
kitchen_voice_toggle: "Ativar/Desativar voz da cozinha",
```

## Comportamiento esperado:

1. **Al abrir Cocina por primera vez**: el botón de voz aparece desactivado (icono `VolumeX` gris).
2. **Al activar la voz**: el botón cambia a verde (icono `Volume2`), y el estado se guarda en localStorage.
3. **Cuando llega un nuevo pedido**: suena el sonido de notificación existente + la voz dice *"¡Atención cocina! Hay una nueva comanda. Pedido número [X]."*
4. **Al presionar "Empezar a preparar"**: la voz dicta *"Preparando comanda delivery, pedido número 42. Cliente: Juan. Los items son: 3 empanadas de carne, 2 pizzas muzzarella. ¡Manos a la obra!"*
5. **Si la voz está desactivada**: todo funciona normal sin audio TTS (el sonido de notificación existente sigue funcionando independientemente).

## Notas importantes:

- La Web Speech API es nativa del navegador, NO necesita npm install de ningún paquete
- El hook `useKitchenVoice` es independiente y reutilizable — puede usarse en otros paneles
- La voz siempre cancela cualquier audio anterior antes de reproducir uno nuevo (evita superposición)
- El sonido de notificación existente (`playNotificationSound`) NO se ve afectado por el toggle de voz — funciona independientemente
- El toggle de voz se persiste en `localStorage` con la key `kitchen_voice_enabled`
- Solo las OrderCards en vista "todo" (pendientes/cocinando) reciben las props de voz, las "done" (readonly) no
- Compatibilidad: funciona en Chrome, Edge, Firefox, Safari (desktop y mobile)
