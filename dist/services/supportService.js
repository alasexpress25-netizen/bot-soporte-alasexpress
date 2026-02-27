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
    const subdirs = ['main', 'apps', 'servicios'];
    subdirs.forEach(dir => {
        const fullPath = path.join(docsPath, dir);
        if (!fs.existsSync(fullPath))
            return;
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
}
function searchRelevantContext(query) {
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const matches = [];
    for (const [key, doc] of helpDocuments) {
        let score = 0;
        words.forEach(w => {
            if (doc.title.toLowerCase().includes(w))
                score += 10;
            if (doc.content.toLowerCase().includes(w))
                score += 2;
        });
        if (score > 0)
            matches.push({ doc, score });
    }
    return matches.sort((a, b) => b.score - a.score).slice(0, 3).map(m => `DOC: ${m.doc.title}\nCONTENIDO: ${m.doc.content}`).join('\n\n---\n\n');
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
    const systemPrompt = `Eres el Asistente Experto de AlasTecno.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    REGLA DE ORO: Solo puedes hablar sobre AlasTecno y sus servicios tecnológicos.
    DATOS DE CONTACTO OFICIALES (usá SIEMPRE estos datos, NUNCA inventes otros):
    - WhatsApp: +54 9 11 3465-9651
    - Email: contacto@alastecno.com
    Usuario: ${safeName}`;
    try {
        const messages = [{ role: 'system', content: systemPrompt }];
        history.slice(-4).forEach(h => messages.push({ role: h.role, content: h.content }));
        messages.push({ role: 'user', content: userMessage });
        const completion = await groq.chat.completions.create({
            messages,
            model: MODEL_SMART,
            temperature: 0.5,
            max_tokens: 400
        });
        return completion.choices[0].message.content || "Sin respuesta.";
    }
    catch (error) {
        return `Ups, tuve un problema técnico. ¿Podés intentar de nuevo?`;
    }
}
async function handleSupportMessage(userMessage, userName, category, supportEmail, sessionLanguage, sessionId) {
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: (sessionLanguage || 'es'), history: [] };
    if (sessionLanguage && ['es', 'en', 'pt'].includes(sessionLanguage)) {
        state.language = sessionLanguage;
    }
    const context = searchRelevantContext(userMessage);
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
    // CORRECCIÓN: Validar que userName sea un string, si es objeto o nulo, usar Visitante
    const safeName = (typeof userName === 'string' && userName !== '[object Object]') ? userName : 'Visitante';
    const msgs = {
        es: `¡Hola${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 Soy el experto de **Alas Tecno**. ¿Buscás automatizar tu negocio o necesitás soporte?`,
        en: `Hello! 👋 I'm the **Alas Tecno** expert. Looking to automate or need support?`,
        pt: `Olá! 👋 Sou o especialista da **Alas Tecno**. Quer automatizar seu negócio o precisa de suporte?`
    };
    return msgs[(userLanguage || 'es')];
}
function getAvailableCategories() { return [{ id: 'general', name: 'Soporte & Ventas' }]; }
function reloadDocuments() { loadHelpDocuments(); conversationStates.clear(); }
//# sourceMappingURL=supportService.js.map