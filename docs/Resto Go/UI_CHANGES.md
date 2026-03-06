# UI Changes - Payment History Item Details

## Visual Guide

### Before (Current Behavior)
```
╔═══════════════════════════════════════════════════════════════════════╗
║ Historial de Caja                                                     ║
╠═══════════════════════════════════════════════════════════════════════╣
║ Hora      │ Nº Mesa    │ Grupo          │ Método      │ Monto        ║
╠═══════════════════════════════════════════════════════════════════════╣
║ 14:30     │ MOSTRADOR  │ Venta Rápida   │ Efectivo    │ $17,817.50   ║
║ 15:45     │ Mesa 5     │ Nadia          │ Tarjeta     │ $25,000.00   ║
║ 16:20     │ Mesa 3     │ Gustavo        │ Efectivo    │ $18,500.00   ║
╚═══════════════════════════════════════════════════════════════════════╝

❌ No detail when clicking
❌ Cannot see what items were sold
```

### After (New Behavior)
```
╔═══════════════════════════════════════════════════════════════════════╗
║ Historial de Caja                                                     ║
╠═══════════════════════════════════════════════════════════════════════╣
║ Hora      │ Nº Mesa    │ Grupo          │ Método      │ Monto        ║
╠═══════════════════════════════════════════════════════════════════════╣
║ ▶ 14:30   │ MOSTRADOR  │ Venta Rápida   │ Efectivo    │ $17,817.50   ║ ← Clickable
╚═══════════════════════════════════════════════════════════════════════╝

Click on row ↓

╔═══════════════════════════════════════════════════════════════════════╗
║ ▼ 14:30   │ MOSTRADOR  │ Venta Rápida   │ Efectivo    │ $17,817.50   ║
╠═══════════════════════════════════════════════════════════════════════╣
║   Items vendidos:                                                     ║
║   0.65 kg × Queso Fresco         $8950.00 c/u        $5,817.50       ║
║   1 unidad × Gaseosa             $12000.00 c/u       $12,000.00      ║
║   ─────────────────────────────────────────────────────────────────  ║
║   Subtotal:                                          $17,817.50       ║
╚═══════════════════════════════════════════════════════════════════════╝

✅ Expandable detail
✅ Shows all items with quantity, unit price, and subtotal
✅ Visual indicator (chevron icon)
```

## Component Breakdown

### 1. Payment Row (Collapsed)
```jsx
<div className="cursor-pointer hover:bg-slate-50">
  <ChevronRight /> 14:30 | MOSTRADOR | Venta Rápida | Efectivo | $17,817.50
</div>
```
- Shows chevron right arrow (▶) when items are available
- Hover effect indicates it's clickable
- Clicking toggles expansion

### 2. Payment Row (Expanded)
```jsx
<div className="cursor-pointer bg-slate-50">
  <ChevronDown /> 14:30 | MOSTRADOR | Venta Rápida | Efectivo | $17,817.50
</div>
<div className="bg-slate-50 border-t">
  Items vendidos:
  - 0.65 kg × Queso Fresco  |  $8950.00 c/u  |  $5,817.50
  - 1 unidad × Gaseosa      |  $12000.00 c/u |  $12,000.00
  ───────────────────────────────────────────────────
  Subtotal: $17,817.50
</div>
```
- Shows chevron down arrow (▼) when expanded
- Displays all items with formatted details
- Shows subtotal at bottom

### 3. Payment Without Items (Backward Compatible)
```jsx
<div className="hover:bg-slate-50">
  14:30 | MOSTRADOR | Cliente | Efectivo | $5,000.00
</div>
```
- No chevron icon (no items available)
- Still displays normally
- Cannot be expanded

## User Interactions

### Expanding a Row
1. User sees payment list
2. Rows with items show a chevron icon (▶)
3. User clicks on any part of the row
4. Row expands showing item details
5. Chevron changes to down (▼)

### Collapsing a Row
1. User clicks on the expanded row again
2. Item details hide
3. Chevron changes back to right (▶)

### Multiple Rows
- Only one row can be expanded at a time
- Clicking a different row collapses the current one
- Clean, focused viewing experience

## Responsive Design

### Desktop View
```
┌─────────────────────────────────────────────────────────────────┐
│ Time  │ Table      │ Group      │ Method      │ Amount          │
├─────────────────────────────────────────────────────────────────┤
│ ▶ 14:30 MOSTRADOR   Venta Rápida  Efectivo     $17,817.50      │
└─────────────────────────────────────────────────────────────────┘
```

### Mobile View (Grid Adapts)
```
┌────────────────────────────────┐
│ ▶ 14:30                        │
│ MOSTRADOR - Venta Rápida       │
│ Efectivo    $17,817.50         │
└────────────────────────────────┘
```

## Styling Details

### Colors & States
- **Normal Row**: `bg-white hover:bg-slate-50`
- **Expanded Row**: `bg-slate-50`
- **Item Details Section**: `bg-slate-50 border-t border-slate-200`
- **Chevron (Collapsed)**: `text-slate-400`
- **Chevron (Expanded)**: `text-blue-500`

### Typography
- **Header**: `font-bold text-slate-700 text-sm`
- **Item Quantity**: `text-slate-600`
- **Item Price**: `font-medium text-slate-700`
- **Item Subtotal**: `font-bold text-slate-900`
- **Payment Subtotal**: `font-bold text-slate-700`

### Spacing
- Item rows: `py-1` (tight spacing)
- Details section: `px-4 py-3`
- Between sections: `space-y-1`

## Example Data Structures

### Quick Sale Payment
```json
{
  "id": "uuid",
  "table_number": "MOSTRADOR",
  "group_name": "Venta Rápida",
  "final_amount": 17817.50,
  "items": [
    {
      "id": "prod-123",
      "name": "Queso Fresco",
      "qty": 0.65,
      "price": 8950.00,
      "source": "inventory",
      "unit_label": "kg",
      "subtotal": 5817.50
    },
    {
      "id": "prod-456",
      "name": "Gaseosa",
      "qty": 1,
      "price": 12000.00,
      "source": "menu",
      "unit_label": "unidad",
      "subtotal": 12000.00
    }
  ]
}
```

### Table Payment
```json
{
  "id": "uuid",
  "table_number": "5",
  "group_name": "Nadia",
  "final_amount": 25000.00,
  "items": [
    {
      "id": "menu-789",
      "name": "Pizza Muzzarella",
      "qty": 2,
      "price": 10000.00,
      "source": "order",
      "unit_label": "unidad",
      "subtotal": 20000.00
    },
    {
      "id": "menu-101",
      "name": "Coca Cola 1.5L",
      "qty": 1,
      "price": 5000.00,
      "source": "order",
      "unit_label": "unidad",
      "subtotal": 5000.00
    }
  ]
}
```

## Internationalization

### Spanish (es)
- **Items vendidos**: "Items vendidos"
- **Subtotal**: "Subtotal"
- **Sin nombre**: "Sin nombre"

### English (en)
- **Items vendidos**: "Sold items"
- **Subtotal**: "Subtotal"
- **Sin nombre**: "No name"

### Portuguese (pt)
- **Items vendidos**: "Itens vendidos"
- **Subtotal**: "Subtotal"
- **Sin nombre**: "Sem nome"

## Edge Cases Handled

✅ **No Items**: Row displays normally without chevron
✅ **Missing Item Name**: Shows "Sin nombre" / "No name" / "Sem nome"
✅ **Zero Quantity**: Item still displays (user error visible)
✅ **Missing Unit Label**: Falls back to "unidad"
✅ **Old Payments**: Works with payments created before migration
✅ **Empty Items Array**: Row displays without chevron
✅ **Mixed Item Sources**: Inventory, menu, and order items all work

## Accessibility

- **Keyboard Navigation**: Row is clickable div (could be enhanced with button role)
- **Visual Feedback**: Hover states and cursor changes
- **Clear Icons**: Chevron direction indicates state
- **Color Contrast**: All text meets WCAG guidelines
