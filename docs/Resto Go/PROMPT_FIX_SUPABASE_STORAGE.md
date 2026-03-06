# PROMPT: Arreglar imágenes que no se suben a Supabase Storage

## Contexto del problema

Tengo una app que usa **Supabase** como backend. La app permite subir imágenes (fotos de productos, avatares, etc.) usando `supabase.storage.from('NOMBRE_BUCKET').upload(...)`, pero **las imágenes no se guardan**. El upload falla silenciosamente o tira error.

El problema es que **nunca se creó el bucket en Supabase Storage** y/o **faltan las políticas RLS (Row Level Security)** que permiten subir/leer archivos.

---

## Tu tarea (paso a paso)

### PASO 1 — Encontrar todos los buckets que usa la app

Buscá en todo el código fuente cualquier referencia a `storage.from(` o `STORAGE_BUCKET` o `bucket`.

Ejemplo de lo que vas a encontrar:
```js
supabase.storage.from('menu-images').upload(...)
supabase.storage.from('avatars').upload(...)
```

Anotá todos los nombres de bucket que encuentres (ej: `menu-images`, `avatars`, `product-photos`, etc.).

### PASO 2 — Generar el SQL para crear cada bucket + políticas RLS

Por **cada bucket** que encontraste, generá este SQL (reemplazando `NOMBRE_BUCKET` por el nombre real):

```sql
-- Crear bucket (public = true significa que las imágenes se pueden ver sin autenticación)
INSERT INTO storage.buckets (id, name, public)
VALUES ('NOMBRE_BUCKET', 'NOMBRE_BUCKET', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Cualquiera puede VER las imágenes (lectura pública)
CREATE POLICY "Public read NOMBRE_BUCKET"
ON storage.objects FOR SELECT
USING (bucket_id = 'NOMBRE_BUCKET');

-- Solo usuarios autenticados pueden SUBIR imágenes
CREATE POLICY "Auth upload NOMBRE_BUCKET"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'NOMBRE_BUCKET'
  AND auth.role() = 'authenticated'
);

-- Solo usuarios autenticados pueden ACTUALIZAR imágenes
CREATE POLICY "Auth update NOMBRE_BUCKET"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'NOMBRE_BUCKET'
  AND auth.role() = 'authenticated'
);

-- Solo usuarios autenticados pueden BORRAR imágenes
CREATE POLICY "Auth delete NOMBRE_BUCKET"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'NOMBRE_BUCKET'
  AND auth.role() = 'authenticated'
);
```

> **NOTA:** Si el bucket NO debe ser público (ej: documentos privados), cambiá `public` a `false` y ajustá la política SELECT para que solo usuarios autenticados puedan leer.

### PASO 3 — Crear un archivo SQL de migración

Creá un archivo en la carpeta de migraciones del proyecto (ej: `database/migrations/setup_storage_buckets.sql`) con todo el SQL generado en el paso anterior.

### PASO 4 — Mejorar el manejo de errores en el código

Buscá todos los lugares donde se hace `upload` a Supabase Storage y asegurate de que:

1. **Los errores NO se traguen silenciosamente.** Si ves algo así:
```js
// MAL — el usuario nunca se entera del error
try {
  await supabase.storage.from('bucket').upload(path, file);
} catch (err) {
  console.error(err); // solo va a la consola
}
```

Cambialo a algo que **muestre el error al usuario**:
```js
// BIEN — el usuario ve qué pasó
try {
  const { data, error } = await supabase.storage.from('bucket').upload(path, file);
  if (error) throw error;
} catch (err) {
  console.error('Upload error:', err);
  // Mostrar error al usuario (toast, alert, estado de error en el componente, etc.)
  toast({ variant: "destructive", title: "Error al subir imagen", description: err.message });
}
```

2. **Verificá que se chequee el `error` del response.** Supabase a veces no tira excepción sino que devuelve `{ data, error }`. Si no chequeás `error`, el código sigue como si todo estuviera bien.

### PASO 5 — Instrucciones para el desarrollador

Decile al usuario que tiene que ejecutar el SQL generado en el **SQL Editor de Supabase**:

1. Ir a https://supabase.com/dashboard
2. Seleccionar el proyecto
3. Ir a **SQL Editor** (menú lateral)
4. Pegar el SQL completo
5. Click en **Run**
6. Verificar que no haya errores

También puede verificar que el bucket se creó correctamente yendo a **Storage** en el menú lateral del dashboard.

---

## Checklist final

- [ ] Encontré todos los nombres de bucket usados en el código
- [ ] Generé SQL para crear cada bucket con `public = true`
- [ ] Generé las 4 políticas RLS por bucket (SELECT, INSERT, UPDATE, DELETE)
- [ ] Creé archivo de migración SQL en el proyecto
- [ ] Revisé que todos los uploads tengan manejo de errores visible al usuario
- [ ] Revisé que se chequee `error` en la respuesta de `.upload()`
- [ ] Le indiqué al usuario que ejecute el SQL en Supabase Dashboard

---

## Errores comunes y sus causas

| Error | Causa | Solución |
|-------|-------|----------|
| `Bucket not found` | El bucket no existe | Ejecutar el INSERT INTO storage.buckets |
| `new row violates row-level security policy` | Faltan políticas RLS | Crear las políticas CREATE POLICY |
| `Unauthorized` / `403` | Usuario no autenticado o política mal configurada | Verificar que el usuario esté logueado y que las políticas usen `auth.role() = 'authenticated'` |
| `The resource already exists` | Se intenta subir con un nombre que ya existe | Usar `upsert: true` en las opciones del upload, o generar nombres únicos con timestamp |
| `Payload too large` | Archivo muy grande | Supabase tiene límite de 50MB por defecto. Redimensionar la imagen antes de subir |

---

## Ejemplo de código de upload correcto y robusto

```js
const uploadImage = async (file, bucketName, folder) => {
  // 1. Generar nombre único
  const ext = file.name.split('.').pop();
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  // 2. Subir
  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(fileName, file, {
      contentType: file.type,
      upsert: false,
    });

  // 3. Chequear error
  if (error) throw error;

  // 4. Obtener URL pública
  const { data: urlData } = supabase.storage
    .from(bucketName)
    .getPublicUrl(data.path);

  return urlData.publicUrl;
};
```
