# Consideraciones sobre registro de liquidación/pago mensual

Para asegurar que el sistema pueda marcar si un mes ya fue liquidado/pagado para cada profesional, es necesario registrar este estado en la base de datos.

## Recomendación técnica
- Agregar un campo que indique el estado de liquidación/pago mensual. Existen dos alternativas:
  1. **Agregar un campo en la tabla de liquidaciones/sueldos** (recomendado):
     - Crear una tabla `liquidaciones_profesionales` o similar, donde se registre por profesional, mes y año, el monto liquidado, fecha de pago y estado (`pendiente`, `liquidado`, `pagado`).
     - Permite histórico y múltiples liquidaciones.
  2. **Agregar un campo en la tabla `professionals`**:
     - Solo útil si se requiere un único estado global, pero no permite histórico ni liquidaciones mensuales.

## Sugerencia
- Implementar una tabla de liquidaciones mensuales por profesional, con los siguientes campos mínimos:
  - `id`
  - `professional_id`
  - `mes`
  - `año`
  - `monto_total`
  - `fecha_liquidacion`
  - `estado` (`pendiente`, `liquidado`, `pagado`)
  - (opcional) `recibo_url` o referencia al PDF generado

Esto permitirá mostrar en el frontend si el mes ya fue liquidado/pagado y evitar duplicados.

**Conclusión:** Es mejor registrar el estado de liquidación mensual en una tabla aparte, no en la tabla principal de profesionales, para soportar histórico y múltiples liquidaciones.
# Resumen de implementación y cambios realizados (2026-03-03)

## Backend
- Se creó la migración SQL `migration_add_sueldo_ganancia_profesionales.sql` para agregar los campos `sueldo_basico` y `porcentaje_ganancia_servicio` a la tabla `professionals`.
- Se actualizaron los endpoints de creación y edición de profesionales para aceptar y devolver estos campos.
- Se creó el endpoint `/api/professionals-salaries` que calcula el sueldo real de cada profesional usando los ingresos de caja (`cash_movements`) y el porcentaje configurado, filtrando por mes y año.
- El endpoint devuelve: sueldo básico, % ganancia, ingresos del mes, ganancia por servicio y total a cobrar por profesional, más el total general.

## Frontend (Administrador)
- Se agregaron los campos de sueldo básico y porcentaje de ganancia en el formulario de alta/modificación de profesionales.
- Se muestran estos valores en la card/listado de cada profesional.
- Se creó una nueva solapa "Sueldos" en el panel de administración, donde se visualiza una tabla con todos los profesionales, sus ingresos, ganancia, sueldo básico y total a cobrar, filtrable por mes y año.
- Se corrigieron errores de compilación y se adaptó la UI para no depender de componentes inexistentes.
- Se agregaron las traducciones correspondientes para la nueva solapa.

## Fix de traducciones (2026-03-03)
- Se agregó la clave `"tabs.salaries"` en los 3 idiomas (ES: "Sueldos", EN: "Salaries", PT: "Salários").
- La tab del menú lateral mostraba `tabs.salaries` como texto plano porque faltaba esta clave en el sistema de i18n. 

## DevOps
- Se realizó el build de la app, se copiaron los assets al backend y se hizo commit y push de todos los cambios.

## Estado actual
- Listo para pruebas funcionales y para avanzar con la pantalla del rol profesional.

# Implementación completada (2026-03-03)

## Administrador (COMPLETO)
- Solapa "Sueldos y Liquidaciones" con tabla de todos los profesionales.
- Filtro por profesional (todos o uno específico) y por período (mes/año, incluyendo anteriores).
- Estado de liquidación visible por profesional: pendiente / liquidado / pagado.
- Botón "Liquidar" para registrar la liquidación mensual.
- Botón "Pagado" para marcar como pagado.
- Recibo de sueldo imprimible con datos completos y espacio de firma (Empleador + Profesional en conformidad).
- Tabla `liquidaciones_profesionales` en BD con endpoints CRUD (`/api/professionals-liquidations`).
- Endpoint `/api/professionals-salaries` con soporte de filtro por `professional_id`.

## Profesional (COMPLETO)
- Tab "Mi Sueldo" en el panel profesional (junto a "Agenda").
- Endpoint seguro `/api/professionals-salaries/my-salary` autenticado por `access_code`.
- Cards visuales: sueldo básico, % ganancia, ingresos por servicios, ganancia por servicios.
- Total a cobrar destacado con diseño visual (gradiente violeta).
- Estado de liquidación visible (pendiente/liquidado/pagado).
- Selector de mes/año para consultar períodos anteriores.
- Detalle de servicios realizados en el mes con fecha y monto.


# Auditoría sobre impresión de recibo de sueldo y liquidación por el administrador

## Objetivo
Permitir que el administrador pueda generar, imprimir y registrar la liquidación/recibo de sueldo de cada profesional, incluyendo un sector para la firma de conformidad del profesional.

## Cambios y mejoras sugeridas
2. **Filtros avanzados en la UI de liquidaciones (Administrador)**
  - Permitir filtrar el listado de liquidaciones por período (mes y año) y por profesional.
  - Opción para mostrar todas las liquidaciones de todos los profesionales, o filtrar por uno o varios profesionales específicos.
  - El administrador podrá seleccionar un período y/o profesional desde la interfaz para ver el detalle correspondiente.
  - Esto facilita auditoría, control histórico y gestión de pagos individuales o masivos.

1. **Sector/botón de liquidación en el panel de administración**
  - Agregar un botón o sección en la solapa de sueldos para generar la liquidación/recibo de sueldo de cada profesional.
  - El recibo debe contener: datos del profesional, período liquidado, sueldo básico, ingresos por servicios, porcentaje aplicado, total a cobrar, fecha de pago y un espacio para la firma del profesional en conformidad.
  - Opción de imprimir el recibo o exportarlo en PDF.
  - Registrar en el sistema la fecha y monto de la liquidación/pago realizado (opcional: marcar como pagado).

2. **Flujo recomendado**
  - Completar y validar toda la funcionalidad del sector administrador (cálculo, visualización, generación e impresión de recibos/liquidaciones, registro de pagos) antes de avanzar con la pantalla del rol profesional.
  - Una vez consolidada la parte administrativa, avanzar con la vista del profesional para consulta y descarga de sus recibos/liquidaciones.

## Roadmap de trabajo (administrador)
0. Implementar filtros de período (mes/año) y profesional en la UI de liquidaciones.
1. Agregar botón/sección de liquidación en la solapa de sueldos.
2. Generar recibo de sueldo con todos los datos y espacio de firma.
3. Opción de imprimir/exportar PDF.
4. Registrar pago y fecha en el sistema (opcional: marcar como pagado).
5. Pruebas funcionales y de permisos.
6. Documentar el flujo y comunicar a los usuarios.

## Consideraciones UX/UI
- El recibo debe ser claro, profesional y contener todos los datos relevantes.
- El espacio de firma debe estar bien visible para la conformidad del profesional.
- Mensajes claros sobre el estado de la liquidación (pendiente/pagada).

---

**Recomendación:** Priorizar la finalización de la parte administrativa (generación, impresión y registro de liquidaciones) antes de avanzar con la pantalla del profesional, para asegurar un flujo robusto y validado.

# Auditoría y roadmap para la pantalla del rol profesional

## Objetivo
Permitir que cada profesional pueda ver su liquidación mensual: sueldo básico, ingresos por servicios, porcentaje de ganancia aplicado, total a cobrar y desglose de servicios realizados.

## Cambios y mejoras sugeridas

1. **Nueva pantalla/solapa en el panel profesional**
  - Accesible solo para el rol profesional.
  - Mostrar el sueldo del mes actual (y selector de mes/año para ver meses anteriores).
  - Desglose:
    - Sueldo básico
    - Ingresos por servicios realizados (sumados desde caja/cash_movements)
    - Porcentaje de ganancia aplicado
    - Ganancia por servicios
    - Total a cobrar
    - Listado de servicios/turnos realizados en el mes (opcional, para mayor transparencia)

2. **Backend**
  - Endpoint para que el profesional consulte su liquidación mensual (puede ser el mismo de sueldos, filtrando por user_id/professional_id autenticado).
  - Seguridad: solo puede ver su propia información.

3. **Frontend**
  - Nueva vista o solapa en el panel profesional.
  - Mostrar los datos de liquidación de forma clara y visual (tarjetas, tabla, resumen).
  - Permitir seleccionar mes/año.
  - Opción de exportar o imprimir su liquidación (opcional).

4. **UX/UI**
  - Mensajes claros si no hay datos para el período.
  - Indicadores visuales de cobros pendientes o pagados (si aplica en el sistema).

## Roadmap de trabajo
1. Definir endpoint seguro para liquidación individual del profesional.
2. Crear nueva pantalla/solapa en el panel profesional.
3. Mostrar resumen y desglose de liquidación mensual.
4. Agregar selector de mes/año.
5. (Opcional) Listar servicios/turnos realizados.
6. (Opcional) Exportar/Imprimir liquidación.
7. Pruebas funcionales y de permisos.
- Todo lo implementado está en producción y versionado en el repositorio.
- Listo para pruebas funcionales y para avanzar con la pantalla del rol profesional.
# Auditoría para la Incorporación de Porcentaje de Ganancia y Sueldo Básico en Profesionales
# Descubrimientos sobre la estructura actual

### Tabla y modelo de profesionales

**Base de datos (migration.sql):**
- id, business_id, user_id, name, email, phone, address, specialties, avatar_url, access_code, active, created_at, updated_at

**Modelo backend (Professional):**
- id, tenantId, name, email, phone, avatarUrl, specialties, workingHours, active

Actualmente, la tabla y el modelo no incluyen los campos de porcentaje de ganancia ni sueldo básico. Será necesario agregarlos en ambos lugares y propagar los cambios a los formularios y vistas correspondientes.

# Detalle de la implementación

## Backend

1. **Base de datos**
  - Crear una migración SQL para agregar los campos `porcentaje_ganancia_servicio` (decimal) y `sueldo_basico` (decimal) a la tabla `professionals`.
  - Definir valores por defecto (ejemplo: 0) y restricciones (no negativos, rango lógico).

2. **Modelos y DTOs**
  - Actualizar el modelo Professional y los DTOs para incluir los nuevos campos.
  - Adaptar los servicios y repositorios para manejar estos campos en operaciones CRUD.

3. **Endpoints**
  - Modificar los endpoints de creación y edición de profesionales para aceptar y devolver los nuevos campos.
  - Crear un endpoint para calcular y devolver el sueldo del profesional (para el profesional y para el administrador).
  - Crear un endpoint para obtener el listado de sueldos de todos los profesionales (para el administrador).

4. **Lógica de cálculo**
  - Implementar la lógica: si sueldo básico = 0, sueldo = ganancia por servicio; si ganancia por servicio = 0, sueldo = sueldo básico; si ambos > 0, sueldo = sueldo básico + ganancia por servicio.

5. **Permisos**
  - Asegurar que solo el administrador pueda editar los campos de sueldo básico y porcentaje de ganancia.
  - El profesional solo puede visualizar su información.

6. **Pruebas**
  - Agregar tests unitarios y de integración para la lógica de cálculo y los nuevos endpoints.

## Frontend

1. **Formularios de alta/edición de profesionales**
  - Agregar campos para sueldo básico y porcentaje de ganancia en los formularios correspondientes.
  - Validar los valores ingresados (no negativos, rango lógico).

2. **Pantalla para profesionales**
  - Crear una nueva pantalla/ventana donde el profesional pueda ver su sueldo del mes, con detalle de sueldo básico, ganancia por servicio y total.

3. **Pantalla para administrador**
  - Crear una nueva solapa en la sección de profesionales donde el administrador vea el listado de todos los profesionales, mostrando sueldo básico, ganancia por servicio, total a cobrar y un total general.

4. **Consumo de nuevos endpoints**
  - Adaptar el frontend para consumir los nuevos endpoints de cálculo y listado de sueldos.

5. **Pruebas de UI**
  - Agregar tests de UI para las nuevas pantallas y formularios.

## Resumen de pasos
1. Crear migración SQL.
2. Actualizar modelos y endpoints backend.
3. Actualizar formularios y vistas frontend.
4. Implementar lógica de cálculo y endpoints.
5. Pruebas y validaciones.
6. Actualizar documentación y comunicar cambios.

## Resumen de la Funcionalidad Solicitada

Se requiere agregar en la aplicación la gestión de la remuneración de los profesionales, incorporando:
- Un campo nuevo en la entidad "profesionales" para el porcentaje de ganancia por servicio.
- Un campo nuevo en la entidad "profesionales" para el sueldo básico.
- Lógica para calcular el sueldo del profesional: sueldo básico + ganancia por servicio. Si alguno es 0, se toma solo el otro.
- Una nueva pantalla/ventana para el rol profesional donde pueda ver cuánto cobrará ese mes.
- Una nueva solapa en la sección de profesionales dentro del administrador, donde el administrador pueda ver el valor a cobrar de todos los profesionales, con un total general y en formato de listado.

## Auditoría y Consideraciones Técnicas

### 1. Modelado de Datos
- **Agregar campos en la base de datos**:
  - `porcentaje_ganancia_servicio` (decimal, porcentaje, por profesional)
  - `sueldo_basico` (decimal, monto fijo, por profesional)
- **Migraciones**: Crear migración SQL para agregar estos campos en la tabla de profesionales.
- **Validaciones**: Definir valores mínimos y máximos, y si pueden ser nulos o deben tener un valor por defecto (ej: 0).

### 2. Backend/API
- **Actualizar modelos y DTOs**: Incluir los nuevos campos en los modelos de datos y en los endpoints de creación/edición de profesionales.
- **Endpoints nuevos**:
  - Endpoint para obtener el cálculo del sueldo del profesional (para el profesional y para el administrador).
  - Endpoint para obtener el listado de sueldos de todos los profesionales (para el administrador).
- **Lógica de cálculo**:
  - Si sueldo básico = 0, sueldo = ganancia por servicio.
  - Si ganancia por servicio = 0, sueldo = sueldo básico.
  - Si ambos > 0, sueldo = sueldo básico + ganancia por servicio.

### 3. Frontend
- **Pantalla para profesionales**:
  - Nueva ventana/pantalla donde el profesional vea su sueldo del mes (detalle: sueldo básico, ganancia por servicio, total).
- **Pantalla para administrador**:
  - Nueva solapa en "profesionales" con listado de todos los profesionales, mostrando sueldo básico, ganancia por servicio, total a cobrar y un total general.
- **Formularios**:
  - Actualizar formularios de alta/edición de profesionales para incluir los nuevos campos.

### 4. Seguridad y Permisos
- **Roles**:
  - Solo el administrador puede editar los campos de sueldo básico y porcentaje de ganancia.
  - El profesional solo puede visualizar su información.

### 5. Pruebas y Validaciones
- **Test unitarios y de integración** para la lógica de cálculo.
- **Test de UI** para las nuevas pantallas y formularios.

### 6. Documentación y Comunicación
- **Actualizar documentación técnica y de usuario**.
- **Comunicar a los usuarios sobre la nueva funcionalidad**.

## Tareas a Implementar (Roadmap)
1. Crear migración para nuevos campos en la base de datos.
2. Actualizar modelos y endpoints en backend.
3. Actualizar formularios de alta/edición de profesionales.
4. Implementar lógica de cálculo de sueldo.
5. Crear pantalla para profesionales (visualización de sueldo).
6. Crear solapa para administrador (listado y total general).
7. Pruebas y validaciones.
8. Actualizar documentación.

---

Este documento sirve como auditoría y guía para la implementación progresiva de la funcionalidad solicitada.

---

# PROMPT PARA INCORPORAR SUELDOS Y LIQUIDACIONES EN OTRA APP

Copiá todo lo que está debajo de esta línea y pegalo en el chat de tu otra app:

---

## PROMPT: Implementar sistema completo de Sueldos y Liquidaciones de Profesionales

Necesito implementar un sistema completo de gestión de sueldos y liquidaciones de profesionales. La app usa React + Vite + TailwindCSS en el frontend, Node.js/Express + Supabase en el backend, y traducciones i18n con sistema propio (función `t()`). Seguí estas especificaciones EXACTAS:

### 1. MIGRACIÓN SQL (ejecutar en Supabase SQL Editor)

```sql
-- Agregar campos de sueldo a la tabla professionals
ALTER TABLE professionals
  ADD COLUMN IF NOT EXISTS sueldo_basico DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS porcentaje_ganancia_servicio DECIMAL(5,2) NOT NULL DEFAULT 0;

-- Crear tabla liquidaciones_profesionales
CREATE TABLE IF NOT EXISTS liquidaciones_profesionales (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  professional_id UUID NOT NULL REFERENCES professionals(id) ON DELETE CASCADE,
  mes INTEGER NOT NULL CHECK (mes >= 1 AND mes <= 12),
  anio INTEGER NOT NULL CHECK (anio >= 2020),
  monto_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  sueldo_basico DECIMAL(12,2) NOT NULL DEFAULT 0,
  ganancia_servicios DECIMAL(12,2) NOT NULL DEFAULT 0,
  ingresos_servicios DECIMAL(12,2) NOT NULL DEFAULT 0,
  porcentaje_aplicado DECIMAL(5,2) NOT NULL DEFAULT 0,
  fecha_liquidacion TIMESTAMPTZ DEFAULT NOW(),
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'liquidado', 'pagado')),
  recibo_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(business_id, professional_id, mes, anio)
);

CREATE INDEX IF NOT EXISTS idx_liquidaciones_business ON liquidaciones_profesionales(business_id);
CREATE INDEX IF NOT EXISTS idx_liquidaciones_professional ON liquidaciones_profesionales(professional_id);
CREATE INDEX IF NOT EXISTS idx_liquidaciones_periodo ON liquidaciones_profesionales(anio, mes);

CREATE TRIGGER set_updated_at_liquidaciones
  BEFORE UPDATE ON liquidaciones_profesionales
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE liquidaciones_profesionales ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Business owners can manage their liquidaciones"
  ON liquidaciones_profesionales FOR ALL
  USING (business_id IN (SELECT id FROM businesses WHERE owner_id = auth.uid()));

CREATE POLICY "Professionals can view their own liquidaciones"
  ON liquidaciones_profesionales FOR SELECT
  USING (professional_id IN (SELECT id FROM professionals WHERE user_id = auth.uid()));
```

### 2. BACKEND - Crear archivo `routes/salaries.ts`

Registrar en index.ts: `app.use('/api/professionals-salaries', salariesRouter);`

Endpoints requeridos:

**GET `/my-salary`** (SIN authMiddleware, antes del middleware, autenticación por access_code):
- Recibe `?access_code=XXX&month=3&year=2026`
- Busca profesional por access_code
- Calcula ingresos del mes desde `cash_movements` (type=income, filtrado por professional_id y rango de fechas)
- Fallback: si no hay cash_movements, usa `appointments` con status=completed y el precio del servicio asociado
- Calcula: `gananciaServicios = ingresosServicios * (porcentaje / 100)`, `totalCobrar = sueldoBasico + gananciaServicios`
- Consulta estado de liquidación desde `liquidaciones_profesionales` (con try/catch por si no existe la tabla)
- Devuelve: `{ month, year, professional_id, name, sueldo_basico, porcentaje_ganancia, ingresos_servicios, ganancia_servicios, total_cobrar, cantidad_servicios, estado_liquidacion, servicios_detalle[] }`

**GET `/`** (con authMiddleware, requireRole('owner')):
- Recibe `?month=3&year=2026&professional_id=UUID` (professional_id opcional)
- Obtiene TODOS los profesionales del business con `select('*')` (no listar columnas específicas para evitar crashes si faltan)
- Obtiene cash_movements del período para todos los profesionales de una vez
- Obtiene appointments completed como fallback
- Obtiene liquidaciones del período
- Para cada profesional calcula: ingresosServicios, gananciaServicios, totalCobrar, cantidad, detalle
- IMPORTANTE: cada query en try/catch separado, si falla una no rompe las demás
- Devuelve: `{ month, year, salaries: [...], total_general }`
- En caso de error fatal, devolver `{ salaries: [], total_general: 0 }` (nunca 500)

**POST `/liquidaciones`** (owner only):
- Upsert: si existe para ese professional+mes+año, actualiza; si no, inserta
- Body: `{ professional_id, mes, anio, monto_total, sueldo_basico, ganancia_servicios, ingresos_servicios, porcentaje_aplicado, estado }`

**PUT `/liquidaciones/:id`** (owner only):
- Actualiza estado de la liquidación (pendiente → liquidado → pagado)

**GET `/liquidaciones`** (owner only):
- Lista liquidaciones con filtros opcionales de mes/año

### 3. FRONTEND - Actualizar AdminProfessionals

En el formulario de crear/editar profesional, agregar 2 campos:
- `sueldo_basico` (input numérico, label "Sueldo Básico")
- `porcentaje_ganancia_servicio` (input numérico, label "% Ganancia por Servicio")

En la card de cada profesional, mostrar un badge violeta con "Sueldo Básico: $X % Ganancia: Y%" cuando los valores son > 0.

### 4. FRONTEND - Crear componente AdminSalaries

**UI Layout:**
- Título: "Sueldos y Liquidaciones" / Subtítulo: "Gestión mensual de sueldos, liquidaciones y recibos"
- **Filtros a la derecha del título** (3 dropdowns en fila): Profesional | Mes | Año
  - Dropdown profesional: "Todos los profesionales" + lista de profesionales
  - Dropdown mes: Enero a Diciembre (traducidos)
  - Dropdown año: año actual ± 2 años
- **3 cards resumen**: Total Profesionales | Ingresos por Servicios | Total a Pagar (este último con gradiente violeta)
- **Tabla desktop** con columnas: Profesional (avatar+nombre+cant servicios) | Sueldo Básico | % Ganancia | Ingresos | Ganancia | Total a Cobrar | Estado | Acciones
- **Cards mobile** responsive con la misma info
- **Footer tabla**: Total General
- **Acciones por profesional**:
  - Si estado=pendiente: botón "Liquidar" (azul)
  - Si estado=liquidado: botón "Pagado" (verde)
  - Botón imprimir recibo (siempre visible)
  - Botón expandir detalle de servicios

**Impresión de recibo:**
- Se renderiza un div oculto `id="salary-receipt"` con la info del profesional
- Al clickear imprimir: `window.open()`, escribe HTML con estilos inline, ejecuta `window.print()` y cierra
- El recibo incluye: título "RECIBO DE SUELDO", período, fecha, nombre profesional, sueldo básico, % ganancia, ingresos, cantidad servicios, ganancia, TOTAL A COBRAR en negrita, y sector de firmas (Firma Empleador + Firma Profesional en conformidad)

**Colores de estado:**
- pendiente: amarillo (bg-yellow-100 text-yellow-700)
- liquidado: azul (bg-blue-100 text-blue-700)
- pagado: verde (bg-green-100 text-green-700)

**IMPORTANTE para la autenticación:**
- NO usar `user?.access_token` (es undefined)
- Para obtener el token usar: `const { data: { session } } = await supabase.auth.getSession(); const token = session?.access_token;`
- Para la lista de profesionales del dropdown, usar `supabase.from('professionals').select('*').eq('business_id', business.id)` directo (como AdminProfessionals)
- Usar `business` del contexto `useSupabaseAuth()`, no `user`

### 5. FRONTEND - Tab "Mi Sueldo" en ProfessionalPanel

Agregar una segunda tab "Mi Sueldo" junto a "Agenda" en el panel del profesional.
- Selector de mes/año
- Cards con: Sueldo Básico, % Ganancia, Ingresos por Servicios, Ganancia por Servicios
- Total a cobrar destacado con gradiente violeta
- Estado de liquidación (pendiente/liquidado/pagado)
- Listado de servicios realizados con fecha, descripción y monto
- Fetch a `/api/professionals-salaries/my-salary?access_code=XXX&month=M&year=Y`

### 6. FRONTEND - Agregar tab "Sueldos" en AdminPanel

- Agregar en la lista de tabs: `{ id: 'salaries', icon: Wallet, color: 'text-purple-600', roles: ['owner'] }`
- Lazy import: `const AdminSalaries = lazy(() => import('@/components/admin/AdminSalaries'))`
- Renderizar con Suspense cuando tab activa es 'salaries'

### 7. TRADUCCIONES (agregar en los 3 idiomas ES/EN/PT)

```
"tabs.salaries": "Sueldos" / "Salaries" / "Salários"
salaries_title: "Sueldos y Liquidaciones"
salaries_desc: "Gestión mensual de sueldos, liquidaciones y recibos"
salary_basic: "Sueldo Básico"
salary_percentage: "% Ganancia"
salary_income: "Ingresos Servicios"
salary_profit: "Ganancia Servicios"
salary_total: "Total a Cobrar"
salary_receipt: "RECIBO DE SUELDO"
salary_liquidated: "Liquidación registrada"
salary_paid: "Marcado como pagado"
salary_status_pendiente: "Pendiente"
salary_status_liquidado: "Liquidado"
salary_status_pagado: "Pagado"
liquidate: "Liquidar"
mark_paid: "Pagado"
no_salary_data: "No hay datos de sueldos para este período"
total_to_pay: "Total a Pagar"
total_income_services: "Ingresos por Servicios"
total_professionals: "Total Profesionales"
services_count: "servicios"
services_detail: "Detalle de Servicios"
no_services_period: "Sin servicios en este período"
employer_signature: "Firma Empleador"
professional_signature: "Firma Profesional (en conformidad)"
```

### 8. LÓGICA DE CÁLCULO

```
ingresosServicios = suma de cash_movements(type=income) del profesional en el mes
                    O suma de appointments(status=completed) × precio del servicio (fallback)
gananciaServicios = ingresosServicios × (porcentaje_ganancia_servicio / 100)
totalCobrar = sueldo_basico + gananciaServicios
```

Si sueldo_basico = 0, total = solo gananciaServicios.
Si porcentaje = 0, total = solo sueldo_basico.
Si ambos > 0, total = suma de ambos.

### RESUMEN DE ARCHIVOS A CREAR/MODIFICAR:
1. **SQL**: migración con ALTER TABLE + CREATE TABLE
2. **Backend**: `routes/salaries.ts` (nuevo), `index.ts` (registrar ruta), `routes/professionals.ts` (agregar campos sueldo en POST/PUT)
3. **Frontend**: `AdminSalaries.jsx` (nuevo), `AdminPanel.jsx` (agregar tab), `AdminProfessionals.jsx` (campos en form), `ProfessionalPanel.jsx` (tab Mi Sueldo), `translations.js` (claves nuevas)

Implementá todo completo, hacé build, commit y push.