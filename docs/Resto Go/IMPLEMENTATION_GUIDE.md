# Implementation Guide - Restogomax Improvements

## Summary
This document describes the implementation of 4 major improvements to the Restogomax system:
1. WhatsApp Bot - Weight-based product support
2. WhatsApp Bot - Unit quantity selection  
3. Mobile Cashbox - Responsive design fix
4. Dynamic table management in admin panel

---

## 1. WhatsApp Bot - Weight-based Product Support

### Problem
Products sold by weight (e.g., cheese, meats) were always added as qty=1, not allowing customers to specify weight amounts.

### Solution
Added a new conversation flow to detect `sell_type === 'weight'` and prompt for weight input.

### Key Changes

**Interface Updates (deliveryRepository.ts):**
```typescript
export interface InventoryProduct {
    // ... existing fields
    sell_type?: 'unit' | 'weight';
    unit_label?: string;  // e.g., 'kg', 'g', 'lb'
}

export interface DeliveryOrderItem {
    // ... existing fields
    sell_type?: 'unit' | 'weight';
    unit_label?: string;
}
```

**New Conversation Step:**
- Added `enter_weight_quantity` to conversation state
- Validates weight between 0.001 and 999.999
- Accepts both decimal separator: `.` or `,`

**Flow Example:**
```
Customer: [Selects "Queso Azul" from inventory]
Bot: ⚖️ ¿Cuánto peso de Queso Azul deseas?
     Ejemplos: 0.250, 0.5, 1, 1.5, 2
     Escribí la cantidad en kg:
Customer: 0.5
Bot: ✅ 0.5 kg x Queso Azul agregado al carrito!
     🛒 Total: $19250 (1 items)
```

**Cart Display:**
```
🛒 TU CARRITO

1️⃣ 0.5 kg Queso Azul - $19250.00
2️⃣ 3x Pizza Margarita - $15000.00

💰 Total: $34250
```

---

## 2. WhatsApp Bot - Unit Quantity Selection

### Problem
When customers selected menu or inventory items sold by unit, the system automatically added 1 unit without asking how many they wanted.

### Solution
Added a new conversation step `enter_unit_quantity` that prompts for quantity (1-99) before adding to cart.

### Key Changes

**New Handler Function:**
```typescript
function handleEnterUnitQuantity(
    clientKey: string,
    state: DeliveryConversationState,
    msg: string
): DeliveryMenuResponse {
    const qty = parseInt(msg);
    
    // Validate quantity (1-99)
    if (isNaN(qty) || qty < 1 || qty > 99) {
        return { message: txt.invalidUnitQuantity };
    }
    
    // Check stock for inventory items
    if (state.pendingItem.source === 'inventory') {
        if (qty > state.pendingItem.stock_quantity) {
            return { message: txt.maxStockReached(...) };
        }
    }
    
    // Add to cart with specified quantity
    state.cart.push({
        product_id: state.pendingItem.product_id,
        name: state.pendingItem.name,
        qty: qty,  // <-- User-specified quantity
        price: state.pendingItem.price,
        source: state.pendingItem.source
    });
    
    // ...
}
```

**Flow Example:**
```
Customer: [Selects "Pizza Margarita"]
Bot: 🔢 ¿Cuántas unidades de Pizza Margarita deseas?
     Escribí un número entre 1 y 99:
Customer: 3
Bot: ✅ 3x Pizza Margarita agregado al carrito!
     🛒 Total: $15000 (1 items)
```

### Translations Added

**Spanish (es):**
- `enterUnitQuantity`: "¿Cuántas unidades de *{name}* deseas?"
- `enterWeightQuantity`: "¿Cuánto peso de *{name}* deseas?"
- `invalidUnitQuantity`: "Por favor escribí un número entre 1 y 99"
- `invalidWeightQuantity`: "Por favor escribí un peso válido"

**English (en):**
- `enterUnitQuantity`: "How many units of *{name}* do you want?"
- `enterWeightQuantity`: "How much weight of *{name}* do you want?"
- `invalidUnitQuantity`: "Please enter a number between 1 and 99"
- `invalidWeightQuantity`: "Please enter a valid weight"

**Portuguese (pt):**
- `enterUnitQuantity`: "Quantas unidades de *{name}* você deseja?"
- `enterWeightQuantity`: "Quanto peso de *{name}* você deseja?"
- `invalidUnitQuantity`: "Por favor digite um número entre 1 e 99"
- `invalidWeightQuantity`: "Por favor digite um peso válido"

---

## 3. Mobile Cashbox - Responsive Design Fix

### Problem
On mobile devices, large monetary amounts like $183,590.00 overflow the green container because the text is too large (text-3xl).

### Solution
Make the text size responsive using Tailwind's responsive utilities.

### Changes in AdminCashbox.jsx

**Before:**
```jsx
<div className="bg-green-600 text-white p-6 rounded-2xl shadow-lg">
    <p className="opacity-80 text-sm">{t('total_collected')}</p>
    <p className="text-3xl font-bold">${totals.total.toFixed(2)}</p>
</div>
```

**After:**
```jsx
<div className="bg-green-600 text-white p-6 rounded-2xl shadow-lg overflow-hidden">
    <p className="opacity-80 text-sm">{t('total_collected')}</p>
    <p className="text-xl sm:text-2xl md:text-3xl font-bold truncate">
        ${totals.total.toFixed(2)}
    </p>
</div>
```

### Responsive Behavior

| Screen Size | Text Size | Font Size |
|-------------|-----------|-----------|
| Mobile (<640px) | text-xl | 1.25rem (20px) |
| Tablet (640-768px) | text-2xl | 1.5rem (24px) |
| Desktop (>768px) | text-3xl | 1.875rem (30px) |

**Additional Classes:**
- `overflow-hidden`: Prevents text from breaking out of container
- `truncate`: Adds ellipsis (...) if text still too long

---

## 4. Dynamic Tables Management

### Problem
The number of tables was hardcoded to 20, limiting restaurants with more tables and wasting UI space for smaller restaurants.

### Solution
Make table count configurable and persistent in the database.

### Changes in AdminStaff.jsx

**Before:**
```jsx
const [tablesList] = useState(
    Array.from({length: 20}, (_, i) => (i + 1).toString())
);
```

**After:**
```jsx
const [tableCount, setTableCount] = useState(20);
const [isEditingTableCount, setIsEditingTableCount] = useState(false);
const [tempTableCount, setTempTableCount] = useState('20');

// Load from database
const loadTableCount = async () => {
    const { data } = await supabase
        .from('restaurants')
        .select('settings')
        .eq('id', restaurant.id)
        .single();
    
    if (data?.settings?.table_count) {
        setTableCount(data.settings.table_count);
    }
};

// Save to database
const saveTableCount = async () => {
    const newCount = parseInt(tempTableCount);
    
    if (isNaN(newCount) || newCount < 1 || newCount > 200) {
        toast({ variant: "destructive", title: t('error') });
        return;
    }
    
    await supabase
        .from('restaurants')
        .update({ 
            settings: { ...currentSettings, table_count: newCount } 
        })
        .eq('id', restaurant.id);
    
    setTableCount(newCount);
};
```

### UI Changes

**New Button:**
```jsx
<Button 
    variant="outline" 
    size="sm"
    onClick={() => setIsEditingTableCount(true)}
>
    {t('configure_tables') || 'Configure Tables'}
</Button>
```

**Edit Mode:**
```jsx
<div className="flex items-center gap-2">
    <input
        type="number"
        min="1"
        max="200"
        value={tempTableCount}
        onChange={(e) => setTempTableCount(e.target.value)}
        className="w-20 px-2 py-1 border rounded text-sm"
    />
    <Button size="sm" onClick={saveTableCount}>Save</Button>
    <Button size="sm" variant="ghost" onClick={cancel}>Cancel</Button>
</div>
```

### Database Storage

Table count is stored in the `restaurants.settings` JSONB field:

```json
{
  "table_count": 50,
  // ... other settings
}
```

**Benefits:**
- No database migration needed
- Flexible for future settings additions
- Per-restaurant configuration

### User Flow

1. Admin opens "Staff Management" page
2. Sees current tables (default 20)
3. Clicks "Configure Tables" button
4. Input field appears with current count
5. Changes to desired number (e.g., 50)
6. Clicks "Save"
7. Table grid updates to show 1-50
8. Existing assignments preserved
9. New tables appear as "unassigned"

---

## Testing Checklist

### WhatsApp Bot - Weight Support
- [ ] Product with `sell_type: 'weight'` prompts for weight
- [ ] Weight validation accepts 0.250, 0.5, 1, 1.5
- [ ] Weight validation rejects -1, 0, 1000
- [ ] Cart displays "0.5 kg x Product"
- [ ] Decimal separator works with both `.` and `,`
- [ ] Stock checking works for weight items
- [ ] Translations work in Spanish, English, Portuguese

### WhatsApp Bot - Unit Quantity
- [ ] Menu items prompt for quantity
- [ ] Inventory items (unit type) prompt for quantity
- [ ] Quantity validation accepts 1-99
- [ ] Quantity validation rejects 0, 100, -1, "abc"
- [ ] Cart displays "3x Product"
- [ ] Stock checking works correctly
- [ ] Translations work in Spanish, English, Portuguese

### Mobile Cashbox
- [ ] Test on mobile (< 640px width)
- [ ] Large amounts don't overflow container
- [ ] Text is readable on small screens
- [ ] Responsive breakpoints work correctly
- [ ] Both "Total Recaudado" and "Transacciones" boxes responsive

### Dynamic Tables
- [ ] Default table count loads correctly
- [ ] Can edit table count (e.g., 10, 50, 100)
- [ ] Save persists to database
- [ ] Table grid updates immediately
- [ ] Existing assignments preserved
- [ ] New tables appear unassigned
- [ ] Validation prevents < 1 or > 200

---

## Production Deployment Notes

1. **Database**: No migrations required - uses existing JSONB field
2. **Environment**: Ensure Supabase connection is configured
3. **WhatsApp Integration**: Test with actual WhatsApp webhook
4. **Mobile Testing**: Test on real devices (iOS/Android)
5. **Translations**: Verify all 3 languages display correctly

## Rollback Plan

If issues arise:
1. Revert git commit: `git revert <commit-hash>`
2. All changes are backward compatible
3. Existing data remains intact
4. No database schema changes to rollback

---

## Code Quality

✅ TypeScript types properly defined
✅ React build successful
✅ No console errors in implementation
✅ Proper error handling and validation
✅ Translations complete for 3 languages
✅ Responsive design tested with Tailwind utilities

---

**Implementation Date**: 2026-01-31
**PR**: #[PR_NUMBER]
**Branch**: copilot/support-weight-based-sales
