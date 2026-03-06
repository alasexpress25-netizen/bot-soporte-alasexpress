# Prompt: Filtro de turnos cancelados/no_show en vista de agenda

## Contexto
En la app ServicePro, cuando un turno se cancela (ya sea por el bot, por el cliente o por el admin), el registro queda en la base de datos con status `cancelled` o `no_show`. Esto genera que en un mismo día se acumulen múltiples cards de turnos cancelados en la pantalla de agenda, llenando la vista de información innecesaria.

## Requerimiento
Implementar un filtro en el frontend que, de todos los turnos con status `cancelled` o `no_show` de un día, **solo muestre el último** (el más recientemente actualizado). Los turnos con cualquier otro status (reserved, confirmed, in_progress, completed) se muestran todos normalmente sin filtrar.

## Implementación realizada

### Lógica del filtro (useMemo)
Se usa un `useMemo` que recibe el array `appointments` del día y devuelve `filteredAppointments`:

```jsx
import { useState, useEffect, useCallback, useMemo } from 'react';

// Dentro del componente, después de cargar appointments:
const filteredAppointments = useMemo(() => {
  const hiddenStatuses = ['cancelled', 'no_show'];
  const active = appointments.filter(a => !hiddenStatuses.includes(a.status));
  const hidden = appointments.filter(a => hiddenStatuses.includes(a.status));
  if (hidden.length > 0) {
    // Queda solo 1: el más recientemente actualizado
    const latest = hidden.reduce((prev, curr) => {
      const prevTime = new Date(prev.updated_at || prev.created_at || prev.start_time).getTime();
      const currTime = new Date(curr.updated_at || curr.created_at || curr.start_time).getTime();
      return currTime > prevTime ? curr : prev;
    });
    active.push(latest);
  }
  return active.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
}, [appointments]);
```

### Paso a paso de la lógica:
1. **Separar** los turnos en dos grupos: activos (reserved, confirmed, in_progress, completed) y ocultos (cancelled, no_show).
2. **De los ocultos**, quedarse solo con el que tiene `updated_at` más reciente. Se usa `reduce` para comparar fechas. Fallback: si no hay `updated_at`, usa `created_at`, y si tampoco, `start_time`.
3. **Agregar** ese único turno oculto al array de activos.
4. **Ordenar** todo por `start_time` para mantener el orden cronológico.

### Dónde se aplica:
- **AdminAppointments.jsx** — Vista de turnos del administrador
- **ProfessionalPanel.jsx** — Vista de turnos del profesional

### Qué se reemplaza en el render:
En todos los lugares donde antes se usaba `appointments.map(...)`, `appointments.length`, etc., se reemplaza por `filteredAppointments.map(...)`, `filteredAppointments.length`.

### Campos de la tabla `appointments` necesarios:
- `status` — estado del turno (cancelled, no_show, reserved, confirmed, in_progress, completed)
- `updated_at` — timestamp de última modificación (se actualiza automáticamente con trigger de PostgreSQL)
- `created_at` — timestamp de creación
- `start_time` — hora de inicio del turno

### Nota importante sobre cache (Service Worker):
Si la app usa un Service Worker con cache (como `sw.js`), al hacer deploy es necesario **bumpear la versión del cache** (ej: de `servicepro-v2` a `servicepro-v3`) para que el navegador invalide los archivos JS viejos. Sin esto, el usuario seguirá viendo la versión anterior aunque el servidor tenga el código nuevo.

## Resultado
- Si un día tiene 4 turnos cancelados y 2 reservados → se muestran **1 cancelado + 2 reservados** = 3 cards
- Si un día tiene 0 cancelados → se muestran todos los turnos normalmente
- El cancelado que se muestra es siempre el más reciente (último en ser cancelado)
