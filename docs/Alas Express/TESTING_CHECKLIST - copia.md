# Checklist de pruebas - Alas Express

## ✅ Flujo de autenticación

- [ ] **Login inicial**
  - Ingresar email válido
  - Sistema muestra roles disponibles
  - Verificar que el login funciona y redirige a Home

- [ ] **Verificar token JWT**
  - Abrir DevTools → Application → Local Storage
  - Verificar que existen: `accessToken`, `refreshToken`, `tokenExpiry`
  - Verificar que `userEmail` y `userRole` están guardados

- [ ] **Expiración de sesión**
  - Esperar 15 minutos (o cambiar a 1 min para prueba rápida)
  - Verificar que el sistema refresca el token automáticamente
  - Si falla el refresh, debe redirigir a login

## ✅ Funcionalidad de envíos

- [ ] **Crear envío (como Cliente)**
  - Ir a "Crear Envío"
  - Llenar formulario con datos válidos
  - Verificar que se crea correctamente
  - Revisar en Network tab que el request incluye header `Authorization: Bearer ...`

- [ ] **Ver envíos (como Administrador)**
  - Login como Administrador
  - Ir a "Envíos"
  - Verificar que se cargan los envíos
  - Verificar que el request incluye JWT token

- [ ] **Actualizar estado (como Conductor)**
  - Login como Conductor
  - Ir a "Envíos"
  - Cambiar estado de un envío
  - Verificar que se actualiza correctamente

## ✅ Seguridad

- [ ] **Rate limiting**
  - Hacer múltiples requests rápidos (>100 en 1 minuto)
  - Verificar que se recibe error 429
  - Esperar 1 minuto y verificar que funciona nuevamente

- [ ] **Autenticación requerida**
  - Borrar `accessToken` de localStorage manualmente
  - Intentar acceder a `/api/shipments` directamente (Postman/curl)
  - Verificar que recibe 401 Unauthorized

- [ ] **CORS**
  - Verificar en Network tab que no hay errores de CORS
  - Headers `Access-Control-Allow-Origin` deben estar presentes

- [ ] **XSS prevention**
  - Intentar ingresar `<script>alert('XSS')</script>` en campos de texto
  - Verificar que se sanitiza correctamente

## ✅ Validaciones

- [ ] **Frontend validation**
  - Dejar campos vacíos → Debe mostrar errores
  - Ingresar peso negativo → Debe mostrar error
  - Email inválido → Debe mostrar error

- [ ] **Backend validation**
  - Enviar request con datos inválidos vía Postman
  - Verificar que el backend rechaza con error 400

## 🐛 Problemas conocidos a ignorar (warnings normales)

- ⚠️ `NU1603`: Warning de versiones de EF Core (no afecta funcionalidad)
- ⚠️ `CS8604`: Null reference warnings (comportamiento esperado en Blazor)
- ⚠️ `DataProtection Keys`: Warning en desarrollo (normal en containers)

## 📊 URLs de prueba

- **Frontend**: http://localhost:8081
- **Backend API**: http://localhost:5000 (o el puerto mostrado en terminal)
- **Swagger/Scalar**: http://localhost:5000/scalar/v1 (si está en desarrollo)

## 🔧 Comandos útiles durante desarrollo

```bash
# Ver logs del backend
cd /workspaces/dotnet-codespaces
dotnet run --project SampleApp/BackEnd/BackEnd.csproj

# Ver logs del frontend (con hot reload)
cd /workspaces/dotnet-codespaces
dotnet watch run --project SampleApp/FrontEnd/FrontEnd.csproj

# Limpiar y reconstruir
dotnet clean
dotnet build

# Ver base de datos
sqlite3 SampleApp/BackEnd/app.db
.tables
SELECT * FROM Shipments;
.quit
```

## 🚨 Si algo no funciona

1. **Verificar que ambos servidores estén corriendo**
2. **Limpiar localStorage del navegador** (F12 → Application → Clear)
3. **Verificar que el backend responde**: `curl http://localhost:5000/api/sistema/empresa-email`
4. **Revisar logs en la terminal** para errores específicos
5. **Verificar que los puertos estén abiertos** en Codespaces
