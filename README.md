# Bot Soporte Web - Alas Tecno

Bot de soporte con IA para la página web de Alas Tecno. Versión 2.0 - Plataforma Web (sin WhatsApp).

## 🚀 Características

- **Chat web embebible** - Se integra fácilmente en cualquier sitio web
- **Búsqueda en documentos** - Busca respuestas en archivos .md (gratis, sin IA)
- **IA inteligente** - Usa Groq AI solo cuando es necesario (económico)
- **Múltiples categorías** - Organiza documentos por temas (web, apps, etc.)
- **Widget flotante** - Botón de chat que se puede agregar a cualquier página

## 📁 Estructura de Documentos

```
docs/
├── main/           # Documentos de la web principal
│   ├── bienvenida.md
│   └── preguntas-frecuentes.md
├── apps/           # Documentos sobre aplicaciones
│   ├── service-pro.md
│   ├── problemas-login.md
│   └── problemas-pago.md
└── servicios/      # Otros servicios (opcional)
```

## 🔧 Configuración

### Variables de Entorno

Crea un archivo `.env` con:

```env
PORT=3000
GROQ_API_KEY=tu_groq_api_key
GEMINI_API_KEY=tu_gemini_api_key   # respaldo automático si Groq falla
# GEMINI_MODELS=gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite   # opcional
SUPPORT_EMAIL=soporte@Alas Tecno.com
SITE_NAME=Alas Tecno
ALLOWED_ORIGINS=*
```

### Instalación Local

```bash
npm install
npm run build
npm start
```

### Desarrollo

```bash
npm run dev
```

## 🌐 Deploy en Railway

1. Crea un nuevo proyecto en Railway
2. Conecta tu repositorio de GitHub
3. Agrega las variables de entorno:
   - `GROQ_API_KEY`: Tu API key de Groq
   - `GEMINI_API_KEY`: API key de Google AI Studio (respaldo cuando Groq falla)
   - `GEMINI_MODELS` (opcional): modelos de Gemini en orden de preferencia
   - `SUPPORT_EMAIL`: Email de soporte
   - `SITE_NAME`: Nombre de tu sitio
4. Railway detectará el Dockerfile automáticamente
5. ¡Listo! Tu bot estará en línea

## 📱 Embeber en tu Sitio Web (Hostinger)

Agrega este código antes de `</body>` en tu página:

```html
<script src="https://TU-URL-RAILWAY.up.railway.app/widget.js"></script>
```

### Opciones del Widget

```html
<script 
  src="https://TU-URL.railway.app/widget.js"
  data-position="right"
  data-color="#667eea"
></script>
```

- `data-position`: "right" o "left"
- `data-color`: Color principal del chat

## 📚 Agregar Documentos

1. Crea archivos `.md` en las carpetas de `docs/`
2. Usa formato Markdown
3. El primer `# Título` será usado como título del documento
4. Reinicia el servidor o usa la API `/api/reload-docs`

### Ejemplo de Documento

```markdown
# Título del Documento

## Sección 1
Contenido con **palabras clave** importantes.

### Subsección
- Lista de items
- Que el bot puede encontrar

## Preguntas Frecuentes

### ¿Cómo hago X?
1. Paso uno
2. Paso dos
3. Paso tres
```

## 🔗 URLs Disponibles

- `/` - Panel de administración
- `/chat` - Chat standalone (pantalla completa)
- `/widget.js` - Script para embeber
- `/api/health` - Estado del servidor
- `/api/categories` - Categorías disponibles
- `/api/reload-docs` - Recargar documentos (POST)
- `/api/stats` - Estadísticas

## 📞 Soporte

- Email: soporte@Alas Tecno.com
- Instagram: @Alas Tecno.25
