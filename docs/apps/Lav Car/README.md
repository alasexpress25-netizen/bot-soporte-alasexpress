# Lav-Pro 🚗💧
Archivo Readme
Sistema de gestión integral para lavaderos de autos - **Multitenant y Multirol**

## 📋 Descripción

Lav-Pro es una aplicación web completa para la gestión de lavaderos de autos, diseñada con arquitectura multitenant que permite a múltiples empresas operar de forma independiente en la misma plataforma.

### Características principales:

- ✅ **Multitenant**: Cada lavadero tiene su propio espacio aislado identificado por `empresaId`
- ✅ **Multirol**: Tres tipos de usuarios (Cliente, Lavador, Administrador)
- ✅ **Sistema QR**: Los clientes acceden mediante código QR único del lavadero
- ✅ **Menú de servicios**: Gestión completa de servicios con código, descripción y precio
- ✅ **Pedidos en tiempo real**: Notificaciones instantáneas al administrador
- ✅ **Pagos flexibles**: Soporte para transferencia bancaria y efectivo
- ✅ **Suscripciones**: Integración con Mercado Pago para planes mensuales/semestrales

---

## 🏗️ Arquitectura

```
Lav-Pro/
├── server/                    # Backend Node.js + Express
│   ├── index.js              # Punto de entrada del servidor
│   ├── database/
│   │   ├── connection.js     # Configuración Sequelize + PostgreSQL
│   │   ├── models/           # Modelos de datos
│   │   │   ├── Empresa.js
│   │   │   ├── Usuario.js
│   │   │   ├── Vehiculo.js
│   │   │   ├── Servicio.js
│   │   │   ├── Pedido.js
│   │   │   ├── PedidoDetalle.js
│   │   │   ├── Notificacion.js
│   │   │   └── index.js
│   │   ├── migrate.js        # Script de migración
│   │   └── seed.js           # Datos de ejemplo
│   ├── middlewares/
│   │   ├── auth.middleware.js
│   │   └── validators.js
│   └── routes/
│       ├── auth.routes.js
│       ├── empresa.routes.js
│       ├── vehiculo.routes.js
│       ├── servicio.routes.js
│       ├── pedido.routes.js
│       ├── suscripcion.routes.js
│       ├── admin.routes.js
│       └── notificacion.routes.js
│
└── client/                    # Frontend React
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   │   ├── admin/        # Panel de administración
    │   │   └── cliente/      # Vista del cliente
    │   └── services/
    └── tailwind.config.js
```

---

## 🗄️ Modelo de Datos

### Diagrama de entidades:

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Empresa   │────<│   Usuario   │     │  Vehiculo   │
└─────────────┘     └─────────────┘     └─────────────┘
       │                                       │
       │            ┌─────────────┐            │
       └───────────>│   Pedido    │<───────────┘
                    └─────────────┘
                           │
                    ┌──────┴──────┐
                    │             │
             ┌──────┴────┐  ┌─────┴──────┐
             │PedidoDetalle│  │Notificacion│
             └─────────────┘  └────────────┘
                    │
             ┌──────┴────┐
             │  Servicio │
             └───────────┘
```

### Tablas principales:

| Tabla | Descripción |
|-------|-------------|
| `empresas` | Lavaderos registrados con datos bancarios y configuración |
| `usuarios` | Empleados con roles (administrador, lavador) |
| `vehiculos` | Vehículos registrados con patente única por empresa |
| `servicios` | Catálogo de servicios del lavadero |
| `pedidos` | Órdenes de trabajo con estado y pago |
| `pedido_detalles` | Líneas de detalle de cada pedido |
| `notificaciones` | Sistema de alertas en tiempo real |

---

## 🔐 Sistema de Roles

### 1. **Administrador**
- Acceso con PIN (default: `1234`)
- Gestión completa del lavadero
- Dashboard con métricas
- CRUD de servicios
- Visualización de pedidos
- Configuración de datos bancarios
- Generación de QR

### 2. **Lavador** (próximamente)
- Ver pedidos asignados
- Actualizar estado del trabajo
- Marcar servicios completados

### 3. **Cliente**
- Acceso vía QR (sin registro)
- Selección de servicios
- Realización de pedidos
- Opciones de pago

---

## 💳 Sistema de Pagos

### Transferencia Bancaria
El cliente ve los datos de la empresa:
- CBU
- Alias
- Titular
- Monto a transferir

### Efectivo
El cliente indica que pagará al retirar el vehículo.

### Notificaciones en tiempo real
Cuando el cliente confirma el pago, el administrador recibe una notificación instantánea via Socket.io.

---

## 🚀 Instalación Local

### Prerrequisitos

- Node.js v18+
- PostgreSQL 14+
- npm o yarn

### 1. Clonar repositorio

```bash
git clone https://github.com/tu-usuario/lav-pro.git
cd lav-pro
```

### 2. Configurar Backend

```bash
cd server
npm install
```

Crear archivo `.env`:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=lavpro
DB_USER=postgres
DB_PASSWORD=tu_password

# JWT
JWT_SECRET=tu_clave_secreta_muy_segura_123
JWT_EXPIRES_IN=7d

# Frontend URL
CLIENT_URL=http://localhost:3000
```

### 3. Crear Base de Datos

```bash
# En PostgreSQL
createdb lavpro

# Ejecutar migraciones
npm run migrate

# (Opcional) Cargar datos de ejemplo
npm run seed
```

### 4. Configurar Frontend

```bash
cd ../client
npm install
```

### 5. Iniciar aplicación

```bash
# Terminal 1 - Backend
cd server
npm run dev

# Terminal 2 - Frontend
cd client
npm start
```

La aplicación estará disponible en:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

---

## ☁️ Despliegue en Azure

### Opción A: Azure App Service (Recomendado para producción)

#### 1. Crear recursos en Azure

```bash
# Instalar Azure CLI
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash

# Login
az login

# Crear grupo de recursos
az group create --name lavpro-rg --location eastus

# Crear servidor PostgreSQL
az postgres flexible-server create \
  --resource-group lavpro-rg \
  --name lavpro-db \
  --admin-user adminuser \
  --admin-password TuPasswordSeguro123! \
  --sku-name Standard_B1ms \
  --tier Burstable \
  --version 14

# Crear App Service Plan
az appservice plan create \
  --name lavpro-plan \
  --resource-group lavpro-rg \
  --sku B1 \
  --is-linux

# Crear Web App para Backend
az webapp create \
  --resource-group lavpro-rg \
  --plan lavpro-plan \
  --name lavpro-api \
  --runtime "NODE:18-lts"

# Crear Storage Account para Frontend (Static Web App)
az staticwebapp create \
  --name lavpro-frontend \
  --resource-group lavpro-rg \
  --location eastus
```

#### 2. Configurar variables de entorno

```bash
az webapp config appsettings set \
  --resource-group lavpro-rg \
  --name lavpro-api \
  --settings \
    NODE_ENV=production \
    DB_HOST=lavpro-db.postgres.database.azure.com \
    DB_NAME=lavpro \
    DB_USER=adminuser \
    DB_PASSWORD=TuPasswordSeguro123! \
    JWT_SECRET=clave-super-secreta-produccion \
    CLIENT_URL=https://lavpro-frontend.azurestaticapps.net
```

#### 3. Desplegar Backend

```bash
cd server
zip -r deploy.zip . -x "node_modules/*"
az webapp deploy \
  --resource-group lavpro-rg \
  --name lavpro-api \
  --src-path deploy.zip \
  --type zip
```

#### 4. Desplegar Frontend

```bash
cd client
npm run build
az staticwebapp upload \
  --name lavpro-frontend \
  --resource-group lavpro-rg \
  --app-location ./build
```

---

### Opción B: Azure VM (Budget - Similar a J1)

Para despliegues más económicos usando una VM.

#### 1. Crear VM

```bash
# Crear VM con Ubuntu
az vm create \
  --resource-group lavpro-rg \
  --name lavpro-vm \
  --image Ubuntu2204 \
  --size Standard_B1s \
  --admin-username azureuser \
  --generate-ssh-keys \
  --public-ip-sku Standard

# Abrir puertos necesarios
az vm open-port --port 80 --resource-group lavpro-rg --name lavpro-vm
az vm open-port --port 443 --resource-group lavpro-rg --name lavpro-vm --priority 1100
az vm open-port --port 5000 --resource-group lavpro-rg --name lavpro-vm --priority 1200
```

#### 2. Conectar a la VM

```bash
# Obtener IP pública
az vm show -d -g lavpro-rg -n lavpro-vm --query publicIps -o tsv

# Conectar SSH
ssh azureuser@<IP_PUBLICA>
```

#### 3. Instalar dependencias en la VM

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Instalar PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Instalar Nginx
sudo apt install -y nginx

# Instalar PM2 (Process Manager)
sudo npm install -g pm2
```

#### 4. Configurar PostgreSQL

```bash
sudo -u postgres psql

# En psql:
CREATE DATABASE lavpro;
CREATE USER lavpro_user WITH ENCRYPTED PASSWORD 'tu_password_seguro';
GRANT ALL PRIVILEGES ON DATABASE lavpro TO lavpro_user;
\q
```

#### 5. Clonar y configurar proyecto

```bash
cd /var/www
sudo git clone https://github.com/tu-usuario/lav-pro.git
sudo chown -R azureuser:azureuser lav-pro
cd lav-pro

# Configurar Backend
cd server
cp .env.example .env
nano .env  # Editar con las credenciales correctas
npm install
npm run migrate

# Configurar Frontend
cd ../client
npm install
npm run build
```

#### 6. Configurar Nginx

```bash
sudo nano /etc/nginx/sites-available/lavpro
```

```nginx
server {
    listen 80;
    server_name tu-dominio.com;

    # Frontend React
    location / {
        root /var/www/lav-pro/client/build;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket para notificaciones
    location /socket.io {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/lavpro /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 7. Iniciar con PM2

```bash
cd /var/www/lav-pro/server
pm2 start index.js --name lavpro-api
pm2 save
pm2 startup
```

---

## 🔒 SSL con Let's Encrypt (Producción)

```bash
# Instalar Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtener certificado
sudo certbot --nginx -d tu-dominio.com

# Auto-renovación
sudo systemctl enable certbot.timer
```

---

## 📱 Flujo de Usuario

### Cliente (via QR)

```
1. Escanea QR del lavadero
         ↓
2. Ingresa patente del vehículo
         ↓
3. Selecciona servicios del menú
         ↓
4. Confirma pedido
         ↓
5. Elige método de pago
         ↓
6. Transferencia → Ve datos bancarios → Confirma
   Efectivo → Confirma que pagará al retirar
         ↓
7. Recibe confirmación
```

### Administrador

```
1. Login con email/PIN
         ↓
2. Dashboard con métricas
         ↓
3. Recibe notificaciones de pagos en tiempo real
         ↓
4. Gestiona servicios, pedidos, reportes
         ↓
5. Genera QR para compartir
```

---

## 📊 API Endpoints

### Autenticación
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/auth/register` | Registrar empresa |
| POST | `/api/auth/login` | Login empresa |
| POST | `/api/auth/cliente` | Login cliente (QR) |
| GET | `/api/auth/me` | Datos del usuario actual |

### Servicios
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/servicios` | Listar servicios |
| POST | `/api/servicios` | Crear servicio |
| PUT | `/api/servicios/:id` | Actualizar servicio |
| DELETE | `/api/servicios/:id` | Eliminar servicio |

### Pedidos
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/pedidos` | Listar pedidos |
| POST | `/api/pedidos` | Crear pedido |
| PUT | `/api/pedidos/:id/estado` | Actualizar estado |
| POST | `/api/pedidos/:id/pago` | Registrar pago |

### Admin
| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/admin/verify-pin` | Verificar PIN |
| PUT | `/api/admin/pin` | Cambiar PIN |
| GET | `/api/admin/dashboard` | Métricas |
| GET | `/api/admin/qr` | Generar QR |

---

## 💰 Planes de Suscripción

Los lavaderos deben suscribirse para usar la plataforma.

### Plan Mensual
- **Precio**: $X/mes
- [Link de suscripción](https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=6616e80e74b94709a683405224de52c1)

### Plan Semestral
- **Precio**: $X/semestre (ahorro del 20%)
- [Link de suscripción](https://www.mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=46ab9da807c6405c9f7d7e243f540d77)

---

## 🛠️ Scripts Disponibles

### Backend (`server/`)
```bash
npm run dev      # Desarrollo con nodemon
npm start        # Producción
npm run migrate  # Ejecutar migraciones
npm run seed     # Cargar datos de ejemplo
```

### Frontend (`client/`)
```bash
npm start        # Desarrollo
npm run build    # Build producción
npm test         # Tests
```

---

## 🤝 Contribuir

1. Fork el proyecto
2. Crea tu branch (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -m 'Agregar nueva funcionalidad'`)
4. Push al branch (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

---

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.

---

## 👥 Soporte

Para soporte o consultas:
- � WhatsApp: +54 9 11 3465-9651
- �📧 Email: soporte@lavpro.com
- 📱 WhatsApp: +54 9 XXX XXX XXXX

---

**Desarrollado con ❤️ para lavaderos de Argentina 🇦🇷**
