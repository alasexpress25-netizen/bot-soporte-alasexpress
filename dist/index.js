"use strict";
/**
 * Bot de Soporte Web para Alas Tecno
 * Versión 2.0 - Plataforma Web (sin WhatsApp)
 *
 * Características:
 * - Chat web embebible en cualquier sitio
 * - Busca soluciones en documentos de ayuda (GRATIS)
 * - Usa IA solo cuando es necesario (económico)
 * - Organización de documentos por carpetas
 * - Widget embebible para Hostinger
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const path = __importStar(require("path"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const http = __importStar(require("http"));
const socket_io_1 = require("socket.io");
const uuid_1 = require("uuid");
const supportService_1 = require("./services/supportService");
// Cargar variables de entorno
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const PORT = parseInt(process.env.PORT || '3000', 10);
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'contacto@alastecno.com';
const SITE_NAME = process.env.SITE_NAME || 'Alas Tecno';
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(',') || ['*'];
console.log(`
╔════════════════════════════════════════════════════════════╗
║         🌐 Bot Soporte Web - ${SITE_NAME.padEnd(26)}║
║                                                            ║
║  Versión: 2.0 (Plataforma Web)                             ║
║  Puerto: ${PORT.toString().padEnd(47)}║
╚════════════════════════════════════════════════════════════╝
`);
// Inicializar IA y documentos
(0, supportService_1.initializeAI)();
// ==================== SERVIDOR EXPRESS + SOCKET.IO ====================
const app = (0, express_1.default)();
const httpServer = http.createServer(app);
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: ALLOWED_ORIGINS,
        methods: ["GET", "POST"]
    }
});
const publicPath = path.join(__dirname, '..', 'public');
app.use((0, cors_1.default)({ origin: ALLOWED_ORIGINS }));
app.use(express_1.default.json());
app.use(express_1.default.static(publicPath));
const chatSessions = new Map();
// Limpiar sesiones inactivas cada hora
setInterval(() => {
    const now = new Date();
    for (const [id, session] of chatSessions) {
        const inactiveMinutes = (now.getTime() - session.lastActivity.getTime()) / 60000;
        if (inactiveMinutes > 60) {
            chatSessions.delete(id);
            console.log(`🗑️ Sesión ${id.substring(0, 8)} eliminada por inactividad`);
        }
    }
}, 60 * 60 * 1000);
// ==================== RUTAS API ====================
// Página principal - Chat embebido
app.get('/', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
});
// Chat standalone
app.get('/chat', (req, res) => {
    res.sendFile(path.join(publicPath, 'chat.html'));
});
// Widget embebible (JavaScript)
app.get('/widget.js', (req, res) => {
    res.sendFile(path.join(publicPath, 'widget.js'));
});
// API: Estado del bot
app.get('/api/health', (req, res) => {
    res.json({
        status: 'online',
        version: '2.0.0',
        siteName: SITE_NAME,
        timestamp: new Date().toISOString()
    });
});
// API: Categorías disponibles
app.get('/api/categories', (req, res) => {
    const categories = (0, supportService_1.getAvailableCategories)();
    res.json({ categories });
});
// API: Recargar documentos de ayuda
app.post('/api/reload-docs', (req, res) => {
    (0, supportService_1.reloadDocuments)();
    res.json({ success: true, message: 'Documentos recargados' });
});
// API: Estadísticas (para admin)
app.get('/api/stats', (req, res) => {
    res.json({
        activeSessions: chatSessions.size,
        totalMessages: Array.from(chatSessions.values()).reduce((sum, s) => sum + s.messages.length, 0),
        categories: (0, supportService_1.getAvailableCategories)()
    });
});
// ==================== SOCKET.IO - CHAT EN TIEMPO REAL ====================
io.on('connection', (socket) => {
    console.log(`🔌 Cliente conectado: ${socket.id}`);
    // Iniciar chat
    socket.on('start_chat', async (data) => {
        const sessionId = (0, uuid_1.v4)();
        const userName = data.userName || 'Visitante';
        const category = data.category || 'main';
        const language = data.language || 'es';
        const session = {
            id: sessionId,
            userName,
            category,
            language, // Guardar idioma en la sesión
            messages: [],
            createdAt: new Date(),
            lastActivity: new Date()
        };
        chatSessions.set(sessionId, session);
        socket.join(sessionId);
        // Enviar mensaje de bienvenida en el idioma del usuario
        const welcomeMsg = (0, supportService_1.getWelcomeMessage)(userName, category, language);
        session.messages.push({ role: 'bot', content: welcomeMsg, timestamp: new Date() });
        socket.emit('chat_started', {
            sessionId,
            message: welcomeMsg,
            categories: (0, supportService_1.getAvailableCategories)()
        });
        console.log(`💬 Chat iniciado: ${sessionId.substring(0, 8)} - ${userName} (${category}) [${language}]`);
    });
    // Mensaje del usuario
    socket.on('user_message', async (data) => {
        const session = chatSessions.get(data.sessionId);
        if (!session) {
            socket.emit('error', { message: 'Sesión no encontrada. Iniciá un nuevo chat.' });
            return;
        }
        const userMessage = data.message.trim();
        if (!userMessage)
            return;
        session.lastActivity = new Date();
        session.messages.push({ role: 'user', content: userMessage, timestamp: new Date() });
        // Indicador de escritura
        socket.emit('bot_typing', { typing: true });
        try {
            // Procesar mensaje - usar idioma de la sesión y sessionId
            const response = await (0, supportService_1.handleSupportMessage)(userMessage, session.userName, session.category || 'main', SUPPORT_EMAIL, session.language, // Pasar idioma de la sesión
            session.id // Pasar sessionId para mantener estado de conversación
            );
            session.messages.push({ role: 'bot', content: response.message, timestamp: new Date() });
            socket.emit('bot_typing', { typing: false });
            socket.emit('bot_message', {
                message: response.message,
                foundInDocs: response.found,
                needsHuman: response.needsHumanSupport,
                category: response.category
            });
            if (response.needsHumanSupport) {
                console.log(`🔔 Ticket derivado a humano - ${session.userName}`);
            }
        }
        catch (error) {
            console.error('❌ Error procesando mensaje:', error);
            socket.emit('bot_typing', { typing: false });
            socket.emit('bot_message', {
                message: '¡Ups! Tuve un problema técnico. Por favor intentá de nuevo.',
                foundInDocs: false,
                needsHuman: true
            });
        }
    });
    // Cambiar categoría
    socket.on('change_category', (data) => {
        const session = chatSessions.get(data.sessionId);
        if (session) {
            session.category = data.category;
            session.lastActivity = new Date();
            socket.emit('category_changed', { category: data.category });
            console.log(`📁 Categoría cambiada: ${session.userName} -> ${data.category}`);
        }
    });
    // Desconexión
    socket.on('disconnect', () => {
        console.log(`🔌 Cliente desconectado: ${socket.id}`);
    });
});
// ==================== INICIAR SERVIDOR ====================
httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`
🌐 Servidor iniciado en puerto ${PORT}

📱 URLs disponibles:
   - Chat Principal: http://localhost:${PORT}/
   - Chat Standalone: http://localhost:${PORT}/chat
   - Widget Script: http://localhost:${PORT}/widget.js
   - API Health: http://localhost:${PORT}/api/health
   - Categorías: http://localhost:${PORT}/api/categories

📝 Para embeber en Hostinger:
   <script src="https://TU-DOMINIO-RAILWAY/widget.js"></script>
`);
});
//# sourceMappingURL=index.js.map