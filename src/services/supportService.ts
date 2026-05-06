/**
 * Servicio de IA para Soporte y VENTAS - Versión 5.7 "FIX NAME BUG"
 */

import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';

let groq: Groq | null = null;
const MODEL_SMART = 'llama-3.3-70b-versatile';

type SupportedLanguage = 'es' | 'en' | 'pt';

interface ConversationState {
    language: SupportedLanguage;
    history: { role: 'user' | 'assistant'; content: string }[];
    selectedApp?: string;
    context?: 'lavisual' | 'alastecno';
}

const conversationStates = new Map<string, ConversationState>();

interface HelpDocument {
    title: string;
    content: string;
    keywords: string[];
    category: string;
}

let helpDocuments: Map<string, HelpDocument> = new Map();
let availableApps: string[] = [];

export function initializeAI(): void {
    const apiKey = process.env.GROQ_API_KEY;
    if (apiKey) {
        groq = new Groq({ apiKey: apiKey.trim() });
    }
    loadHelpDocuments();
}

function loadHelpDocuments(): void {
    const docsPath = path.join(__dirname, '..', '..', 'docs');
    if (!fs.existsSync(docsPath)) return;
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

function searchRelevantContext(query: string, selectedApp?: string): string {
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (words.length === 0) return '';
    const matches: { doc: HelpDocument; score: number }[] = [];
    for (const [key, doc] of helpDocuments) {
        // If 'General' selected, only search main/
        if (selectedApp === GENERAL_OPTION) {
            if (doc.category !== 'main') continue;
        } else if (selectedApp) {
            // Only search in 'main' + selected app
            if (doc.category !== 'main' && doc.category !== selectedApp) continue;
        }
        let score = 0;
        const contentLower = doc.content.toLowerCase();
        const titleLower = doc.title.toLowerCase();
        const categoryLower = doc.category.toLowerCase();
        words.forEach(w => {
            if (titleLower.includes(w)) score += 10;
            if (categoryLower.includes(w)) score += 5;
            doc.keywords.forEach(kw => {
                if (kw === w) score += 3;
                else if (kw.includes(w) || w.includes(kw)) score += 1;
            });
            if (contentLower.includes(w)) score += 2;
        });
        if (score > 0) matches.push({ doc, score });
    }
    // Always include main docs with low priority for general context
    if (matches.length === 0) {
        for (const [key, doc] of helpDocuments) {
            if (doc.category === 'main') matches.push({ doc, score: 1 });
        }
    }
    const MAX_DOC_LENGTH = 1500;
    const MAX_TOTAL_LENGTH = 6000;
    const sorted = matches.sort((a, b) => b.score - a.score).slice(0, 5);
    let result = '';
    for (const m of sorted) {
        const docText = `[${m.doc.category}] ${m.doc.title}:\n${m.doc.content.substring(0, MAX_DOC_LENGTH)}`;
        if (result.length + docText.length > MAX_TOTAL_LENGTH) break;
        result += (result.length > 0 ? '\n\n---\n\n' : '') + docText;
    }
    return result;
}

async function generateHumanResponse(userMessage: string, context: string, userName: any, history: { role: 'user' | 'assistant'; content: string }[], language: SupportedLanguage, chatContext?: 'lavisual' | 'alastecno'): Promise<string> {
    if (!groq) return "IA no configurada.";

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

    // System prompt dinámico según contexto del widget
    const systemPrompt = chatContext === 'lavisual'
        ? `Eres el asistente de La Visual, empresa de marketing estratégico en Brasil/Argentina.
    Servicios: tráfego pago, posicionamiento, mídia em telas físicas, consultoria.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    INSTRUCCIÓN CRÍTICA: Si hay documentación interna disponible, usá ESA información para responder. NO inventes información que no esté en los documentos.
    Tono: profesional, directo, orientado a resultados.
    Usuario: ${safeName}${docsSection}`
        : `Eres el Asistente Experto de AlasTecno.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    REGLA DE ORO: Solo puedes hablar sobre AlasTecno y sus servicios tecnológicos.
    INSTRUCCIÓN CRÍTICA: Si hay documentación interna disponible, usá ESA información para responder. NO inventes información que no esté en los documentos.
    DATOS DE CONTACTO OFICIALES (usá SIEMPRE estos datos, NUNCA inventes otros):
    - WhatsApp: +54 9 11 3465-9651
    - Email: contacto@alastecno.com
    Tono: amigable y técnico.
    Usuario: ${safeName}${docsSection}`;

    try {
        const messages: any[] = [{ role: 'system', content: systemPrompt }];
        history.slice(-4).forEach(h => messages.push({ role: h.role, content: h.content }));
        messages.push({ role: 'user', content: userMessage });

        const completion = await groq.chat.completions.create({
            messages,
            model: MODEL_SMART,
            temperature: 0.5,
            max_tokens: 800
        });
        return completion.choices[0].message.content || "Sin respuesta.";
    } catch (error: any) {
        console.error('[AI Error]', error?.message || error, error?.status || '', error?.error?.message || '');
        return `Ups, tuve un problema técnico. ¿Podés intentar de nuevo?`;
    }
}

export interface SupportResponse {
    found: boolean;
    message: string;
    needsHumanSupport: boolean;
    category?: string;
    isLead?: boolean;
}

// Keywords por contexto — corre GRATIS antes de llamar a la IA
const topicKeywords = {
    alastecno: [
        // Marca & apps
        'alas', 'tecno', 'alastecno', 'express', 'delivery', 'resto', 'lavcar',
        // Soporte
        'app', 'aplicacion', 'aplicación', 'soporte', 'ayuda', 'help', 'support',
        'problema', 'error', 'falla', 'fallo', 'bug', 'no funciona', 'no carga',
        'no anda', 'no abre', 'se cierra', 'se traba', 'lento',
        'login', 'sesion', 'sesión', 'contraseña', 'password', 'cuenta', 'registro',
        'pago', 'cobro', 'mercadopago', 'factura', 'suscripcion', 'suscripción', 'plan',
        'envio', 'envío', 'pedido', 'orden', 'seguimiento', 'tracking', 'repartidor',
        'notificacion', 'notificación', 'push', 'mapa', 'ubicacion', 'ubicación', 'gps',
        'servidor', 'server', 'api', 'firebase', 'supabase', 'railway', 'deploy', 'hosting',
        'menu', 'menú', 'cocina', 'restaurante', 'turno', 'reserva', 'agenda',
        'vehiculo', 'vehículo', 'lavado', 'servicio',
        // Comercial
        'precio', 'costo', 'comprar', 'contratar', 'quiero', 'vender', 'demo',
        'cotizacion', 'cotización', 'bot', 'chatbot', 'automatizar', 'web', 'pagina', 'sitio',
        // Saludos generales
        'hola', 'buenas', 'buen dia', 'buenos dias', 'hello', 'hi', 'hey', 'olá', 'oi',
        'gracias', 'thanks', 'obrigado', 'chau', 'adios', 'bye',
        'info', 'información', 'informacion', 'contacto', 'whatsapp', 'email', 'correo'
    ],
    lavisual: [
        // Marca
        'visual', 'lavisual', 'la visual',
        // Servicios
        'marketing', 'trafico', 'tráfico', 'trafego', 'tráfego',
        'pantalla', 'tela', 'screen', 'midia', 'mídia', 'publicidad', 'publicidade', 'advertising',
        'posicionamiento', 'posicionamento', 'positioning',
        'marca', 'brand', 'branding', 'identidad',
        'campana', 'campaña', 'campaign', 'anuncio', 'anunciar',
        'meta', 'facebook', 'instagram', 'google', 'ads', 'redes', 'social',
        'estrategia', 'estratégia', 'strategy', 'consultor', 'consultoria',
        'diagnostico', 'diagnóstico', 'diagnostico', 'auditoria',
        'resultado', 'conversion', 'conversión', 'roi', 'leads', 'cliente',
        // Comercial
        'precio', 'costo', 'contratar', 'quiero', 'demo', 'presupuesto', 'orcamento', 'orçamento',
        'plan', 'servicio', 'servico', 'serviço',
        // Saludos generales
        'hola', 'buenas', 'buen dia', 'buenos dias', 'hello', 'hi', 'hey', 'olá', 'oi',
        'gracias', 'thanks', 'obrigado', 'chau', 'adios', 'bye',
        'info', 'información', 'informacion', 'contacto', 'whatsapp', 'email'
    ]
};

function isOnTopic(message: string, chatContext?: 'lavisual' | 'alastecno'): boolean {
    const lower = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Mensajes cortos (saludos, una palabra) — siempre pasan
    if (lower.split(/\s+/).length <= 3) return true;
    // Filtrar según el contexto del widget
    const keywords = topicKeywords[chatContext || 'alastecno'];
    return keywords.some(kw => lower.includes(kw));
}

const offTopicResponses: Record<string, Record<SupportedLanguage, string>> = {
    alastecno: {
        es: '¡Hola! 😊 Solo puedo ayudarte con temas relacionados a **Alas Tecno**, nuestras aplicaciones y servicios. Si tenés alguna consulta sobre nuestros productos, ¡preguntame con confianza!',
        en: "Hi! 😊 I can only help you with topics related to **Alas Tecno**, our apps and services. If you have any questions about our products, feel free to ask!",
        pt: "Oi! 😊 Só posso ajudar com temas relacionados ao **Alas Tecno**, nossos aplicativos e serviços. Se você tiver dúvidas sobre nossos produtos, pode perguntar!"
    },
    lavisual: {
        es: '¡Hola! 😊 Solo puedo ayudarte con temas relacionados a **La Visual** y nuestros servicios de marketing. ¿Tenés alguna consulta sobre tráfico pago, pantallas o posicionamiento de marca?',
        en: "Hi! 😊 I can only help you with topics related to **La Visual** and our marketing services. Any questions about paid traffic, screens or brand positioning?",
        pt: "Oi! 😊 Só posso ajudar com temas relacionados à **La Visual** e nossos serviços de marketing. Alguma dúvida sobre tráfego pago, telas ou posicionamento de marca?"
    }
};

// Try to detect which app the user is selecting from their message
function detectAppSelection(message: string): string | null {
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
        if (app === GENERAL_OPTION) continue;
        const appLower = app.toLowerCase();
        if (lower.includes(appLower)) return app;
        const appWords = appLower.split(/\s+/);
        if (appWords.some(w => w.length > 2 && lower.includes(w))) return app;
    }
    return null;
}

function getAppSelectionMessage(language: SupportedLanguage): string {
    const appList = availableApps.map((app, i) => `  ${i + 1}. **${app}**`).join('\n');
    const msgs: Record<SupportedLanguage, string> = {
        es: `¿Sobre cuál de nuestras apps necesitás ayuda?\n\n${appList}\n\nEscribí el nombre o número de la app 👆`,
        en: `Which of our apps do you need help with?\n\n${appList}\n\nType the name or number of the app 👆`,
        pt: `Com qual dos nossos apps você precisa de ajuda?\n\n${appList}\n\nDigite o nome ou número do app 👆`
    };
    return msgs[language];
}

export async function handleSupportMessage(userMessage: string, userName: any, category: string, supportEmail: string, sessionLanguage?: string, sessionId?: string, chatContext?: 'lavisual' | 'alastecno'): Promise<SupportResponse> {
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: (sessionLanguage || 'es') as SupportedLanguage, history: [] };

    if (sessionLanguage && ['es', 'en', 'pt'].includes(sessionLanguage)) {
        state.language = sessionLanguage as SupportedLanguage;
    }

    // Guardar/actualizar el contexto del widget en el estado de sesión
    if (chatContext) {
        state.context = chatContext;
    }

    // Filter off-topic messages WITHOUT consuming an API request
    if (!isOnTopic(userMessage, state.context)) {
        const offTopicMsg = offTopicResponses[state.context || 'alastecno'][state.language];
        return { found: false, message: offTopicMsg, needsHumanSupport: false, category: 'off_topic', isLead: false };
    }

    // --- APP SELECTION FLOW ---
    // If no app selected yet, try to detect from the message or ask the user
    if (!state.selectedApp) {
        const detected = detectAppSelection(userMessage);
        if (detected) {
            state.selectedApp = detected;
            conversationStates.set(stateKey, state);
            const confirmMsgs: Record<SupportedLanguage, string> = {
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
    const response = await generateHumanResponse(userMessage, context, userName, state.history, state.language, state.context);

    state.history.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });
    if (state.history.length > 8) state.history.splice(0, 2);
    conversationStates.set(stateKey, state);

    const commercialKeywords = ['precio', 'costo', 'comprar', 'contratar', 'quiero', 'info', 'vender', 'plan', 'bot', 'turnos', 'demo', 'agenda'];
    const isLead = commercialKeywords.some(kw => userMessage.toLowerCase().includes(kw));

    return { found: context.length > 0, message: response, needsHumanSupport: isLead, category: 'smart_sales', isLead };
}

export function getWelcomeMessage(userName: any, category: string, userLanguage?: string): string {
    const safeName = (typeof userName === 'string' && userName !== '[object Object]') ? userName : 'Visitante';
    const lang = (userLanguage || 'es') as SupportedLanguage;
    const appList = availableApps.map((app, i) => `  ${i + 1}. **${app}**`).join('\n');

    const msgs: Record<SupportedLanguage, string> = {
        es: `¡Hola${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 Soy el experto de **Alas Tecno**.\n\n¿Sobre cuál de nuestras apps necesitás ayuda?\n\n${appList}\n\nEscribí el nombre o número de la app 👆`,
        en: `Hello${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 I'm the **Alas Tecno** expert.\n\nWhich of our apps do you need help with?\n\n${appList}\n\nType the name or number of the app 👆`,
        pt: `Olá${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 Sou o especialista da **Alas Tecno**.\n\nCom qual dos nossos apps você precisa de ajuda?\n\n${appList}\n\nDigite o nome ou número do app 👆`
    };
    return msgs[lang];
}

export function getAvailableCategories() { return [{ id: 'general', name: 'Soporte & Ventas' }]; }
export function reloadDocuments(): void { loadHelpDocuments(); conversationStates.clear(); }
