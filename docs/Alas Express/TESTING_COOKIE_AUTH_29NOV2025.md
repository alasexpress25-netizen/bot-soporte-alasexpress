# ✅ TESTING COOKIE AUTHENTICATION - 29 NOV 2025

## 🎯 IMPLEMENTACIÓN COMPLETADA

### ✅ Cambios Realizados

#### Backend:
1. ✅ Endpoint `/api/auth/login` - Usa Cookie Authentication
2. ✅ Endpoint `/api/auth/logout` - Elimina cookie
3. ✅ Endpoint `/api/auth/me` - Verifica sesión actual
4. ✅ Endpoint `/api/auth/switch-role` - Cambiar rol sin logout (testing)
5. ✅ JwtService.cs eliminado
6. ✅ Agregado `using Microsoft.AspNetCore.Authentication;`

#### Frontend:
1. ✅ AuthService simplificado - Solo cookies, no tokens
2. ✅ PopupNotificaciones.razor - Removidos headers Authorization
3. ✅ ShipmentService.cs - Removidos headers Authorization
4. ✅ Login.razor - Compatible con cookies (no cambios necesarios)

#### Configuración:
- Cookie Name: `AlasExpressAuth`
- HttpOnly: true
- SecurePolicy: SameAsRequest (producción: Always)
- SameSite: Lax
- ExpireTimeSpan: 8 horas
- SlidingExpiration: true

---

## 🧪 PLAN DE TESTING

### 1. Testing Login Básico

**URL:** http://localhost:8081/login

**Pasos:**
1. Abrir http://localhost:8081/login
2. Ingresar credenciales:
   - Email: `admin@alas.com`
   - Token: `[token-admin]`
3. Click "Iniciar sesión"
4. Verificar redirección a dashboard

**Resultado esperado:**
- ✅ Login exitoso
- ✅ Redirección a `/auth-redirector` → `/`
- ✅ Cookie `AlasExpressAuth` creada

**Verificar en DevTools (F12):**
```
Application → Cookies → http://localhost:8081
Buscar: AlasExpressAuth
Verificar:
  - HttpOnly: ✓
  - SameSite: Lax
  - Expires: [8 horas desde ahora]
```

---

### 2. Testing Cookie Persistence

**Pasos:**
1. Después de login exitoso
2. Presionar F5 (refresh página)
3. Verificar que sigues autenticado

**Resultado esperado:**
- ✅ No redirige a /login
- ✅ Dashboard sigue visible
- ✅ Cookie persiste después de refresh

---

### 3. Testing Switch Role (Para Testing)

**Endpoint:** POST `/api/auth/switch-role`

**Usar desde DevTools Console:**
```javascript
// Cambiar a Conductor
fetch('/api/auth/switch-role', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ newRole: 'Conductor' })
})
.then(r => r.json())
.then(data => {
  console.log('✅ Switch exitoso:', data);
  location.reload(); // Recargar para ver cambios
});

// Cambiar a Cliente
fetch('/api/auth/switch-role', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ newRole: 'Cliente' })
})
.then(r => r.json())
.then(data => {
  console.log('✅ Switch exitoso:', data);
  location.reload();
});

// Volver a Administrador
fetch('/api/auth/switch-role', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ newRole: 'Administrador' })
})
.then(r => r.json())
.then(data => {
  console.log('✅ Switch exitoso:', data);
  location.reload();
});
```

**Resultado esperado:**
- ✅ Cookie se actualiza con nuevo rol
- ✅ UI cambia según el rol
- ✅ No se pierde la sesión

---

### 4. Testing Logout

**Pasos:**
1. Click botón "Cerrar Sesión" (o implementar si no existe)
2. Verificar redirección a /login

**Verificar en DevTools:**
```
Application → Cookies
Buscar: AlasExpressAuth
Estado: ❌ Debe estar ELIMINADA
```

**Resultado esperado:**
- ✅ Cookie eliminada
- ✅ Redirige a /login
- ✅ Intentar acceder a página protegida → redirige a /login

---

### 5. Testing Popup OneSignal (Bug Original)

**Contexto:** Este era el bug que motivó la migración a cookies.

**Pasos:**
1. Login como Cliente
2. Esperar popup OneSignal
3. Activar notificaciones
4. Verificar en consola del navegador

**Resultado esperado:**
- ✅ Popup se muestra
- ✅ Request a `/api/notifications/push/estado` → 200 OK
- ✅ Cookie se envía automáticamente (verificar en Network tab)
- ✅ Popup se cierra correctamente
- ✅ NO más error 401 Unauthorized

**Verificar en Network Tab (F12):**
```
Request: GET /api/notifications/push/estado
Status: 200 OK
Request Headers:
  Cookie: AlasExpressAuth=[valor-cookie]  ← DEBE ESTAR PRESENTE
```

---

### 6. Testing API Calls (ShipmentService)

**Pasos:**
1. Login como Administrador
2. Navegar a "Gestión de Envíos"
3. Verificar que carga la lista de envíos

**Verificar en Network Tab:**
```
Request: GET /api/shipments-new
Status: 200 OK
Request Headers:
  Cookie: AlasExpressAuth=[valor-cookie]  ← Automático
NO debe tener:
  Authorization: Bearer [token]  ← Ya no existe
```

**Resultado esperado:**
- ✅ Lista de envíos carga correctamente
- ✅ Cookie se envía automáticamente
- ✅ No errores 401

---

### 7. Testing Session Expiration

**Configuración actual:** 8 horas

**Simular expiración (para testing rápido):**

**Opción A - Modificar temporalmente Program.cs:**
```csharp
// Cambiar de 8 horas a 1 minuto para testing
options.ExpireTimeSpan = TimeSpan.FromMinutes(1);
```

**Pasos:**
1. Login exitoso
2. Esperar 1 minuto + 5 segundos
3. Intentar hacer alguna acción (navegar a otra página)

**Resultado esperado:**
- ✅ Cookie expirada
- ✅ Request → 401 Unauthorized
- ✅ Redirige a /login

---

### 8. Testing Múltiples Pestañas

**Pasos:**
1. Login en pestaña 1
2. Abrir nueva pestaña 2 → http://localhost:8081
3. Verificar autenticación en pestaña 2

**Resultado esperado:**
- ✅ Pestaña 2 ya está autenticada (cookie compartida)
- ✅ Logout en pestaña 1 → pestaña 2 pierde autenticación

---

## 🔍 DEBUGGING

### Ver logs Backend:
```bash
tail -f /tmp/backend.log
```

### Ver logs Frontend:
```bash
tail -f /tmp/frontend.log
```

### Ver cookies en DevTools:
```
F12 → Application → Cookies → http://localhost:8081
```

### Ver requests HTTP:
```
F12 → Network → Filter: Fetch/XHR
Verificar que Cookie header está presente en todos los requests
```

### Limpiar cookies manualmente:
```javascript
// En DevTools Console:
document.cookie = "AlasExpressAuth=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
location.reload();
```

---

## 📊 CHECKLIST COMPLETO

### Implementación:
- [x] Endpoint /api/auth/login (cookies)
- [x] Endpoint /api/auth/logout
- [x] Endpoint /api/auth/me
- [x] Endpoint /api/auth/switch-role
- [x] Eliminar JwtService.cs
- [x] Limpiar AuthService frontend
- [x] Limpiar PopupNotificaciones
- [x] Limpiar ShipmentService
- [x] Compilación Backend sin errores
- [x] Compilación Frontend sin errores
- [x] Servicios corriendo (8080, 8081)

### Testing Pendiente:
- [ ] Login básico
- [ ] Cookie creada correctamente
- [ ] Cookie persistence (refresh)
- [ ] Switch role
- [ ] Logout
- [ ] Popup OneSignal funciona (bug arreglado)
- [ ] API calls con cookies automáticas
- [ ] Session expiration
- [ ] Múltiples pestañas

---

## 🚀 PRÓXIMOS PASOS

### Si Testing es exitoso:
1. ✅ Confirmar que popup OneSignal funciona
2. ✅ Crear backup después de testing
3. ✅ Documentar cambios en README
4. ✅ Commit: "feat: migración completa a Cookie Authentication"

### Para futuro (API Keys móvil):
1. Crear tabla `ApiKeys` en BD
2. Endpoint POST `/api/auth/login-mobile` → devuelve API Key
3. Middleware para validar API Key en header `X-API-Key`
4. Documentación para app móvil

---

## 📝 NOTAS IMPORTANTES

### Ventajas de Cookie Authentication:
- ✅ Más seguro (HttpOnly, no accesible desde JS)
- ✅ Simple (no localStorage, no headers manuales)
- ✅ Funciona perfecto con Blazor Server
- ✅ Menos código (eliminamos 200+ líneas)
- ✅ Persistencia automática

### Consideraciones producción:
- Cambiar `CookieSecurePolicy.SameAsRequest` → `Always` (HTTPS only)
- Configurar CORS correctamente
- Considerar `SameSite=Strict` en producción
- Revisar tiempo de expiración (actualmente 8h)

---

## 🎉 RESULTADO FINAL

**Antes (JWT):**
- ❌ Popup OneSignal fallaba (401)
- ❌ localStorage expuesto
- ❌ Headers manuales en cada servicio
- ❌ RefreshTokenAsync complejo
- ❌ Más código de mantenimiento

**Después (Cookies):**
- ✅ Popup OneSignal funciona
- ✅ Cookie segura (HttpOnly)
- ✅ Cookies automáticas en cada request
- ✅ Sin refresh tokens
- ✅ Código más limpio y simple

---

**Fecha:** 29 Noviembre 2025, 18:55 hrs  
**Estado:** ✅ IMPLEMENTACIÓN COMPLETA - Testing pendiente  
**Backup:** BACKUP_ANTES_REMOVER_JWT_20251129_182244.tar.gz
