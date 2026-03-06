# Guía: Deploy de apps Node.js/Express en Hostinger Business

## Descubrimiento clave

**Hostinger Business Web Hosting SÍ soporta Node.js como servidor persistente**, igual que Railway, Render o Fly.io. No es solo hosting estático — corre tu proceso Node.js 24/7.

Esto significa que podés migrar cualquier app Express/Node.js de Railway a Hostinger sin reescribir nada.

---

## Configuración en el panel de Hostinger

### 1. Preset / Framework
Seleccionar: **Express**

### 2. Versión de Node
Seleccionar: **18.x** (más compatible con la mayoría de dependencias)

> ⚠️ Node 22 puede causar incompatibilidades con algunas dependencias. Usar 18 es más seguro.

### 3. Package Manager
Seleccionar: **npm**

### 4. Entry Point
El archivo `.js` que arranca tu servidor Express. Ejemplos:
- `dist/index.js` (si compilás TypeScript)
- `server.js` (si es JavaScript directo)
- `chat-platform/dist/server/index.js` (si está en subcarpeta)

> ⚠️ Este archivo DEBE existir después del build. Si es TypeScript, necesitás compilar primero.

### 5. Output Directory
- Si tu app tiene frontend (Vite/React/Next): `dist`
- Si es solo API sin frontend: dejalo en `null` o vacío

### 6. Variables de entorno
Cargar todas las variables que tenías en Railway en el panel de Hostinger (sección "Importar .env" o agregarlas manualmente).

---

## Cambios obligatorios en tu código

### A. Puerto: DEBE ser 3000

Hostinger asigna el puerto 3000. Tu servidor debe escuchar ahí:

```javascript
const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
```

En las variables de entorno de Hostinger, poner:
```
PORT=3000
```

### B. postinstall: Hostinger NO ejecuta `npm run build`

**Este es el error más común.** Hostinger solo ejecuta `npm install`. Si tu app necesita compilarse (TypeScript, Vite, etc.), tenés que agregar un script `postinstall` en `package.json`:

```json
{
  "scripts": {
    "postinstall": "npm run build",
    "build": "tsc",
    "start": "node dist/index.js"
  }
}
```

El flujo en Hostinger es:
```
npm install → postinstall (automático) → npm run build → Entry Point arranca
```

Sin `postinstall`, los archivos compilados nunca se generan y el servidor no arranca → **503 Service Unavailable**.

### C. Dependencias de build en `dependencies` (NO en `devDependencies`)

Hostinger instala con `npm install --production` (solo `dependencies`). Si tenés TypeScript, Vite, o cualquier herramienta de build en `devDependencies`, NO se va a instalar y el build va a fallar.

**Mover a `dependencies`:**
```json
{
  "dependencies": {
    "typescript": "^5.3.0",
    "@types/node": "^20.10.0",
    "@types/express": "^4.17.21",
    "vite": "^6.2.0",
    "@vitejs/plugin-react": "^4.3.4"
  }
}
```

### D. Engine en package.json

Especificar la versión de Node para evitar sorpresas:

```json
{
  "engines": {
    "node": "^18"
  }
}
```

---

## Checklist de migración Railway → Hostinger

Para cada app, seguí estos pasos:

### Paso 1: Preparar el código

- [ ] `PORT` usa `process.env.PORT || 3000`
- [ ] `package.json` tiene `"postinstall": "npm run build"` (si necesita compilar)
- [ ] TypeScript y herramientas de build están en `dependencies` (no `devDependencies`)
- [ ] `package.json` tiene `"engines": { "node": "^18" }`
- [ ] `package-lock.json` está commiteado en git
- [ ] Host del listen es `'0.0.0.0'` (no `'localhost'` ni `'127.0.0.1'`)

### Paso 2: Configurar Hostinger

- [ ] Framework: **Express**
- [ ] Node: **18.x**
- [ ] Package Manager: **npm**
- [ ] Entry Point: ruta al `.js` compilado (ej: `dist/index.js`)
- [ ] Output Directory: `dist` (si tiene frontend) o vacío
- [ ] Variables de entorno copiadas de Railway
- [ ] Dominio/subdominio configurado

### Paso 3: Deploy

- [ ] Push a GitHub
- [ ] Conectar repo en Hostinger
- [ ] Hacer deploy
- [ ] Verificar que no hay 503

### Paso 4: Verificar

- [ ] La app carga en el navegador
- [ ] Las APIs responden (probar `/api/health` o similar)
- [ ] WebSockets funcionan (si usás Socket.IO)
- [ ] Variables de entorno se leen correctamente

---

## Errores comunes y soluciones

### Error: 503 Service Unavailable

**Causa 1:** El build no se ejecutó → no existe el entry point
```
Solución: Agregar "postinstall": "npm run build" en package.json
```

**Causa 2:** TypeScript/Vite no se instaló (está en devDependencies)
```
Solución: Mover typescript, vite, etc. a dependencies
```

**Causa 3:** Puerto incorrecto
```
Solución: Usar process.env.PORT || 3000, y poner PORT=3000 en env vars
```

**Causa 4:** Node 22 incompatible con alguna dependencia
```
Solución: Cambiar a Node 18 en el panel de Hostinger
```

### Error: "Output Directory not found"

```
Solución: Configurar Output Directory como "dist" en Hostinger
```

### Error: App no encuentra archivos estáticos

Las rutas relativas se resuelven desde `__dirname` del entry point. Verificar que los paths sean correctos:
```javascript
// Si el entry point es dist/server/index.js
// y el frontend está en dist/ (raíz)
const frontendDir = path.join(__dirname, '../../dist');

// Si el entry point es dist/index.js
// y el frontend está en dist/public/
const frontendDir = path.join(__dirname, 'public');
```

---

## Diferencias Railway vs Hostinger

| Aspecto | Railway | Hostinger Express |
|---|---|---|
| Tipo | Container (Docker/Nixpacks) | Node.js managed |
| Build | Automático (detecta build script) | Solo `npm install` (necesita postinstall) |
| Node.js | Cualquier versión | 18.x o 22.x |
| Puerto | Dinámico (variable PORT) | 3000 |
| devDependencies | Se instalan durante build | NO se instalan |
| Escala | Auto-scale, múltiples instancias | 1 instancia fija |
| WebSockets | ✅ | ✅ |
| Background jobs | ✅ | ✅ |
| Precio | ~$5-20/mes por uso | Incluido en plan Business |
| Dominio custom | ✅ | ✅ |
| SSL | Automático | Automático |
| Logs | Panel de Railway | Panel de Hostinger |

---

## Ejemplo completo: package.json listo para Hostinger

```json
{
  "name": "mi-app",
  "version": "1.0.0",
  "engines": {
    "node": "^18"
  },
  "scripts": {
    "dev": "ts-node src/index.ts",
    "build": "tsc",
    "postinstall": "npm run build",
    "start": "node dist/index.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "typescript": "^5.3.0",
    "@types/node": "^20.10.0",
    "@types/express": "^4.17.21"
  }
}
```

---

## Ejemplo: App fullstack (Vite + Express)

Si tu app tiene frontend React/Vite + backend Express:

```json
{
  "scripts": {
    "build": "vite build && cd backend && npm install && npm run build",
    "postinstall": "npm run build",
    "start": "cd backend && node dist/index.js"
  },
  "dependencies": {
    "vite": "^6.2.0",
    "@vitejs/plugin-react": "^4.3.4",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  }
}
```

Configuración Hostinger:
- Entry point: `backend/dist/index.js`
- Output directory: `dist`
- El servidor Express sirve el frontend como archivos estáticos

---

*Documento generado basado en la experiencia de migrar RestoGo de Railway a Hostinger Business - Marzo 2026*
