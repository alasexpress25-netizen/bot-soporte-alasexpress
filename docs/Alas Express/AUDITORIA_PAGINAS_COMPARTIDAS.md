# 🔍 AUDITORÍA: Páginas Compartidas y Conflictos de Sesión

## 🔴 PROBLEMA RAÍZ IDENTIFICADO

**Las cookies de autenticación se comparten entre Cliente y Administrador**, causando:
- Error 401 al cambiar de contexto
- Pérdida de datos al usar pantallas compartidas
- Conflictos de sesión que requieren logout/login

---

## 📋 PÁGINAS COMPARTIDAS (PROBLEMÁTICAS)

### 1. `/solicitudes-envio` ⚠️ **CRÍTICO**
- **Usado por**: Cliente + Administrador
- **Problema**: Al crear/aprobar solicitud, se mezclan las sesiones
- **Síntoma**: Administrador no ve solicitudes después que cliente aprueba
- **Solución**: Separar en `/admin/solicitudes` y `/cliente/solicitudes`

### 2. `/registro-cliente` ⚠️ **RESUELTO**
- **Usado por**: Cliente nuevo + Administrador
- **Problema**: Al registrar, hacía login del cliente (destruía sesión admin)
- **Estado**: ✅ **SOLUCIONADO** en esta sesión

### 3. `/pedidos-servicio` ⚠️ **POSIBLE**
- **Usado por**: Cliente + Posiblemente Administrador
- **Requiere revisión**: Verificar si hay conflictos similares

### 4. `/gestion-envios` ⚠️ **POSIBLE**
- **Usado por**: Logística + Administrador + Cliente?
- **Requiere revisión**: Verificar flujo completo

### 5. `/bultos` ⚠️ **POSIBLE**
- **Usado por**: Logística + Administrador
- **Requiere revisión**: Verificar si cliente también accede

---

## 🎯 PÁGINAS QUE **DEBERÍAN** SER EXCLUSIVAS

### Administrador:
- `/admin/clientes` (crear, editar, listar)
- `/admin/solicitudes` (ver todas, asignar conductores)
- `/admin/pedidos` (gestión completa)
- `/admin/conductores` (gestión)
- `/admin/profesionales` (gestión)
- `/configuracion-empresa`
- `/caja`
- `/suscripcion`

### Cliente:
- `/cliente/solicitudes` (crear, ver propias)
- `/cliente/pedidos` (ver propios)
- `/cliente/perfil` (completar datos)
- `/servicios` (catálogo público)
- `/carrito` (compras)

### Conductor:
- `/conductor/viajes` (ver asignados)
- `/conductor/perfil`

### Profesional:
- `/mi-agenda` (turnos)
- `/profesional/perfil`

---

## ⚠️ PROBLEMA TÉCNICO: Cookie Sharing

### Causa:
```csharp
// En Program.cs (Backend)
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "AlasExpressAuth"; // ⚠️ MISMA COOKIE PARA TODOS
        options.Cookie.HttpOnly = true;
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Lax;
        options.ExpireTimeSpan = TimeSpan.FromDays(30);
        options.SlidingExpiration = true;
    });
```

**Problema**: La cookie `AlasExpressAuth` es la MISMA para:
- Cliente
- Administrador  
- Conductor
- Profesional

Cuando cambias de rol en la misma sesión del navegador, la cookie se sobreescribe.

---

## ✅ SOLUCIONES PROPUESTAS

### Solución 1: **Rutas Separadas** (Rápida - Recomendada)

**Duplicar páginas compartidas con rutas específicas por rol:**

```csharp
// Cliente
@page "/cliente/solicitudes"
- Solo muestra solicitudes del cliente actual
- No puede ver de otros

// Administrador
@page "/admin/solicitudes"
- Ve todas las solicitudes de la empresa
- Puede asignar conductores, aprobar, etc.
```

**Ventajas**:
- ✅ Fácil de implementar
- ✅ Separa completamente la lógica
- ✅ Código más claro y mantenible

**Desventajas**:
- ⚠️ Código duplicado (puede mitigarse con componentes compartidos)

---

### Solución 2: **Cookies por Rol** (Media complejidad)

```csharp
// En Program.cs
builder.Services.AddAuthentication()
    .AddCookie("AdminAuth", options => { ... })
    .AddCookie("ClienteAuth", options => { ... })
    .AddCookie("ConductorAuth", options => { ... });
```

**Ventajas**:
- ✅ Cookies independientes por rol
- ✅ No hay conflictos entre sesiones

**Desventajas**:
- ⚠️ Requiere cambios en todo el sistema de auth
- ⚠️ Más complejo de mantener

---

### Solución 3: **Session Storage + CSRF Token** (Compleja)

Usar SessionStorage en lugar de cookies + tokens CSRF.

**Ventajas**:
- ✅ Sesiones completamente independientes por pestaña
- ✅ Más seguro

**Desventajas**:
- ❌ Requiere reescribir el sistema de autenticación
- ❌ Mucho tiempo de desarrollo

---

## 🚀 PLAN DE ACCIÓN RECOMENDADO

### Fase 1: **Solución Inmediata** (1-2 horas)

1. **Separar `/solicitudes-envio`**:
   - Crear `/admin/solicitudes-envio` (ve todas)
   - Mantener `/solicitudes-envio` (solo para clientes)
   - Actualizar NavMenu según rol

2. **Agregar validación de rol en cada página**:
   ```csharp
   protected override async Task OnInitializedAsync()
   {
       var userRole = await LocalStorage.GetItemAsync<string>("userRole");
       if (userRole != "Administrador")
       {
           Navigation.NavigateTo("/home");
           return;
       }
       // ...resto del código
   }
   ```

### Fase 2: **Solución Permanente** (1 semana)

1. Implementar **Cookies por Rol**
2. Separar **todas** las páginas compartidas
3. Crear **Guards de Autorización** automáticos
4. Agregar **Middleware de validación de rol**

---

## 📊 RESUMEN DE IMPACTO

| Problema | Severidad | Estado | Solución |
|----------|-----------|--------|----------|
| Registro Cliente pierde sesión Admin | 🔴 ALTA | ✅ RESUELTO | Detecta rol antes de login |
| Solicitudes desaparecen tras aprobación | 🔴 ALTA | ⚠️ PENDIENTE | Separar rutas |
| Error 401 silencioso | 🔴 ALTA | ⚠️ PENDIENTE | Cookies por rol |
| Redirección incorrecta | 🟡 MEDIA | ✅ RESUELTO | Siempre a /home |

---

## 🎯 SIGUIENTE PASO

**¿Quieres que implemente la Fase 1 (Solución Inmediata)?**

Esto incluye:
1. Crear `/admin/solicitudes-envio` separada
2. Mantener `/solicitudes-envio` solo para clientes
3. Actualizar menús de navegación
4. Agregar validaciones de rol

Tiempo estimado: **1-2 horas**
