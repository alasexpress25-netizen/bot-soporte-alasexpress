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

import * as path from 'path';
import express from 'express';
import cors from 'cors';
import * as http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import {
    initializeAI,
    handleSupportMessage,
    getWelcomeMessage,
    reloadDocuments,
    getAvailableCategories
} from './services/supportService';
import { Request, Response } from 'express';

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
initializeAI();

// ==================== SERVIDOR EXPRESS + SOCKET.IO ====================

const app = express();
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
    cors: {
        origin: ALLOWED_ORIGINS,
        methods: ["GET", "POST"]
    }
});

const publicPath = path.join(__dirname, '..', 'public');
app.use(cors({ origin: ALLOWED_ORIGINS }));
app.use(express.json());
app.use(express.static(publicPath));

// ==================== SESIONES DE CHAT ====================

interface ChatSession {
    id: string;
    userName: string;
    category?: string;
    language?: string;
    context?: 'lavisual' | 'alastecno'; // 👈 NUEVO: contexto del widget
    messages: { role: 'user' | 'bot'; content: string; timestamp: Date }[];
    createdAt: Date;
    lastActivity: Date;
}

const chatSessions = new Map<string, ChatSession>();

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
app.get('/', (req: Request, res: Response) => {
    res.sendFile(path.join(publicPath, 'index.html'));
});

// Chat standalone
app.get('/chat', (req: Request, res: Response) => {
    res.sendFile(path.join(publicPath, 'chat.html'));
});

// Widget embebible (JavaScript)
app.get('/widget.js', (req: Request, res: Response) => {
    res.sendFile(path.join(publicPath, 'widget.js'));
});

// API: Estado del bot
app.get('/api/health', (req: Request, res: Response) => {
    res.json({
        status: 'online',
        version: '2.0.0',
        siteName: SITE_NAME,
        timestamp: new Date().toISOString()
    });
});

// API: Categorías disponibles
app.get('/api/categories', (req: Request, res: Response) => {
    const categories = getAvailableCategories();
    res.json({ categories });
});

// API: Recargar documentos de ayuda
app.post('/api/reload-docs', (req: Request, res: Response) => {
    reloadDocuments();
    res.json({ success: true, message: 'Documentos recargados' });
});

// API: Estadísticas (para admin)
app.get('/api/stats', (req: Request, res: Response) => {
    res.json({
        activeSessions: chatSessions.size,
        totalMessages: Array.from(chatSessions.values()).reduce((sum, s) => sum + s.messages.length, 0),
        categories: getAvailableCategories()
    });
});

// ==================== SOCKET.IO - CHAT EN TIEMPO REAL ====================

io.on('connection', (socket) => {
    console.log(`🔌 Cliente conectado: ${socket.id}`);

    // Iniciar chat
    socket.on('start_chat', async (data: { userName: string; category?: string; language?: string; context?: 'lavisual' | 'alastecno' }) => {
        const sessionId = uuidv4();
        const userName = data.userName || 'Visitante';
        const category = data.category || 'main';
        const language = data.language || 'es';
        const context = data.context || 'alastecno'; // 👈 NUEVO: leer contexto del front

        const session: ChatSession = {
            id: sessionId,
            userName,
            category,
            language,
            context, // 👈 NUEVO: guardar en sesión
            messages: [],
            createdAt: new Date(),
            lastActivity: new Date()
        };

        chatSessions.set(sessionId, session);
        socket.join(sessionId);

        // Enviar mensaje de bienvenida en el idioma del usuario
        const welcomeMsg = getWelcomeMessage(userName, category, language);
        session.messages.push({ role: 'bot', content: welcomeMsg, timestamp: new Date() });

        socket.emit('chat_started', {
            sessionId,
            message: welcomeMsg,
            categories: getAvailableCategories()
        });

        console.log(`💬 Chat iniciado: ${sessionId.substring(0, 8)} - ${userName} (${category}) [${language}] [ctx:${context}]`);
    });

    // Mensaje del usuario
    socket.on('user_message', async (data: { sessionId: string; message: string }) => {
        const session = chatSessions.get(data.sessionId);

        if (!session) {
            socket.emit('error', { message: 'Sesión no encontrada. Iniciá un nuevo chat.' });
            return;
        }

        const userMessage = data.message.trim();
        if (!userMessage) return;

        session.lastActivity = new Date();
        session.messages.push({ role: 'user', content: userMessage, timestamp: new Date() });

        // Indicador de escritura
        socket.emit('bot_typing', { typing: true });

        try {
            // Procesar mensaje con contexto del widget 👈 NUEVO: pasar session.context
            const response = await handleSupportMessage(
                userMessage,
                session.userName,
                session.category || 'main',
                SUPPORT_EMAIL,
                session.language,
                session.id,
                session.context // 👈 NUEVO: pasar contexto al service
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

        } catch (error) {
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
    socket.on('change_category', (data: { sessionId: string; category: string }) => {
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
