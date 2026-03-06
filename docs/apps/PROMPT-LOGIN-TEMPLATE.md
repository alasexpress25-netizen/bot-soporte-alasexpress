# Prompt para IA: Implementar Login con Confirmación de Email (Supabase + React)

Copiá todo este texto y pegalo en tu asistente de IA para que implemente el mismo sistema de login en otra app.

---

## PROMPT PARA IA:

Necesito que implementes un sistema de autenticación completo con Supabase Auth en mi app React. El sistema debe tener:

### ARQUITECTURA DEL LOGIN

**3 tabs en la pantalla de login:**
1. **Iniciar Sesión** — para usuarios ya registrados
2. **Registrarse** — para nuevos usuarios (crea cuenta + negocio/organización)
3. **Acceso Clientes** — acceso público por código/slug (sin auth)

### FLUJO DE REGISTRO (IMPORTANTE — leer todo)

El registro tiene 2 fases separadas porque Supabase con confirmación de email NO crea sesión hasta que el usuario confirme:

**Fase 1: signUp (al hacer click en "Crear mi negocio")**
```javascript
const { data, error } = await supabase.auth.signUp({
  email,
  password,
  options: {
    data: {
      // Guardar datos del negocio en metadata del usuario
      // porque NO podemos insertar en la BD aún (auth.uid() es NULL)
      business_name: businessName,
      business_email: email,
    },
  },
});
```

**Después del signUp exitoso:**
- NO intentar insertar en la BD (da error de RLS porque no hay sesión)
- Mostrar pantalla de "Revisá tu email" con:
  - Ícono de sobre/email (color verde)
  - Título: "¡Revisá tu email!"
  - Texto: "Te enviamos un email de confirmación a **{email}**"
  - 3 pasos visuales con checks:
    1. "Abrí tu bandeja de entrada"
    2. "Buscá el email de [NombreApp]"
    3. "Hacé click en 'Confirmar mi cuenta'"
  - Botón: "Ya confirmé, iniciar sesión" → te lleva al tab de Login
  - Texto chico: "¿No lo ves? Revisá la carpeta de spam"

**Fase 2: Auto-crear negocio al primer login (después de confirmar email)**
```javascript
const fetchBusiness = async (userId, userObj) => {
  // 1. Buscar si ya tiene negocio
  const { data } = await supabase
    .from('businesses')
    .select('*')
    .eq('owner_id', userId)
    .single();

  if (data) {
    // Ya tiene negocio, usarlo
    setBusiness(data);
  } else {
    // 2. No tiene → leer metadata del usuario y crearlo
    const meta = userObj?.user_metadata;
    if (meta?.business_name) {
      const slug = meta.business_name
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const { data: newBiz } = await supabase
        .from('businesses')
        .insert({
          owner_id: userId,
          name: meta.business_name,
          slug,
          email: meta.business_email || userObj?.email || '',
          // ... otros campos por defecto
        })
        .select()
        .single();

      if (newBiz) setBusiness(newBiz);
    }
  }
};
```

**Esta función se llama desde 2 lugares:**
```javascript
// 1. Al cargar la app (si hay sesión guardada)
supabase.auth.getSession().then(({ data: { session } }) => {
  if (session?.user) {
    fetchBusiness(session.user.id, session.user);
  }
});

// 2. Al cambiar estado de auth (login, logout, etc.)
supabase.auth.onAuthStateChange((_event, session) => {
  if (session?.user) {
    fetchBusiness(session.user.id, session.user);
  }
});
```

### FLUJO COMPLETO VISUAL

```
Usuario → "Crear mi negocio"
  → supabase.auth.signUp() con metadata
  → Pantalla "Revisá tu email"
  → Usuario confirma email (click en link del mail)
  → Redirige a la app (Site URL configurado en Supabase)
  → Usuario hace login con email/password
  → fetchBusiness() → no encuentra → lee metadata → INSERT business
  → Entra al panel admin con su negocio creado
```

### CONFIGURACIÓN EN SUPABASE DASHBOARD

Después de implementar el código, hay que configurar estas cosas en el Dashboard de Supabase:

#### 1. Authentication → URL Configuration
- **Site URL**: `https://TU-APP.up.railway.app` (la URL de tu app en producción)
- **Redirect URLs**: agregar `https://TU-APP.up.railway.app/**`

#### 2. Authentication → Email Templates → Confirm Sign Up
**Subject:**
```
Confirmá tu cuenta en [NombreApp]
```

**Body (HTML):**
```html
<h2>Bienvenido a [NombreApp] 🗓️</h2>

<p>Gracias por registrarte. Confirmá tu email haciendo click en el siguiente enlace:</p>

<p><a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:12px 24px;background-color:#7C3AED;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Confirmar mi cuenta</a></p>

<p style="color:#666;font-size:12px;">Si no creaste esta cuenta, ignorá este email.</p>

<p style="color:#999;font-size:11px;">— Equipo [NombreApp]</p>
```

> **IMPORTANTE:** `{{ .ConfirmationURL }}` es una variable de Supabase que se reemplaza automáticamente con el link de confirmación. NO la cambies.

#### 3. Authentication → Email Templates → Reset Password
**Subject:**
```
Restablecé tu contraseña en [NombreApp]
```

**Body (HTML):**
```html
<h2>Restablecer contraseña 🔒</h2>

<p>Recibimos una solicitud para restablecer tu contraseña. Hacé click en el siguiente enlace:</p>

<p><a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:12px 24px;background-color:#7C3AED;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Restablecer contraseña</a></p>

<p style="color:#666;font-size:12px;">Si no solicitaste esto, ignorá este email.</p>

<p style="color:#999;font-size:11px;">— Equipo [NombreApp]</p>
```

#### 4. RLS Policies (Row Level Security)
La tabla `businesses` necesita esta policy para que el owner pueda crear su negocio:
```sql
-- El owner puede hacer todo con su negocio
CREATE POLICY "owners_manage_business" ON businesses
  FOR ALL USING (owner_id = auth.uid());

-- Usuarios autenticados pueden crear un negocio
CREATE POLICY "users_create_business" ON businesses
  FOR INSERT WITH CHECK (owner_id = auth.uid());
```

### TRADUCCIONES (si la app es multi-idioma)

```javascript
// Español
"auth.checkEmail": "¡Revisá tu email!",
"auth.confirmationSent": "Te enviamos un email de confirmación a",
"auth.confirmStep1": "Abrí tu bandeja de entrada",
"auth.confirmStep2": "Buscá el email de [NombreApp]",
"auth.confirmStep3": "Hacé click en \"Confirmar mi cuenta\"",
"auth.goToLogin": "Ya confirmé, iniciar sesión",
"auth.checkSpam": "¿No lo ves? Revisá la carpeta de spam o correo no deseado.",

// English
"auth.checkEmail": "Check your email!",
"auth.confirmationSent": "We sent a confirmation email to",
"auth.confirmStep1": "Open your inbox",
"auth.confirmStep2": "Look for the [AppName] email",
"auth.confirmStep3": "Click \"Confirm my account\"",
"auth.goToLogin": "Already confirmed, log in",
"auth.checkSpam": "Can't find it? Check your spam or junk folder.",

// Português
"auth.checkEmail": "Verifique seu email!",
"auth.confirmationSent": "Enviamos um email de confirmação para",
"auth.confirmStep1": "Abra sua caixa de entrada",
"auth.confirmStep2": "Procure o email do [NomeApp]",
"auth.confirmStep3": "Clique em \"Confirmar minha conta\"",
"auth.goToLogin": "Já confirmei, fazer login",
"auth.checkSpam": "Não encontrou? Verifique a pasta de spam ou lixo eletrônico.",
```

### COMPONENTE REACT DE LA PANTALLA DE CONFIRMACIÓN

```jsx
{emailSent && (
  <div className="text-center space-y-5 py-4">
    {/* Ícono */}
    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mx-auto">
      <Mail className="w-8 h-8 text-green-600" />
    </div>
    
    {/* Título y email */}
    <div>
      <h3 className="text-lg font-semibold">{t('auth.checkEmail')}</h3>
      <p className="text-sm text-gray-500 mt-2">
        {t('auth.confirmationSent')}{' '}
        <span className="font-medium text-violet-600">{registeredEmail}</span>
      </p>
    </div>

    {/* Pasos */}
    <div className="bg-violet-50 rounded-xl p-4 text-left space-y-2">
      <div className="flex items-start gap-2">
        <CheckCircle className="w-4 h-4 text-violet-600 mt-0.5" />
        <p className="text-sm">{t('auth.confirmStep1')}</p>
      </div>
      <div className="flex items-start gap-2">
        <CheckCircle className="w-4 h-4 text-violet-600 mt-0.5" />
        <p className="text-sm">{t('auth.confirmStep2')}</p>
      </div>
      <div className="flex items-start gap-2">
        <CheckCircle className="w-4 h-4 text-violet-600 mt-0.5" />
        <p className="text-sm">{t('auth.confirmStep3')}</p>
      </div>
    </div>

    {/* Botón ir a login */}
    <Button onClick={() => { setEmailSent(false); setActiveTab('login'); }}>
      {t('auth.goToLogin')} →
    </Button>

    {/* Spam warning */}
    <p className="text-xs text-gray-400">{t('auth.checkSpam')}</p>
  </div>
)}
```

### VARIABLES DE ESTADO NECESARIAS

```javascript
const [emailSent, setEmailSent] = useState(false);
const [registeredEmail, setRegisteredEmail] = useState('');
```

### handleRegister ACTUALIZADO

```javascript
const handleRegister = async (e) => {
  e.preventDefault();
  if (password.length < 6) {
    toast({ title: t('auth.passwordMinLength'), variant: 'destructive' });
    return;
  }
  setLoading(true);
  try {
    await registerBusiness(email, password, businessName);
    setRegisteredEmail(email);
    setEmailSent(true); // ← muestra la pantalla de confirmación
  } catch (err) {
    toast({ title: t('auth.registerError'), description: err.message, variant: 'destructive' });
  } finally {
    setLoading(false);
  }
};
```

### ERRORES COMUNES Y SOLUCIONES

| Error | Causa | Solución |
|-------|-------|----------|
| `email rate limit exceeded` | Muchos intentos de signUp al mismo email | Esperar 1 hora o borrar el usuario en Supabase → Users |
| `For security purposes, you can only request this after 50 seconds` | Rate limit de Supabase Auth | Esperar 50 segundos |
| `new row violates row-level security policy for table "businesses"` | Intentar INSERT en BD sin sesión activa (email no confirmado) | Usar el patrón de metadata + auto-crear en primer login |
| Email redirige a localhost:3000 | Site URL no configurado | Cambiar Site URL en Supabase → Auth → URL Configuration |

### DEPLOY EN RAILWAY CON DOCKER

Si usás Docker + Vite, las variables `VITE_*` se necesitan en **build time**:

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf.template
ENV PORT=80
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Y en **nginx.conf** usar `${PORT}` para Railway:
```nginx
server {
    listen ${PORT};
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Configurar las variables en **Railway → Variables**:
- `VITE_SUPABASE_URL` = tu URL de Supabase
- `VITE_SUPABASE_ANON_KEY` = tu anon key

---

**Reemplazá `[NombreApp]` / `[AppName]` / `[NomeApp]` con el nombre real de tu aplicación.**
