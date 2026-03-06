# PROMPT: Selector de Método de Pago en Turnos + Edición en Caja

## Objetivo
Implementar la selección de método de pago al completar un turno (appointment) y permitir editar el método de pago de movimientos existentes en la caja registradora. Además, incluir el nombre del cliente en la descripción del movimiento de caja.

---

## 1. Selector de Método de Pago al Completar Turno

### Problema actual
Cuando un turno se marca como "completado", el método de pago se hardcodea a `'cash'` (efectivo) sin dar opción al operador de elegir.

### Solución

#### 1.1 Frontend — AdminAppointments (o componente equivalente de gestión de turnos)

**Agregar constante y estado:**
```jsx
import { Banknote, CreditCard, Smartphone, DollarSign } from 'lucide-react';

const PAYMENT_METHODS = [
  { id: 'cash', icon: Banknote },
  { id: 'card', icon: CreditCard },
  { id: 'transfer', icon: Smartphone },
  { id: 'other', icon: DollarSign },
];

// En el componente, agregar estados:
const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
const [pendingCompleteId, setPendingCompleteId] = useState(null);
const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('cash');
```

**Modificar el botón "Completar":**
En vez de llamar directamente a `handleStatusChange(apt.id, 'completed', 'cash')`, abrir el diálogo:
```jsx
<button onClick={() => {
  setPendingCompleteId(apt.id);
  setSelectedPaymentMethod('cash');
  setPaymentDialogOpen(true);
}} className="p-2 rounded-lg hover:bg-green-50 text-green-600" title="Completar">
  <Check className="w-4 h-4" />
</button>
```

**Agregar el diálogo de selección:**
```jsx
<Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
  <DialogContent className="sm:max-w-sm">
    <DialogHeader>
      <DialogTitle>{t('select_payment_method')}</DialogTitle>
    </DialogHeader>
    <div className="grid grid-cols-2 gap-3 py-4">
      {PAYMENT_METHODS.map(({ id, icon: Icon }) => (
        <button
          key={id}
          onClick={() => setSelectedPaymentMethod(id)}
          className={`py-4 rounded-xl border-2 text-sm font-medium flex flex-col items-center gap-2 transition-all ${
            selectedPaymentMethod === id
              ? 'border-violet-500 bg-violet-50 text-violet-700 shadow-sm'
              : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
          }`}
        >
          <Icon className="w-6 h-6" />
          {t(`payment_${id}`)}
        </button>
      ))}
    </div>
    <DialogFooter>
      <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>Cancelar</Button>
      <Button
        onClick={() => {
          handleStatusChange(pendingCompleteId, 'completed', selectedPaymentMethod);
          setPaymentDialogOpen(false);
          setPendingCompleteId(null);
        }}
        className="bg-green-600 hover:bg-green-700"
      >
        <Check className="w-4 h-4 mr-2" />
        Completar
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

#### 1.2 Backend — Ruta PUT de appointments

Asegurar que el backend recibe y usa `payment_method` del body:

```typescript
// En la lógica de status === 'completed', al crear cash_movement:
await supabaseAdmin.from('cash_movements').insert({
  business_id: req.businessId,
  type: 'income',
  payment_method: req.body.payment_method || 'cash',  // <-- usar el valor del frontend
  amount: data.service.price,
  description: `${data.service.name}${clientName ? ` | ${clientName}` : ''}${profName ? ` | Prof: ${profName}` : ''}`,
  professional_id: data.professional_id,
  appointment_id: data.id,
});
```

**Incluir nombre del cliente en la descripción:**
```typescript
const clientName = data.client
  ? `${data.client.first_name || ''} ${data.client.last_name || ''}`.trim()
  : data.client_name || '';

const profName = data.professional?.name || '';
```

Y aplicar la misma lógica en la ruta `/:id/professional-status` si existe.

---

## 2. Editar Método de Pago en Caja

### Problema actual
Los movimientos de caja solo se pueden crear o eliminar, no se puede editar el método de pago de un movimiento existente.

### Solución

#### 2.1 Backend — Agregar endpoint PATCH en la ruta de cash

```typescript
// PATCH update payment method of a movement
cashRouter.patch('/:id', async (req: AuthRequest, res) => {
  try {
    const { payment_method } = req.body;
    if (!payment_method) {
      return res.status(400).json({ error: 'payment_method is required' });
    }

    const { data, error } = await supabaseAdmin
      .from('cash_movements')
      .update({ payment_method })
      .eq('id', req.params.id)
      .eq('business_id', req.businessId)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
```

#### 2.2 Frontend — AdminCashRegister

**Agregar imports e iconos:**
```jsx
import { Pencil } from 'lucide-react';
```

**Agregar estados:**
```jsx
const [editDialogOpen, setEditDialogOpen] = useState(false);
const [editingMovId, setEditingMovId] = useState(null);
const [editPaymentMethod, setEditPaymentMethod] = useState('cash');
```

**Agregar handler:**
```jsx
const handleEditPayment = async () => {
  if (!editingMovId) return;
  try {
    const { error } = await supabase
      .from('cash_movements')
      .update({ payment_method: editPaymentMethod })
      .eq('id', editingMovId);
    if (error) throw error;
    toast({ title: t('cash.payment_updated') });
    setEditDialogOpen(false);
    setEditingMovId(null);
    fetchData();
  } catch (err) {
    toast({ title: t('common.error'), description: err.message, variant: 'destructive' });
  }
};
```

**Agregar botón de edición en cada fila de movimiento (antes del botón eliminar):**
```jsx
<button
  onClick={() => {
    setEditingMovId(mov.id);
    setEditPaymentMethod(mov.payment_method || 'cash');
    setEditDialogOpen(true);
  }}
  className="p-1.5 rounded-lg hover:bg-violet-50 text-gray-300 hover:text-violet-500"
  title="Editar método de pago"
>
  <Pencil className="w-3.5 h-3.5" />
</button>
```

**Agregar diálogo de edición:**
```jsx
<Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
  <DialogContent className="sm:max-w-sm">
    <DialogHeader>
      <DialogTitle>{t('cash.edit_payment')}</DialogTitle>
    </DialogHeader>
    <div className="grid grid-cols-2 gap-3 py-4">
      {PAYMENT_METHODS.map(({ id, icon: Icon }) => (
        <button
          key={id}
          onClick={() => setEditPaymentMethod(id)}
          className={`py-4 rounded-xl border-2 text-sm font-medium flex flex-col items-center gap-2 transition-all ${
            editPaymentMethod === id
              ? 'border-violet-500 bg-violet-50 text-violet-700 shadow-sm'
              : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
          }`}
        >
          <Icon className="w-6 h-6" />
          {t(`cash.methods.${id}`)}
        </button>
      ))}
    </div>
    <DialogFooter>
      <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancelar</Button>
      <Button onClick={handleEditPayment} className="bg-violet-600 hover:bg-violet-700">Guardar</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

---

## 3. Traducciones Requeridas

Agregar las siguientes claves en todos los idiomas soportados:

### Español (ES)
```javascript
payment_cash: "Efectivo",
payment_transfer: "Transferencia",
payment_card: "Tarjeta",
payment_other: "Otro",
select_payment_method: "Seleccionar método de pago",
"cash.edit_payment": "Editar método de pago",
"cash.payment_updated": "Método de pago actualizado",
```

### Inglés (EN)
```javascript
payment_cash: "Cash",
payment_transfer: "Transfer",
payment_card: "Card",
payment_other: "Other",
select_payment_method: "Select payment method",
"cash.edit_payment": "Edit payment method",
"cash.payment_updated": "Payment method updated",
```

### Portugués (PT)
```javascript
payment_cash: "Dinheiro",
payment_transfer: "Transferência",
payment_card: "Cartão",
payment_other: "Outro",
select_payment_method: "Selecionar método de pagamento",
"cash.edit_payment": "Editar método de pagamento",
"cash.payment_updated": "Método de pagamento atualizado",
```

---

## 4. Formato de descripción en movimientos de caja

Cuando se completa un turno, el movimiento de caja debe registrar:

```
Servicio | Nombre Cliente | Prof: Nombre Profesional
```

Ejemplo: `Corte de pelo | Juan Pérez | Prof: María García`

Si no hay cliente registrado, se usa el `client_name` del appointment (cliente sin cuenta).  
Si no hay ningún nombre, se omite esa parte.

---

## 5. Métodos de pago soportados

| ID | Español | Icono |
|----|---------|-------|
| `cash` | Efectivo | Banknote |
| `card` | Tarjeta | CreditCard |
| `transfer` | Transferencia | Smartphone |
| `other` | Otro | DollarSign |

---

## 6. Flujo completo

1. **Operador marca turno como completado** → se abre diálogo con 4 opciones de método de pago
2. **Selecciona método** → confirma con botón "Completar"
3. **Backend recibe `payment_method`** → crea movimiento de caja con método correcto + nombre del cliente en la descripción
4. **En Caja** → cada movimiento tiene un botón de lápiz (✏️) para cambiar el método de pago post-hoc
5. **Al editar** → se abre el mismo estilo de selector con 4 opciones → Guardar actualiza el movimiento

---

## Notas de implementación

- El componente `PAYMENT_METHODS` debe ser consistente entre AdminAppointments y AdminCashRegister
- Los iconos de Lucide React usados: `Banknote`, `CreditCard`, `Smartphone`, `DollarSign`, `Pencil`
- Los métodos de pago se almacenan como strings en la columna `payment_method` de `cash_movements`
- Si existe la lógica de "turnos pagos" (prepaid), el movimiento de caja NO se crea (se descuenta del paquete)
