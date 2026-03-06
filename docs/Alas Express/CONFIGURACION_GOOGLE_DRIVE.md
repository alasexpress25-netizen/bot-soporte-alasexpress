# Configuración de Google Drive API para Artículos

## Estado Actual: ✅ Backend Implementado - ⏳ Pendiente Configuración Google Cloud

### Implementación Completada

#### 1. Base de Datos
- ✅ Tabla `ArticuloFotos` creada (Migración: `20251125124450_AddArticuloFotosV2`)
- ✅ Relación con `Articulos` (FK con CASCADE DELETE)
- ✅ Índice único en `(ArticuloId, Orden)` para evitar duplicados
- ✅ Campos: Id, ArticuloId, GoogleDriveFileId, Url, Orden (1-10), NombreArchivo, TamanoBytes, MimeType, FechaSubida, SubidoPor

#### 2. Backend Endpoints (ArticuloFotoEndpoints.cs)
- ✅ `GET /api/articulos/{articuloId}/fotos` - Listar fotos ordenadas
- ✅ `GET /api/articulos/{articuloId}/fotos/{fotoId}` - Obtener foto específica
- ✅ `POST /api/articulos/{articuloId}/fotos` - Subir nueva foto
- ✅ `PUT /api/articulos/{articuloId}/fotos/reordenar` - Reordenar fotos
- ✅ `DELETE /api/articulos/{articuloId}/fotos/{fotoId}` - Eliminar foto
- ✅ Validaciones: mínimo 2 fotos, máximo 10, orden único

#### 3. Servicio Google Drive (GoogleDriveService.cs)
- ✅ Autenticación OAuth2 con Google Drive API
- ✅ `UploadImageAsync()` - Subir imagen y hacer pública
- ✅ `DeleteImageAsync()` - Eliminar imagen
- ✅ `GetImageUrlAsync()` - Obtener URL pública
- ✅ `CreateFolderAsync()` - Crear carpeta organizacional
- ✅ `GetFileMetadataAsync()` - Obtener información del archivo

#### 4. Configuración
- ✅ Paquete NuGet: `Google.Apis.Drive.v3` (v1.72.0.3970) instalado
- ✅ Servicio registrado en `Program.cs` con Scoped lifetime
- ✅ Configuración en `appsettings.json`:
  ```json
  "GoogleDrive": {
    "CredentialsPath": "credentials.json",
    "TokenPath": "token.json",
    "FolderId": null
  }
  ```

---

## ⚠️ PENDIENTE: Configuración en Google Cloud Console

Para completar la integración, debes seguir estos pasos:

### Paso 1: Crear Proyecto en Google Cloud Console

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto o selecciona uno existente
   - Nombre sugerido: "Maderera Cruz de Malta - Sistema"
3. Anota el **Project ID**

### Paso 2: Habilitar Google Drive API

1. En el menú lateral, ve a **APIs y Servicios > Biblioteca**
2. Busca "Google Drive API"
3. Haz clic en **Habilitar**

### Paso 3: Crear Credenciales OAuth 2.0

1. Ve a **APIs y Servicios > Credenciales**
2. Clic en **Crear credenciales > ID de cliente de OAuth 2.0**
3. Si es la primera vez, deberás configurar la **Pantalla de consentimiento OAuth**:
   - Tipo: **Externo** (o Interno si tienes Workspace)
   - Nombre de la aplicación: "Sistema de Gestión Maderera"
   - Email de soporte: tu email
   - Ámbitos: Agregar `/auth/drive.file` (acceso a archivos creados por la app)
   - Guardar y continuar

4. Volver a **Credenciales > Crear credenciales > ID de cliente de OAuth 2.0**:
   - Tipo de aplicación: **Aplicación de escritorio** (para desarrollo local)
   - Nombre: "BackEnd Local Development"
   - Clic en **Crear**

5. Descargar el archivo JSON de credenciales:
   - Aparecerá un modal con "Tu ID de cliente se creó correctamente"
   - Clic en **DESCARGAR JSON**
   - Renombrar el archivo descargado a `credentials.json`

### Paso 4: Configurar el Backend

1. Copiar `credentials.json` a la carpeta del backend:
   ```bash
   cp ~/Downloads/credentials.json /workspaces/dotnet-codespaces/SampleApp/BackEnd/
   ```

2. (Opcional) Si quieres usar una carpeta específica de Google Drive:
   - Crea una carpeta en tu Google Drive (ej: "Articulos-Sistema")
   - Copia el ID de la carpeta de la URL (parte después de `/folders/`)
   - Edita `appsettings.json`:
     ```json
     "GoogleDrive": {
       "FolderId": "ID_DE_TU_CARPETA_AQUI"
     }
     ```

### Paso 5: Primera Autenticación

1. La primera vez que se suba una foto, el backend abrirá un navegador automáticamente
2. Inicia sesión con tu cuenta de Google
3. Autoriza el acceso a Google Drive
4. El token se guardará en `token.json` para futuras peticiones
5. **IMPORTANTE**: Cada empresa puede tener su propio token (se usa el email del usuario como identificador)

### Paso 6: Verificar Funcionamiento

1. Reiniciar el backend después de agregar `credentials.json`:
   ```bash
   pkill -f "dotnet.*BackEnd"
   cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
   nohup dotnet run --urls "http://localhost:8080" > /tmp/backend.log 2>&1 &
   ```

2. Probar subir una foto vía Postman o frontend:
   ```bash
   POST http://localhost:8080/api/articulos/{articuloId}/fotos
   Authorization: Bearer {JWT_TOKEN}
   Body (form-data):
   - File: [seleccionar imagen JPG/PNG/WEBP]
   - Orden: 1
   ```

---

## Estructura de Archivos Actual

```
/workspaces/dotnet-codespaces/SampleApp/BackEnd/
├── Services/
│   └── GoogleDriveService.cs      ✅ Servicio OAuth2 completo
├── Endpoints/
│   └── ArticuloFotoEndpoints.cs   ✅ CRUD endpoints con validaciones
├── Domain/
│   └── ArticuloFoto.cs            ✅ Entidad con metadata
├── Infrastructure/
│   └── AppDbContext.cs            ✅ DbSet y configuración
├── Migrations/
│   └── 20251125124450_AddArticuloFotosV2.cs  ✅ Migración aplicada
├── appsettings.json               ✅ Configuración Google Drive
├── credentials.json               ❌ PENDIENTE: Descargar de Google Cloud
├── token.json                     ⚙️ Se generará automáticamente al autorizar
└── app.db                         ✅ Tabla ArticuloFotos creada
```

---

## Validaciones Implementadas

### Subir Foto (POST)
- ✅ Máximo 10 fotos por artículo
- ✅ Orden debe ser único (1-10)
- ✅ Validación de pertenencia a la empresa
- ⏳ Validación de tamaño (pendiente frontend: max 5MB)
- ⏳ Validación de formato (pendiente frontend: JPG/PNG/WEBP)

### Eliminar Foto (DELETE)
- ✅ Mínimo 2 fotos obligatorias (no se puede dejar con menos)
- ✅ Elimina archivo de Google Drive
- ✅ Rellena huecos al reordenar automáticamente

### Reordenar (PUT)
- ✅ Actualización atómica de todos los órdenes
- ✅ Validación de números 1-10
- ✅ No permite duplicados

---

## Próximos Pasos

### Backend ✅ COMPLETO
1. ✅ Endpoints registrados en Program.cs
2. ✅ GoogleDriveService implementado
3. ✅ Migración aplicada
4. ✅ Validaciones de negocio
5. ⏳ Agregar `credentials.json` (requiere Google Cloud Console)

### Frontend ❌ PENDIENTE
1. ❌ Componente `FotoUploader.razor` para subir imágenes
2. ❌ Componente `ArticulosGaleria.razor` para visualizar y reordenar
3. ❌ Validaciones frontend (tamaño max 5MB, formatos JPG/PNG/WEBP)
4. ❌ Drag & Drop para reordenar fotos
5. ❌ Preview antes de subir
6. ❌ Integrar en página pública `/articulos/{id}`

### Testing ⏳ EN PROCESO
- Backend corriendo en `http://localhost:8080` ✅
- Frontend corriendo en `http://localhost:8081` ✅
- Pruebas de notificaciones en móvil (paralelo)

---

## Notas Importantes

1. **Seguridad OAuth2**:
   - El archivo `credentials.json` contiene Client ID y Client Secret
   - ⚠️ **NO SUBIR A GIT** - Agregar a `.gitignore`
   - Cada desarrollador debe tener su propio `credentials.json`

2. **Token de Usuario**:
   - El archivo `token.json` se genera al autorizar por primera vez
   - Contiene refresh_token para no pedir autorización cada vez
   - Se guarda en `token.json/{email}/Google.Apis.Auth.OAuth2.Responses.TokenResponse-user`

3. **Carpeta Opcional**:
   - Si no se especifica `FolderId`, las fotos se suben a la raíz de Drive
   - Recomendado: crear carpeta específica y configurar en `appsettings.json`

4. **URLs Públicas**:
   - Formato: `https://drive.google.com/uc?export=view&id={fileId}`
   - Permite visualización directa en `<img>` tags sin autenticación
   - Requiere que el archivo tenga permisos `anyone/reader` (ya configurado)

---

## Recursos

- [Google Drive API Documentation](https://developers.google.com/drive/api/v3/about-sdk)
- [OAuth 2.0 for Desktop Apps](https://developers.google.com/identity/protocols/oauth2/native-app)
- [Google Cloud Console](https://console.cloud.google.com/)

---

**Última actualización**: 25/11/2025 12:45 UTC  
**Estado Backend**: ✅ Operacional - Esperando credentials.json  
**Estado Frontend**: ❌ Por implementar
