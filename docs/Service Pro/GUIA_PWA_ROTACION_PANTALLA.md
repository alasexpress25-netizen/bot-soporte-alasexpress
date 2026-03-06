# Guía Definitiva: Habilitar Rotación de Pantalla en PWA

## Problema
Las PWAs instaladas en Android/iOS no rotan a horizontal aunque el celular lo permita en el navegador. Esto se debe a múltiples capas de bloqueo que deben resolverse TODAS simultáneamente.

---

## Todas las trabas y sus soluciones

### 1. manifest.json — ELIMINAR el campo `orientation`

**Problema:** Si el manifest tiene `"orientation": "portrait-primary"` (o cualquier valor), esa orientación queda **grabada al momento de instalar** la PWA como WebAPK. Cambiar el manifest después NO lo actualiza — el usuario debe reinstalar.

**Solución:** Eliminar completamente el campo `orientation` del manifest. Sin campo = sin restricción.

```json
{
  "name": "Tu App",
  "short_name": "App",
  "start_url": "/",
  "scope": "/",
  "display": "minimal-ui",
  "background_color": "#ffffff",
  "theme_color": "#7C3AED"
}
```

> ⚠️ NO usar `"orientation": "any"` — en algunos dispositivos sigue bloqueando. Directamente no incluir el campo.

---

### 2. manifest.json — Usar `"display": "minimal-ui"` en vez de `"standalone"`

**Problema:** `"display": "standalone"` en algunos dispositivos Android bloquea la rotación de pantalla. `screen.orientation.lock()` y `screen.orientation.unlock()` solo funcionan en modo `fullscreen`, NO en `standalone`.

**Solución:** Cambiar a `"minimal-ui"` que permite rotación libre y visualmente es casi idéntico a standalone.

```json
"display": "minimal-ui"
```

---

### 3. Express/Backend — NO cachear manifest.json ni sw.js

**Problema:** Si el servidor sirve archivos estáticos con `maxAge: '1y', immutable: true`, el manifest.json y sw.js quedan cacheados por 1 año. Aunque cambies los archivos, el navegador sigue recibiendo la versión vieja.

**Solución:** Crear rutas dedicadas ANTES del `express.static()`:

```typescript
const publicPath = path.join(__dirname, '..', '..', 'public');

// manifest.json — NUNCA cachear
app.get('/manifest.json', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.sendFile(path.join(publicPath, 'manifest.json'));
});

// sw.js — NUNCA cachear
app.get('/sw.js', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Content-Type', 'application/javascript');
  res.sendFile(path.join(publicPath, 'sw.js'));
});

// DESPUÉS el static con cache largo para el resto
app.use(express.static(publicPath, { maxAge: '1y', immutable: true }));
```

---

### 4. nginx.conf — NO cachear manifest.json ni sw.js

**Problema:** Si usás nginx como proxy/servidor, también cachea estos archivos con la regla genérica de `.js`.

**Solución:** Agregar reglas específicas ANTES de la regla genérica de assets:

```nginx
# manifest.json — NUNCA cachear
location = /manifest.json {
    add_header Cache-Control "no-cache, no-store, must-revalidate";
    add_header Pragma "no-cache";
    add_header Expires "0";
    try_files $uri =404;
}

# sw.js — NUNCA cachear
location = /sw.js {
    add_header Cache-Control "no-cache, no-store, must-revalidate";
    add_header Pragma "no-cache";
    add_header Expires "0";
    add_header Service-Worker-Allowed "/";
    try_files $uri =404;
}

# DESPUÉS la regla genérica de assets con cache largo
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

---

### 5. index.html — Viewport que permita zoom

**Problema:** El viewport default `width=device-width, initial-scale=1.0` no habilita zoom explícitamente. En PWA standalone/minimal-ui, el zoom puede quedar bloqueado.

**Solución:**

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=5.0, user-scalable=yes" />
```

> ⚠️ NUNCA usar `user-scalable=no` ni `maximum-scale=1.0` — bloquean el pinch-to-zoom.

---

### 6. index.html — Meta tag de orientaciones para iOS

**Problema:** iOS/Safari no soporta el campo `orientation` del manifest. Necesita un meta tag específico de Apple.

**Solución:**

```html
<meta name="apple-mobile-web-app-orientations" content="portrait landscape" />
```

---

### 7. index.html — Cache-bust del manifest link

**Problema:** El navegador puede cachear la referencia al manifest.json incluso si el servidor dice no-cache.

**Solución:** Agregar query string al link del manifest:

```html
<link rel="manifest" href="/manifest.json?v=3" />
```

Incrementar el `v=` cada vez que cambies el manifest.

---

### 8. Service Worker — NO cachear manifest.json

**Problema:** Si el SW precachea `manifest.json`, sirve la versión vieja desde cache.

**Solución:**
- Quitar `/manifest.json` de `PRECACHE_URLS`
- Agregar `manifest.json` a la lista `NETWORK_ONLY`
- Bump del `CACHE_NAME` para forzar actualización

```javascript
const CACHE_NAME = 'app-v2'; // Incrementar en cada cambio

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/icons/icon-192.png',
  // NO incluir manifest.json
];

const NETWORK_ONLY = [
  '/api/',
  'supabase.co',
  'manifest.json', // NUNCA cachear
];
```

---

### 9. Service Worker — Nuclear cache reset al activar

**Problema:** Caches viejos pueden persistir y servir archivos obsoletos.

**Solución:** Al activar nuevo SW, borrar TODOS los caches (no solo los viejos):

```javascript
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.map((k) => caches.delete(k)))
    ).then(() => {
      return caches.open(CACHE_NAME)
        .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}));
    })
  );
  self.clients.claim();
});
```

---

### 10. CSS — NO bloquear overflow ni touch

**Problema:** CSS con `overflow-x: hidden` o `touch-action: none` bloquea scroll y zoom en landscape.

**Solución:**

```css
html, body {
  margin: 0;
  width: 100%;
  min-height: 100%;
  min-height: 100dvh;
  overflow-x: auto;            /* NO usar hidden */
  -webkit-overflow-scrolling: touch;
  touch-action: pan-x pan-y pinch-zoom;  /* Habilitar TODOS los gestos */
}

#root {
  min-height: 100vh;
  min-height: 100dvh;
}

@media screen and (orientation: landscape) {
  #root {
    min-height: 100vh;
    min-height: 100dvh;
  }
}
```

---

### 11. main.jsx/main.tsx — Intentar unlock programático (best-effort)

**Problema:** `screen.orientation.lock('any')` solo funciona en fullscreen. `screen.orientation.unlock()` solo quita locks de JS.

**Solución:** Intentar unlock como best-effort (no es la solución principal, pero ayuda en algunos contextos):

```javascript
if (screen?.orientation?.unlock) {
  try { screen.orientation.unlock(); } catch {}
}
```

---

## Checklist rápido para aplicar en cualquier PWA

```
[ ] manifest.json: eliminar campo "orientation" completamente
[ ] manifest.json: cambiar "display" a "minimal-ui"
[ ] Express: rutas dedicadas para manifest.json y sw.js con no-cache
[ ] nginx: location rules para manifest.json y sw.js con no-cache
[ ] index.html: viewport con maximum-scale=5.0, user-scalable=yes
[ ] index.html: meta apple-mobile-web-app-orientations
[ ] index.html: manifest link con ?v=N
[ ] SW: quitar manifest.json de precache
[ ] SW: agregar manifest.json a NETWORK_ONLY
[ ] SW: bump CACHE_NAME
[ ] SW: nuclear cache delete en activate
[ ] CSS: overflow-x: auto (NO hidden)
[ ] CSS: touch-action: pan-x pan-y pinch-zoom
[ ] main.js: screen.orientation.unlock() best-effort
```

---

## Después de deployar

1. **Desinstalar la PWA** del celular
2. Abrir la URL en el navegador
3. Esperar que el nuevo SW se instale
4. **Reinstalar la PWA** desde el navegador
5. Girar el celular — debe rotar

> La reinstalación es necesaria porque el WebAPK de Android se genera al instalar y no se actualiza automáticamente con cambios del manifest.

---

## Prompt para IA

Copiá y pegá este prompt en cualquier proyecto PWA:

```
Necesito habilitar la rotación de pantalla horizontal en mi PWA. Aplicá TODOS estos cambios simultáneamente:

1. En manifest.json: eliminar el campo "orientation" completamente y cambiar "display" a "minimal-ui"
2. En el servidor Express: crear rutas dedicadas para /manifest.json y /sw.js con headers Cache-Control: no-cache, no-store, must-revalidate ANTES del express.static()
3. En nginx.conf: agregar location = /manifest.json y location = /sw.js con no-cache ANTES de la regla genérica de assets
4. En index.html: cambiar viewport a "width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=5.0, user-scalable=yes"
5. En index.html: agregar <meta name="apple-mobile-web-app-orientations" content="portrait landscape" />
6. En index.html: cambiar el link del manifest a href="/manifest.json?v=3"
7. En el Service Worker: quitar manifest.json de PRECACHE_URLS, agregarlo a NETWORK_ONLY, incrementar CACHE_NAME, y en el evento activate borrar TODOS los caches (no solo los viejos)
8. En CSS global: usar overflow-x: auto (NO hidden), agregar touch-action: pan-x pan-y pinch-zoom, usar min-height: 100dvh
9. En main.js/main.jsx: agregar screen.orientation.unlock() como best-effort

Hacer build, commit y push.
```
