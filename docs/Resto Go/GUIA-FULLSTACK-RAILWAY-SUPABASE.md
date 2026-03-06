# Guía: App Fullstack (Front + Back) Todo en Uno con Supabase en Railway

---

## PROMPT PARA REPLICAR EN OTRA APP

```
Necesito convertir mi app en una aplicación fullstack todo en uno (frontend React + backend Express/Node) 
desplegada en Railway con base de datos en Supabase.

Requisitos:
1. El frontend (React/Vite) se compila y el backend Express sirve los archivos estáticos del frontend compilado
2. El backend Express maneja las rutas API (/api/*) y sirve el frontend como SPA (catch-all)
3. Todo corre en un solo puerto (8080)
4. La base de datos es Supabase (URL y ANON_KEY como variables de entorno en el backend, hardcodeadas en el frontend)
5. Se despliega en Railway usando Dockerfile (NO nixpacks porque agrega Caddy y rompe el backend)
6. El frontend se precompila localmente y se commitea en git (no se compila en Railway)
7. Las llamadas del frontend al backend usan URLs relativas (API_BASE = '')

Estructura del proyecto:
- / (raíz) → Frontend React + Vite
- /chat-platform/ → Backend Express + TypeScript
- /chat-platform/frontend-dist/ → Frontend compilado (generado por vite build)
- /chat-platform/dist/ → Backend compilado (generado por tsc)
- /Dockerfile → En la raíz del repo
- /railway.toml → En la raíz del repo

Mi Supabase es: [URL_DE_TU_SUPABASE]
Mi anon key es: [TU_ANON_KEY]
```

---

## 1. Estructura del Proyecto

```
mi-proyecto/
├── Dockerfile                          ← Raíz del repo
├── railway.toml                        ← Raíz del repo
├── package.json                        ← Frontend (React + Vite)
├── vite.config.js
├── index.html
├── src/                                ← Código fuente del frontend
│   ├── App.jsx
│   ├── main.jsx
│   ├── components/
│   └── lib/
│       └── customSupabaseClient.js     ← Cliente Supabase del frontend
│
└── chat-platform/                      ← Backend (Express + TypeScript)
    ├── package.json
    ├── tsconfig.server.json
    ├── .env                            ← Variables de entorno (NO commitear en prod)
    ├── frontend-dist/                  ← Frontend compilado (SÍ commitear)
    │   ├── index.html
    │   └── assets/
    ├── public/                         ← Archivos estáticos del backend
    ├── dist/                           ← Backend compilado (NO commitear)
    │   └── server/
    │       └── index.js
    └── src/
        └── server/
            ├── index.ts                ← Servidor Express principal
            ├── config/
            │   └── supabase.ts         ← Cliente Supabase del backend
            ├── routes/
            │   └── miRoutes.ts         ← Rutas API
            └── services/
                └── miService.ts        ← Lógica de negocio
```

---

## 2. Archivos Clave

### 2.1 Dockerfile (en la raíz del repo)

```dockerfile
FROM node:20-alpine

WORKDIR /app

# Copiar backend deps e instalar
COPY chat-platform/package.json chat-platform/package-lock.json ./chat-platform/
RUN cd chat-platform && npm ci --production=false

# Copiar backend source y compilar
COPY chat-platform/src ./chat-platform/src
COPY chat-platform/tsconfig.server.json ./chat-platform/
RUN cd chat-platform && npx tsc -p tsconfig.server.json

# Copiar frontend precompilado
COPY chat-platform/frontend-dist ./chat-platform/frontend-dist

# Copiar archivos públicos del backend (tienda, etc.)
COPY chat-platform/public ./chat-platform/public

# NO copiar .env → Railway inyecta variables de entorno directamente
# Si tenés .env en .gitignore, el COPY falla porque el archivo no existe en el repo

ENV PORT=8080
ENV BOT_MODE=delivery
ENV NODE_ENV=production

EXPOSE 8080

CMD ["node", "chat-platform/dist/server/index.js"]
```

**¿Por qué Dockerfile y no Nixpacks?**
Nixpacks detecta el `index.html` en la raíz y automáticamente agrega **Caddy** como servidor de archivos estáticos. Caddy intercepta TODAS las rutas (incluyendo `/api/*`) y devuelve HTML, por lo que el backend Express nunca recibe las peticiones. Con Dockerfile tenemos control total.

### 2.2 railway.toml (en la raíz del repo)

```toml
[build]
builder = "DOCKERFILE"
dockerfilePath = "Dockerfile"

[deploy]
startCommand = "node chat-platform/dist/server/index.js"
restartPolicyType = "ON_FAILURE"
restartPolicyMaxRetries = 10
```

### 2.3 vite.config.js (frontend)

```js
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    allowedHosts: true,
    // Proxy para desarrollo local: redirige /api al backend
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:8080', ws: true },
    },
  },
  build: {
    outDir: 'chat-platform/frontend-dist',  // ← Compila DENTRO de chat-platform
  },
});
```

### 2.4 Cliente Supabase - Frontend (src/lib/customSupabaseClient.js)

```js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://TU_PROYECTO.supabase.co';
const supabaseAnonKey = 'eyJ...TU_KEY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

> **Nota:** En el frontend se hardcodea porque las variables `VITE_*` se inyectan en build time. Si se precompila localmente, hay que tenerlas disponibles o hardcodear.

### 2.5 Cliente Supabase - Backend (chat-platform/src/server/config/supabase.ts)

```ts
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

let supabaseClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new Error('SUPABASE_URL y SUPABASE_ANON_KEY deben estar configuradas');
    }
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}
```

### 2.6 Servidor Express (chat-platform/src/server/index.ts) - Partes clave

```ts
import * as path from 'path';
import express, { Request, Response } from 'express';
import * as http from 'http';

// Cargar variables de entorno
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const PORT = parseInt(process.env.PORT || '8080', 10);
const app = express();
const httpServer = http.createServer(app);

// ==================== MIDDLEWARE ====================
app.use(express.json());

// ==================== ARCHIVOS ESTÁTICOS ====================
// IMPORTANTE: frontend-dist PRIMERO para que React SPA tome prioridad
// Si public/ también tiene index.html, Express sirve el primero que encuentre
const frontendPath = path.join(__dirname, '../../frontend-dist');
app.use(express.static(frontendPath));

// Archivos públicos del backend (tienda, etc.) - DESPUÉS del frontend
app.use(express.static(path.join(__dirname, '../../public')));

// ==================== RUTAS API ====================
// Todas las rutas API van ANTES del catch-all
import miRoutes from './routes/miRoutes';
app.use(miRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ==================== CATCH-ALL PARA SPA ====================
// DEBE ir AL FINAL, después de todas las rutas API
app.get('*', (req: Request, res: Response) => {
  // Rutas API que no existen → 404 JSON
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'Endpoint no encontrado' });
    return;
  }

  // Todo lo demás → servir el index.html del frontend (SPA routing)
  const frontendIndex = path.join(__dirname, '../../frontend-dist/index.html');
  const fs = require('fs');
  if (fs.existsSync(frontendIndex)) {
    res.sendFile(frontendIndex);
  } else {
    res.status(500).send('Frontend no encontrado');
  }
});

// ==================== ARRANCAR SERVIDOR ====================
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
```

### 2.7 .env del backend (chat-platform/.env)

```env
SUPABASE_URL=https://TU_PROYECTO.supabase.co
SUPABASE_ANON_KEY=eyJ...TU_KEY
```

### 2.8 URLs relativas en el frontend

En TODOS los componentes del frontend que llaman al backend:

```js
// ❌ MAL - URL hardcodeada
const API_BASE = 'https://mi-app-production.up.railway.app';

// ✅ BIEN - URL relativa (funciona en dev con proxy y en prod porque es el mismo servidor)
const API_BASE = '';

// Uso:
const res = await fetch(`${API_BASE}/api/mi-endpoint`, { method: 'POST' });
```

---

## 3. Flujo de Build y Deploy

### 3.1 Desarrollo Local

```bash
# Terminal 1: Backend
cd chat-platform
npm install
set BOT_MODE=delivery   # Windows
node -r ts-node/register src/server/index.ts
# → Backend corriendo en http://localhost:8080

# Terminal 2: Frontend (con proxy al backend)
npm install
npx vite
# → Frontend corriendo en http://localhost:5173, proxy /api → localhost:8080
```

### 3.2 Compilar para Producción

```bash
# 1. Compilar frontend → chat-platform/frontend-dist/
npx vite build

# 2. Compilar backend → chat-platform/dist/
cd chat-platform
npx tsc -p tsconfig.server.json

# 3. Probar todo junto localmente
set BOT_MODE=delivery
set PORT=8080
node dist/server/index.js
# → Abrir http://localhost:8080 - debería servir la app completa
```

### 3.3 Deploy a Railway

```bash
# Commitear el frontend compilado
git add chat-platform/frontend-dist/
git add Dockerfile railway.toml
git commit -m "deploy fullstack"
git push
```

Railway automáticamente:
1. Detecta `railway.toml` → usa `Dockerfile`
2. Instala deps del backend → compila TypeScript
3. Copia frontend precompilado
4. Arranca `node chat-platform/dist/server/index.js`
5. Express sirve frontend + API en puerto 8080

---

## 4. Variables de Entorno en Railway

Configurar en el dashboard de Railway (Settings → Variables):

| Variable | Valor | Descripción |
|----------|-------|-------------|
| `SUPABASE_URL` | `https://xxx.supabase.co` | URL de tu proyecto Supabase |
| `SUPABASE_ANON_KEY` | `eyJ...` | Anon key de Supabase |
| `PORT` | `8080` | Puerto del servidor |
| `BOT_MODE` | `delivery` | Modo de la app (si aplica) |
| `NODE_ENV` | `production` | Entorno |

---

## 5. Errores Comunes y Soluciones

| Error | Causa | Solución |
|-------|-------|----------|
| `Failed to execute 'json' on 'Response': Unexpected end of JSON input` | El frontend recibe HTML en vez de JSON de una ruta `/api/*` | El backend no está corriendo o Caddy/Nixpacks intercepta las rutas. Usar Dockerfile. |
| Nixpacks agrega Caddy | Nixpacks detecta `index.html` en la raíz y asume que es un sitio estático | Usar Dockerfile, nunca Nixpacks para apps fullstack con HTML en la raíz |
| `Cannot find module` al arrancar | `node` se ejecuta desde el directorio equivocado | Verificar rutas relativas con `path.resolve(__dirname, '../../')` |
| Rutas API devuelven HTML | El catch-all SPA está antes de las rutas API en Express | Mover `app.get('*')` al FINAL del archivo, después de todas las rutas |
| RLS error en Supabase | El frontend/backend usa la Supabase incorrecta | Verificar que URL y KEY apunten al proyecto correcto |
| `/` muestra página equivocada | `express.static(public)` está antes de `express.static(frontendPath)` | Poner `frontend-dist` PRIMERO en el orden de static |
| Docker build falla: `.env not found` | `COPY .env` en Dockerfile pero `.env` está en `.gitignore` | Eliminar `COPY .env` del Dockerfile, usar Railway env vars |
| `dh key too small` (AFIP) | Node 20 / OpenSSL 3 rechaza DH keys débiles | Crear `openssl-legacy.cnf` con `SECLEVEL=1` y setear `OPENSSL_CONF` |
| `email rate limit exceeded` (Supabase Auth) | Muchos intentos de signUp | Esperar 1 hora o borrar usuario en Supabase → Users |

---

## 6. Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────┐
│                  Railway (Puerto 8080)           │
│                                                  │
│  ┌─────────────────────────────────────────┐    │
│  │           Express (Node.js)              │    │
│  │                                          │    │
│  │  GET /api/*  → Rutas API (JSON)         │    │
│  │  POST /api/* → Rutas API (JSON)         │    │
│  │  GET /*      → frontend-dist/ (static)  │    │
│  │  GET *       → index.html (SPA catch)   │    │
│  └──────────────────┬──────────────────────┘    │
│                     │                            │
└─────────────────────┼────────────────────────────┘
                      │
                      ▼
         ┌────────────────────────┐
         │    Supabase             │
         │  (Base de datos)        │
         │                         │
         │  - Auth                 │
         │  - Tables (REST API)    │
         │  - Realtime             │
         └────────────────────────┘
```

```
Browser → https://mi-app.up.railway.app/
         → Express sirve index.html + assets (React SPA)
         → React hace fetch('/api/mi-ruta')
         → Express procesa la ruta API
         → Backend consulta Supabase
         → Devuelve JSON al frontend
```

---

## 7. Checklist para Nueva App

- [ ] Crear estructura de carpetas (raíz = frontend, chat-platform/ = backend)
- [ ] Configurar `vite.config.js` con `outDir: 'chat-platform/frontend-dist'` y proxy
- [ ] Crear cliente Supabase en frontend (hardcodeado) y backend (env vars)
- [ ] En Express: `express.static(frontendPath)` ANTES de rutas, catch-all SPA AL FINAL
- [ ] Todas las llamadas del frontend usan `API_BASE = ''` (relativas)
- [ ] Crear `Dockerfile` en la raíz (NO usar Nixpacks)
- [ ] Crear `railway.toml` con `builder = "DOCKERFILE"`
- [ ] Compilar frontend localmente: `npx vite build`
- [ ] Commitear `chat-platform/frontend-dist/` en git
- [ ] Configurar variables de entorno en Railway dashboard
- [ ] NO incluir `COPY .env` en Dockerfile si `.env` está en `.gitignore`
- [ ] `express.static(frontendPath)` ANTES de `express.static(publicPath)` (React SPA primero)
- [ ] Deploy y verificar que `/api/health` devuelve JSON (no HTML)
- [ ] Verificar que `/` muestra el React SPA (no otra página de public/)

---

## 8. Historial de Problemas y Soluciones (RestoGo-Delivery - 16/02/2026)

Registro completo de todos los problemas que surgieron al convertir RestoGo-Delivery en app fullstack y cómo se resolvieron.

### Datos del proyecto
- **Supabase**: `fpiocfqsroszjgesleat.supabase.co`
- **Railway URL**: `restogo-delivery-production.up.railway.app`
- **GitHub**: `alasexpress25-netizen/RestoGo-Delivery`
- **Puerto**: 8080
- **Modo**: delivery

---

### 8.1 Error RLS al guardar config AFIP
**Problema**: Al guardar datos en la tabla `afip_config`, daba error de RLS (Row Level Security).

**Causa**: El frontend (`AdminAfipSetup.jsx`) llamaba a un backend externo de otra app (`restogomax-production-2288.up.railway.app`) que pertenecía a "Alas Delivery Max", no a RestoGo-Delivery. Ese backend usaba otra Supabase distinta.

**Solución**: 
- Se modificó `AdminAfipSetup.jsx` para escribir la config AFIP directamente a Supabase usando el cliente del frontend (`customSupabaseClient.js`), sin pasar por el backend externo.
- El backend solo se usa para operaciones que requieren servidor (certificados, CSR, facturación).

**Commit**: `d5fd72e5` - "feat: AFIP config directo a Supabase, update backend URL, fix RLS error"

---

### 8.2 URL de Supabase incorrecta en el frontend
**Problema**: `customSupabaseClient.js` apuntaba a `ovntbxcbegvthijutdmw.supabase.co` (otra Supabase de otro proyecto).

**Causa**: Se copió la config de otro proyecto y nunca se actualizó.

**Solución**: Se actualizó a `fpiocfqsroszjgesleat.supabase.co` con la anon key correcta.

---

### 8.3 URLs hardcodeadas del backend
**Problema**: Varios componentes del frontend tenían URLs hardcodeadas a `https://restogomax-production-2288.up.railway.app`.

**Causa**: La app originalmente no tenía backend propio, usaba el de otra app.

**Solución**: 
- Se cambió `API_BASE = ''` (URL relativa) en todos los componentes.
- Se actualizó `deliveryMenuService.ts` de la URL `2288` a `049b`.

**Commit**: `63fa5743` - "feat: fullstack monorepo - backend+frontend en Railway, URLs relativas"

---

### 8.4 Puerto incorrecto
**Problema**: El backend usaba puerto 3000 por defecto.

**Causa**: No se cambió el default cuando se migró a Railway (que usa 8080).

**Solución**: Cambiar `const PORT = parseInt(process.env.PORT || '8080', 10)`.

**Commit**: `4648c1e2` - "fix: puerto default 8080"

---

### 8.5 Railway servía HTML para rutas /api/*
**Problema**: `fetch('/api/health')` devolvía HTML en vez de JSON. Error: "Failed to execute 'json' on 'Response': Unexpected end of JSON input".

**Causa raíz**: **Nixpacks detecta `index.html` en la raíz del repo y automáticamente agrega Caddy** como servidor de archivos estáticos. Caddy interceptaba TODAS las rutas (incluyendo `/api/*`) y devolvía HTML antes de que Express pudiera procesarlas.

**Intentos fallidos**:
1. `nixpacks.toml` con `provider = "node"` → Caddy seguía activo
2. Simplificar build para que Railway no detecte HTML → Seguía usando Caddy
3. `Cannot find package '@vitejs/plugin-react'` → Nixpacks intentaba compilar frontend con Vite

**Solución definitiva**: Crear `Dockerfile` en la raíz del repo para bypass completo de Nixpacks/Caddy.

**Commit**: `35a4ddbf` - "fix: usar Dockerfile en vez de nixpacks - elimina Caddy, Node 20"

---

### 8.6 Error AFIP "dh key too small"
**Problema**: El test de homologación AFIP fallaba con error SSL `dh key too small`.

**Causa**: Node 20 usa OpenSSL 3 que por defecto rechaza claves DH débiles (< 2048 bits). AFIP usa claves DH pequeñas en sus servidores de homologación.

**Solución**: 
1. Crear archivo `chat-platform/openssl-legacy.cnf`:
```ini
openssl_conf = openssl_init

[openssl_init]
ssl_conf = ssl_sect

[ssl_sect]
system_default = system_default_sect

[system_default_sect]
CipherString = DEFAULT:@SECLEVEL=1
```
2. En el Dockerfile: `ENV OPENSSL_CONF=/app/chat-platform/openssl-legacy.cnf`

**Commit**: `9d90e02a` - "fix: OpenSSL SECLEVEL=1 para compatibilidad con AFIP"

---

### 8.7 Usuarios y restaurantes duplicados en Supabase
**Problema**: Existían 2 usuarios y 2 restaurantes. El usuario `4ae04e62...` (donpedro@demo.com) estaba vinculado al restaurante equivocado.

**Solución SQL**:
```sql
-- Vincular usuario principal al restaurante correcto
UPDATE profiles SET restaurant_id = 'f0f0f0f0-1111-2222-3333-444444444444' WHERE id = '4ae04e62...';
UPDATE restaurants SET owner_id = '4ae04e62...' WHERE id = 'f0f0f0f0-1111-2222-3333-444444444444';

-- Vincular segundo usuario al restaurante duplicado
UPDATE profiles SET restaurant_id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' WHERE id = '0059c69a...';
UPDATE restaurants SET owner_id = '0059c69a...' WHERE id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
```

---

### 8.8 `express.static` en orden incorrecto — Frontend no se mostraba
**Problema**: La app mostraba la página del "Delivery Bot" (de `public/index.html`) en vez del React SPA al abrir `/`.

**Causa**: En `index.ts`, `express.static(public)` estaba registrado ANTES de `express.static(frontend-dist)`. Como ambas carpetas tenían `index.html`, Express servía el primero que encontraba (el del bot).

```ts
// ❌ MAL — public primero, sirve el bot
app.use(express.static(path.join(__dirname, '../../public')));
app.use(express.static(frontendPath));

// ✅ BIEN — frontend-dist primero, sirve React SPA
app.use(express.static(frontendPath));
app.use(express.static(path.join(__dirname, '../../public')));
```

**Commit**: `2b078970` - "fix: frontend-dist static ANTES de public para que React SPA tome prioridad"

---

### 8.9 Docker build falla: `.env` not found
**Problema**: Railway Docker build fallaba con:
```
[err] failed to compute cache key: "/chat-platform/.env": not found
```

**Causa**: El Dockerfile tenía `COPY chat-platform/.env ./chat-platform/.env` pero el archivo `.env` está en `.gitignore`, por lo tanto no existe en el repositorio de GitHub.

**Solución**: Eliminar la línea `COPY chat-platform/.env` del Dockerfile. Railway inyecta las variables de entorno directamente (configuradas en el dashboard de Railway → Variables).

**Commit**: `d1c10346` - "fix: remover COPY .env del Dockerfile (Railway usa env vars)"

---

### 8.10 Bot removido, tienda conservada
**Problema**: Se eliminaron archivos del bot (chat.html, voice-chat.html, etc.) pero accidentalmente también se borró la tienda.

**Solución**: Se restauró `tienda.html` y `ecommerce-track.html` desde git (`git show HEAD~1:archivo > archivo`) y se restauró la ruta `/tienda/:slug` en el servidor.

**Commits**: 
- `8be1b477` - "fix: remover bot/chat de esta carpeta, solo backend+frontend React SPA"
- `28611a93` - "fix: restaurar tienda (solo se borró el bot)"

---

### 8.11 Catch-all duplicado
**Problema**: Existían DOS catch-all `app.get('*')` en el servidor, uno en la sección principal y otro al final llamado "SPA FALLBACK".

**Causa**: Se fueron acumulando durante las iteraciones de desarrollo.

**Solución**: Se dejó un único catch-all limpio que:
1. Responde 404 JSON para `/api/*` y `/socket.io` no encontrados
2. Sirve `frontend-dist/index.html` para todo lo demás (SPA routing)

---

### Resumen de Commits (en orden cronológico)

| # | Hash | Descripción |
|---|------|-------------|
| 1 | `d5fd72e5` | AFIP config directo a Supabase, update backend URL |
| 2 | `63fa5743` | Fullstack monorepo, URLs relativas, build unificado |
| 3 | `4648c1e2` | Puerto default 8080 |
| 4 | `765bf07f` | SPA catch-all sirve frontend-dist, proxy Vite, fix URL 2288→049b |
| 5 | `f785dbdc` | railway.toml y nixpacks.toml en raíz |
| 6 | `a0c62e33` | Simplificar deploy: solo backend, frontend precompilado |
| 7 | `35a4ddbf` | Dockerfile en vez de nixpacks (elimina Caddy) |
| 8 | `9d90e02a` | OpenSSL SECLEVEL=1 para AFIP |
| 9 | `2b078970` | frontend-dist static ANTES de public |
| 10 | `8be1b477` | Remover bot, solo backend + frontend React SPA |
| 11 | `28611a93` | Restaurar tienda |
| 12 | `d1c10346` | Remover COPY .env del Dockerfile |

---

### Variables de Entorno en Railway (configuración final)

| Variable | Valor |
|----------|-------|
| `SUPABASE_URL` | `https://fpiocfqsroszjgesleat.supabase.co` |
| `SUPABASE_ANON_KEY` | `eyJhbGciOiJIUzI1NiIs...` (la key completa) |
| `PORT` | `8080` |
| `BOT_MODE` | `delivery` |
| `NODE_ENV` | `production` |

---

### Lecciones Aprendidas

1. **NUNCA usar Nixpacks si hay `index.html` en la raíz** → Agrega Caddy automáticamente y rompe el backend
2. **No hacer `COPY .env` en Docker si `.env` está en `.gitignore`** → El archivo no existe en el repo
3. **`express.static` respeta el orden** → La primera carpeta que tenga el archivo solicitado gana. Frontend SIEMPRE primero.
4. **Railway tiene variables de entorno propias** → No necesitás `.env` en el container
5. **OpenSSL 3 en Node 20 rechaza DH keys débiles** → AFIP requiere `SECLEVEL=1`
6. **El frontend se precompila localmente** → No compilar en Railway (evita instalar dependencias de Vite en Docker)
7. **Un solo catch-all al final** → No duplicar `app.get('*')`, causa confusión
