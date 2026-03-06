"use strict";
/**
 * Servicio de IA para Soporte y VENTAS - Versión 5.7 "FIX NAME BUG"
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
exports.initializeAI = initializeAI;
exports.handleSupportMessage = handleSupportMessage;
exports.getWelcomeMessage = getWelcomeMessage;
exports.getAvailableCategories = getAvailableCategories;
exports.reloadDocuments = reloadDocuments;
const groq_sdk_1 = __importDefault(require("groq-sdk"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
let groq = null;
const MODEL_SMART = 'llama-3.3-70b-versatile';
const conversationStates = new Map();
let helpDocuments = new Map();
let availableApps = [];
function initializeAI() {
    const apiKey = process.env.GROQ_API_KEY;
    if (apiKey) {
        groq = new groq_sdk_1.default({ apiKey: apiKey.trim() });
    }
    loadHelpDocuments();
}
function loadHelpDocuments() {
    const docsPath = path.join(__dirname, '..', '..', 'docs');
    if (!fs.existsSync(docsPath))
        return;
    helpDocuments.clear();
    // Scan ALL subdirectories dynamically instead of a hardcoded list
    const subdirs = fs.readdirSync(docsPath, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name);
    subdirs.forEach(dir => {
        const fullPath = path.join(docsPath, dir);
        fs.readdirSync(fullPath).filter(f => f.endsWith('.md')).forEach(file => {
            const content = fs.readFileSync(path.join(fullPath, file), 'utf-8');
            const title = (content.match(/^#\s+(.+)$/m) || [null, file])[1] || file;
            helpDocuments.set(`${dir}/${file}`, {
                title,
                content,
                keywords: (content + " " + title).toLowerCase().replace(/[^\w\sáéíóúñ]/g, ' ').split(/\s+/).filter(w => w.length > 3),
                category: dir
            });
        });
    });
    console.log(`[Docs] Cargados ${helpDocuments.size} documentos de ${subdirs.length} carpetas: ${subdirs.join(', ')}`);
    availableApps = subdirs.filter(d => d.toLowerCase() !== 'main');
    availableApps.unshift('Alas Tecno (General)');
}
const GENERAL_OPTION = 'Alas Tecno (General)';
function searchRelevantContext(query, selectedApp) {
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (words.length === 0)
        return '';
    const matches = [];
    for (const [key, doc] of helpDocuments) {
        // If 'General' selected, only search main/
        if (selectedApp === GENERAL_OPTION) {
            if (doc.category !== 'main')
                continue;
        }
        else if (selectedApp) {
            // Only search in 'main' + selected app
            if (doc.category !== 'main' && doc.category !== selectedApp)
                continue;
        }
        let score = 0;
        const contentLower = doc.content.toLowerCase();
        const titleLower = doc.title.toLowerCase();
        const categoryLower = doc.category.toLowerCase();
        words.forEach(w => {
            if (titleLower.includes(w))
                score += 10;
            if (categoryLower.includes(w))
                score += 5;
            doc.keywords.forEach(kw => {
                if (kw === w)
                    score += 3;
                else if (kw.includes(w) || w.includes(kw))
                    score += 1;
            });
            if (contentLower.includes(w))
                score += 2;
        });
        if (score > 0)
            matches.push({ doc, score });
    }
    // Always include main docs with low priority for general context
    if (matches.length === 0) {
        for (const [key, doc] of helpDocuments) {
            if (doc.category === 'main')
                matches.push({ doc, score: 1 });
        }
    }
    const MAX_DOC_LENGTH = 1500;
    const MAX_TOTAL_LENGTH = 6000;
    const sorted = matches.sort((a, b) => b.score - a.score).slice(0, 5);
    let result = '';
    for (const m of sorted) {
        const docText = `[${m.doc.category}] ${m.doc.title}:\n${m.doc.content.substring(0, MAX_DOC_LENGTH)}`;
        if (result.length + docText.length > MAX_TOTAL_LENGTH)
            break;
        result += (result.length > 0 ? '\n\n---\n\n' : '') + docText;
    }
    return result;
}
async function generateHumanResponse(userMessage, context, userName, history, language) {
    if (!groq)
        return "IA no configurada.";
    // Limpieza de nombre por seguridad
    const safeName = (typeof userName === 'string') ? userName : 'Cliente';
    const langInstructions = {
        es: 'Responde en ESPAÑOL (de Argentina, usando "vos").',
        en: 'Responde in ENGLISH.',
        pt: 'Responda em PORTUGUÊS (do Brasil).'
    };
    const docsSection = context.length > 0
        ? `\n\nDOCUMENTACIÓN INTERNA (basá tus respuestas en esta información, NO inventes datos):\n${context}`
        : '';
    const systemPrompt = `Eres el Asistente Experto de AlasTecno.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    REGLA DE ORO: Solo puedes hablar sobre AlasTecno y sus servicios tecnológicos.
    INSTRUCCIÓN CRÍTICA: Si hay documentación interna disponible, usá ESA información para responder. NO inventes información que no esté en los documentos.
    DATOS DE CONTACTO OFICIALES (usá SIEMPRE estos datos, NUNCA inventes otros):
    - WhatsApp: +54 9 11 3465-9651
    - Email: contacto@alastecno.com
    Usuario: ${safeName}${docsSection}`;
    try {
        const messages = [{ role: 'system', content: systemPrompt }];
        history.slice(-4).forEach(h => messages.push({ role: h.role, content: h.content }));
        messages.push({ role: 'user', content: userMessage });
        const completion = await groq.chat.completions.create({
            messages,
            model: MODEL_SMART,
            temperature: 0.5,
            max_tokens: 800
        });
        return completion.choices[0].message.content || "Sin respuesta.";
    }
    catch (error) {
        console.error('[AI Error]', error?.message || error, error?.status || '', error?.error?.message || '');
        return `Ups, tuve un problema técnico. ¿Podés intentar de nuevo?`;
    }
}
// Keywords that indicate the message is related to Alas Tecno / its apps / support
const topicKeywords = [
    // Brand & apps
    'alas', 'tecno', 'alastecno', 'express', 'delivery', 'resto', 'service', 'lav', 'car', 'lavcar',
    // Support topics
    'app', 'aplicacion', 'aplicación', 'soporte', 'ayuda', 'help', 'support', 'problema', 'error', 'falla', 'fallo', 'bug',
    'no funciona', 'no carga', 'no anda', 'no abre', 'se cierra', 'se traba', 'lento',
    'login', 'sesion', 'sesión', 'contraseña', 'password', 'cuenta', 'registro', 'registrar',
    'pago', 'cobro', 'mercadopago', 'factura', 'suscripcion', 'suscripción', 'plan',
    'envio', 'envío', 'pedido', 'orden', 'seguimiento', 'tracking', 'repartidor', 'conductor',
    'notificacion', 'notificación', 'push', 'onesignal',
    'mapa', 'mapbox', 'ubicacion', 'ubicación', 'gps', 'dirección', 'direccion',
    'servidor', 'server', 'api', 'firebase', 'supabase', 'railway', 'deploy', 'hosting',
    'menu', 'menú', 'cocina', 'restaurante', 'turno', 'reserva', 'agenda',
    'vehiculo', 'vehículo', 'lavado', 'servicio',
    // Commercial
    'precio', 'costo', 'comprar', 'contratar', 'quiero', 'vender', 'demo', 'cotizacion', 'cotización',
    'bot', 'chatbot', 'automatizar', 'web', 'página', 'pagina', 'sitio',
    // General greetings (allow these through)
    'hola', 'buenas', 'buen dia', 'buenos dias', 'buenas tardes', 'buenas noches',
    'hello', 'hi', 'hey', 'olá', 'oi', 'gracias', 'thanks', 'obrigado',
    'chau', 'adios', 'adiós', 'bye', 'menu', 'temas', 'docs', 'documentos', 'documentacion', 'documentación',
    'info', 'información', 'informacion', 'contacto', 'whatsapp', 'email', 'correo'
];
function isOnTopic(message) {
    const lower = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Short messages (greetings, single words) — let them through
    if (lower.split(/\s+/).length <= 3)
        return true;
    // Check if any topic keyword appears in the message
    return topicKeywords.some(kw => lower.includes(kw));
}
const offTopicResponses = {
    es: '¡Hola! 😊 Solo puedo ayudarte con temas relacionados a **Alas Tecno**, nuestras aplicaciones y servicios. Si tenés alguna consulta sobre nuestros productos, ¡preguntame con confianza!',
    en: "Hi! 😊 I can only help you with topics related to **Alas Tecno**, our apps and services. If you have any questions about our products, feel free to ask!",
    pt: "Oi! 😊 Só posso ajudar com temas relacionados ao **Alas Tecno**, nossos aplicativos e serviços. Se você tiver dúvidas sobre nossos produtos, pode perguntar!"
};
// Try to detect which app the user is selecting from their message
function detectAppSelection(message) {
    const lower = message.toLowerCase().trim();
    // Match 'general', 'web', 'pagina' → Alas Tecno (General)
    if (/^(general|web|p[aá]gina|sitio|alastecno|alas tecno)$/i.test(lower.trim())) {
        return GENERAL_OPTION;
    }
    // Match by number (1, 2, 3...)
    const num = parseInt(lower);
    if (!isNaN(num) && num >= 1 && num <= availableApps.length) {
        return availableApps[num - 1];
    }
    // Match app names (skip the General option for text matching since it's handled above)
    for (const app of availableApps) {
        if (app === GENERAL_OPTION)
            continue;
        const appLower = app.toLowerCase();
        if (lower.includes(appLower))
            return app;
        const appWords = appLower.split(/\s+/);
        if (appWords.some(w => w.length > 2 && lower.includes(w)))
            return app;
    }
    return null;
}
function getAppSelectionMessage(language) {
    const appList = availableApps.map((app, i) => `  ${i + 1}. **${app}**`).join('\n');
    const msgs = {
        es: `¿Sobre cuál de nuestras apps necesitás ayuda?\n\n${appList}\n\nEscribí el nombre o número de la app 👆`,
        en: `Which of our apps do you need help with?\n\n${appList}\n\nType the name or number of the app 👆`,
        pt: `Com qual dos nossos apps você precisa de ajuda?\n\n${appList}\n\nDigite o nome ou número do app 👆`
    };
    return msgs[language];
}
async function handleSupportMessage(userMessage, userName, category, supportEmail, sessionLanguage, sessionId) {
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: (sessionLanguage || 'es'), history: [] };
    if (sessionLanguage && ['es', 'en', 'pt'].includes(sessionLanguage)) {
        state.language = sessionLanguage;
    }
    // Filter off-topic messages WITHOUT consuming an API request
    if (!isOnTopic(userMessage)) {
        const offTopicMsg = offTopicResponses[state.language];
        return { found: false, message: offTopicMsg, needsHumanSupport: false, category: 'off_topic', isLead: false };
    }
    // --- APP SELECTION FLOW ---
    // If no app selected yet, try to detect from the message or ask the user
    if (!state.selectedApp) {
        const detected = detectAppSelection(userMessage);
        if (detected) {
            state.selectedApp = detected;
            conversationStates.set(stateKey, state);
            const confirmMsgs = {
                es: `Perfecto, te ayudo con **${detected}** 🚀 ¿Qué necesitás saber?`,
                en: `Got it, I'll help you with **${detected}** 🚀 What do you need?`,
                pt: `Beleza, vou te ajudar com **${detected}** 🚀 O que você precisa?`
            };
            return { found: true, message: confirmMsgs[state.language], needsHumanSupport: false, category: 'app_selection', isLead: false };
        }
        // Check if it's a greeting or general question — ask for app
        const isGreeting = /^(hola|buenas|buenos|hey|hello|hi|olá|oi)\b/i.test(userMessage.trim());
        if (isGreeting || state.history.length === 0) {
            conversationStates.set(stateKey, state);
            const appMsg = getAppSelectionMessage(state.language);
            return { found: true, message: appMsg, needsHumanSupport: false, category: 'app_selection', isLead: false };
        }
        // If topic seems related to a specific app but wasn't detected, ask
        conversationStates.set(stateKey, state);
        const appMsg = getAppSelectionMessage(state.language);
        return { found: true, message: appMsg, needsHumanSupport: false, category: 'app_selection', isLead: false };
    }
    // Allow user to switch app
    if (/^(cambiar|otra|switch|change|trocar|mudar)\s*(app)?/i.test(userMessage.trim())) {
        state.selectedApp = undefined;
        state.history = [];
        conversationStates.set(stateKey, state);
        const appMsg = getAppSelectionMessage(state.language);
        return { found: true, message: appMsg, needsHumanSupport: false, category: 'app_selection', isLead: false };
    }
    // --- NORMAL FLOW: search only in main + selected app ---
    const context = searchRelevantContext(userMessage, state.selectedApp);
    const response = await generateHumanResponse(userMessage, context, userName, state.history, state.language);
    state.history.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });
    if (state.history.length > 8)
        state.history.splice(0, 2);
    conversationStates.set(stateKey, state);
    const commercialKeywords = ['precio', 'costo', 'comprar', 'contratar', 'quiero', 'info', 'vender', 'plan', 'bot', 'turnos', 'demo', 'agenda'];
    const isLead = commercialKeywords.some(kw => userMessage.toLowerCase().includes(kw));
    return { found: context.length > 0, message: response, needsHumanSupport: isLead, category: 'smart_sales', isLead };
}
function getWelcomeMessage(userName, category, userLanguage) {
    const safeName = (typeof userName === 'string' && userName !== '[object Object]') ? userName : 'Visitante';
    const lang = (userLanguage || 'es');
    const appList = availableApps.map((app, i) => `  ${i + 1}. **${app}**`).join('\n');
    const msgs = {
        es: `¡Hola${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 Soy el experto de **Alas Tecno**.\n\n¿Sobre cuál de nuestras apps necesitás ayuda?\n\n${appList}\n\nEscribí el nombre o número de la app 👆`,
        en: `Hello${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 I'm the **Alas Tecno** expert.\n\nWhich of our apps do you need help with?\n\n${appList}\n\nType the name or number of the app 👆`,
        pt: `Olá${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 Sou o especialista da **Alas Tecno**.\n\nCom qual dos nossos apps você precisa de ajuda?\n\n${appList}\n\nDigite o nome ou número do app 👆`
    };
    return msgs[lang];
}
function getAvailableCategories() { return [{ id: 'general', name: 'Soporte & Ventas' }]; }
function reloadDocuments() { loadHelpDocuments(); conversationStates.clear(); }
//# sourceMappingURL=supportService.js.map