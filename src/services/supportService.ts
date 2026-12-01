/**
 * Servicio de IA para Soporte y VENTAS - Versión 5.8 "LAVISUAL FIX"
 */

import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';
import { getPreciosTexto } from './preciosService';
import { generateWithGemini, isGeminiConfigured } from './geminiService';

let groq: Groq | null = null;
const MODEL_SMART = 'openai/gpt-oss-120b';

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
        groq = new Groq({ apiKey: apiKey.trim(), maxRetries: 1 });
    }
    loadHelpDocuments();
}

function loadHelpDocuments(): void {
    const docsPath = path.join(__dirname, '..', '..', 'docs');
    if (!fs.existsSync(docsPath)) return;
    helpDocuments.clear();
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

function normalizeText(s: string): string {
    return s.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quitar acentos
        .replace(/[^\w\s]/g, ' '); // quitar puntuación (?, ¿, !, etc.)
}

function searchRelevantContext(query: string, selectedApp?: string): string {
    const words = normalizeText(query).split(/\s+/).filter(w => w.length > 2);
    if (words.length === 0) return '';

    // Filtrar universo de documentos según la app seleccionada (o todos si no hay selección)
    const candidateDocs: HelpDocument[] = [];
    for (const [, doc] of helpDocuments) {
        if (selectedApp === GENERAL_OPTION) {
            if (doc.category !== 'main') continue;
        } else if (selectedApp) {
            if (doc.category !== 'main' && doc.category !== selectedApp) continue;
        }
        candidateDocs.push(doc);
    }

    const matches: { doc: HelpDocument; score: number }[] = [];
    for (const doc of candidateDocs) {
        let score = 0;
        const contentLower  = normalizeText(doc.content);
        const titleLower    = normalizeText(doc.title);
        const categoryLower = normalizeText(doc.category);
        words.forEach(w => {
            if (titleLower.includes(w)) score += 10;
            if (categoryLower.includes(w)) score += 5;
            doc.keywords.forEach(kw => {
                const kwNorm = normalizeText(kw);
                if (kwNorm === w) score += 3;
                else if (kwNorm.includes(w) || w.includes(kwNorm)) score += 1;
            });
            if (contentLower.includes(w)) score += 2;
        });
        if (score > 0) matches.push({ doc, score });
    }

    if (matches.length === 0) {
        // Fallback: priorizar SIEMPRE los docs de la app seleccionada; recién si no hay, usar 'main'
        const appDocs  = candidateDocs.filter(d => d.category === selectedApp);
        const mainDocs = candidateDocs.filter(d => d.category === 'main');
        (appDocs.length > 0 ? appDocs : mainDocs).forEach(doc => matches.push({ doc, score: 1 }));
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

async function generateHumanResponse(userMessage: string, context: string, userName: any, history: { role: 'user' | 'assistant'; content: string }[], language: SupportedLanguage, chatContext?: 'lavisual' | 'alastecno', selectedApp?: string, preciosTexto: string = ''): Promise<string> {
    if (!groq && !isGeminiConfigured()) return "IA no configurada.";

    const safeName = (typeof userName === 'string') ? userName : 'Cliente';

    const langInstructions = {
        es: 'Responde en ESPAÑOL (de Argentina, usando "vos").',
        en: 'Responde in ENGLISH.',
        pt: 'Responda em PORTUGUÊS (do Brasil).'
    };

    const docsSection = context.length > 0
        ? `\n\nDOCUMENTACIÓN INTERNA (basá tus respuestas en esta información, NO inventes datos):\n${context}`
        : '';

    const preciosSection = preciosTexto.length > 0
        ? `\n\nTABELA DE PREÇOS E PROMOÇÕES ATUAL (fonte oficial, atualizada em tempo real):\n${preciosTexto}\n\nREGRAS DE PREÇOS (obrigatórias): use SOMENTE os valores desta tabela; NUNCA invente, estime nem arredonde preços. Se um serviço tiver PROMOÇÃO, informe o preço promocional e a data limite, e mencione o preço normal. "a partir de" significa que o valor final depende do projeto. Se o serviço perguntado não estiver na tabela, diga que o valor é definido sob consulta e ofereça o diagnóstico gratuito ou o WhatsApp. Informe sempre a moeda (R$ ou US$) e o período (mensal, por sessão) quando houver. Esta tabela tem prioridade sobre qualquer outra informação de preços nos documentos.`
        : '';

    const systemPrompt = chatContext === 'lavisual'
        ? `Eres el asistente de La Visual, empresa de marketing estratégico en Brasil/Argentina.
    Servicios: tráfego pago, posicionamiento, mídia em telas físicas, consultoria.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    INSTRUCCIÓN CRÍTICA: Si hay documentación interna disponible, usá ESA información para responder. NO inventes información que no esté en los documentos.
    Tono: profesional, directo, orientado a resultados.
    Usuario: ${safeName}${docsSection}${preciosSection}`
        : `Eres el Asistente Experto de AlasTecno.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    REGLA DE ORO: Solo puedes hablar sobre AlasTecno y sus servicios tecnológicos.
    APP QUE EL USUARIO ESTÁ CONSULTANDO: ${selectedApp && selectedApp !== 'Alas Tecno (General)' ? selectedApp : 'Alas Tecno (General)'}
    INSTRUCCIÓN CRÍTICA: Respondé específicamente sobre esa app usando la documentación provista. Si hay documentación interna disponible, usá ESA información para responder. NO inventes información que no esté en los documentos, y NO respondas con información de otra app ni de Alas Tecno en general si el usuario preguntó por una app específica.
    DATOS DE CONTACTO OFICIALES (usá SIEMPRE estos datos, NUNCA inventes otros):
    - WhatsApp: +55 48 99198-1937
    - Email: contacto@alastecno.com
    Tono: amigable y técnico.
    Usuario: ${safeName}${docsSection}`;

    const messages: any[] = [{ role: 'system', content: systemPrompt }];
    history.slice(-4).forEach(h => messages.push({ role: h.role, content: h.content }));
    messages.push({ role: 'user', content: userMessage });

    // 1) Groq (principal)
    if (groq) {
        try {
            const completion = await groq.chat.completions.create({
                messages,
                model: MODEL_SMART,
                temperature: 0.5,
                max_tokens: 800
            }, { timeout: 20000 });
            const text = completion.choices[0]?.message?.content;
            if (text && text.trim()) return text;
            console.error('[AI] Groq devolvió respuesta vacía, probando Gemini');
        } catch (error: any) {
            console.error('[AI Error][Groq]', error?.status || '', error?.message || error);
        }
    }

    // 2) Gemini (respaldo automático)
    if (isGeminiConfigured()) {
        try {
            return await generateWithGemini(messages, 800, 0.5);
        } catch (error: any) {
            console.error('[AI Error][Gemini]', error?.message || error);
        }
    }
    return `Ups, tuve un problema técnico. ¿Podés intentar de nuevo?`;
}

export interface SupportResponse {
    found: boolean;
    message: string;
    needsHumanSupport: boolean;
    category?: string;
    isLead?: boolean;
}

const topicKeywords = {
    alastecno: [
        'alas', 'tecno', 'alastecno', 'express', 'delivery', 'resto', 'lavcar',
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
        'precio', 'costo', 'comprar', 'contratar', 'quiero', 'vender', 'demo',
        'cotizacion', 'cotización', 'bot', 'chatbot', 'automatizar', 'web', 'pagina', 'sitio',
        'hola', 'buenas', 'buen dia', 'buenos dias', 'hello', 'hi', 'hey', 'olá', 'oi',
        'gracias', 'thanks', 'obrigado', 'chau', 'adios', 'bye',
        'info', 'información', 'informacion', 'contacto', 'whatsapp', 'email', 'correo'
    ],
    lavisual: [
        'visual', 'lavisual', 'la visual',
        'marketing', 'trafico', 'tráfico', 'trafego', 'tráfego',
        'pantalla', 'tela', 'screen', 'midia', 'mídia', 'publicidad', 'publicidade', 'advertising',
        'posicionamiento', 'posicionamento', 'positioning',
        'marca', 'brand', 'branding', 'identidad',
        'campana', 'campaña', 'campaign', 'anuncio', 'anunciar',
        'meta', 'facebook', 'instagram', 'google', 'ads', 'redes', 'social',
        'estrategia', 'estratégia', 'strategy', 'consultor', 'consultoria',
        'diagnostico', 'diagnóstico', 'auditoria',
        'resultado', 'conversion', 'conversión', 'roi', 'leads', 'cliente',
        'precio', 'costo', 'contratar', 'quiero', 'demo', 'presupuesto', 'orcamento', 'orçamento',
        'plan', 'servicio', 'servico', 'serviço',
        'preco', 'preço', 'valor', 'quanto', 'custa', 'cuanto', 'cuesta', 'price', 'cost',
        'promocao', 'promoção', 'promocion', 'promoción', 'oferta', 'desconto', 'descuento', 'promo',
        'site', 'landing', 'logo', 'hosting', 'hospedagem', 'manutencao', 'mantenimiento', 'seo',
        'biolink', 'bot', 'formulario', 'formulário', 'pagina', 'página',
        'hola', 'buenas', 'buen dia', 'buenos dias', 'hello', 'hi', 'hey', 'olá', 'oi',
        'gracias', 'thanks', 'obrigado', 'chau', 'adios', 'bye',
        'info', 'información', 'informacion', 'contacto', 'whatsapp', 'email'
    ]
};

function isOnTopic(message: string, chatContext?: 'lavisual' | 'alastecno'): boolean {
    const lower = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (lower.split(/\s+/).length <= 3) return true;
    const keywords = topicKeywords[chatContext || 'alastecno'];
    return keywords.some(kw => lower.includes(kw));
}

const offTopicResponses: Record<string, Record<SupportedLanguage, string>> = {
    alastecno: {
        es: '¡Hola! 😊 Solo puedo ayudarte con temas relacionados a **Alas Tecno**, nuestras aplicaciones y servicios. Si tenés alguna consulta sobre nuestros productos, ¡preguntame con confianza!',
        en: "Hi! 😊 I can only help you with topics related to **Alas Tecno**, our apps and services. Feel free to ask!",
        pt: "Oi! 😊 Só posso ajudar com temas relacionados ao **Alas Tecno**, nossos aplicativos e serviços. Pode perguntar!"
    },
    lavisual: {
        es: '¡Hola! 😊 Solo puedo ayudarte con temas relacionados a **La Visual** y nuestros servicios de marketing. ¿Tenés alguna consulta sobre tráfico pago, pantallas o posicionamiento de marca?',
        en: "Hi! 😊 I can only help you with topics related to **La Visual** and our marketing services. Any questions about paid traffic, screens or brand positioning?",
        pt: "Oi! 😊 Só posso ajudar com temas relacionados à **La Visual** e nossos serviços de marketing. Alguma dúvida sobre tráfego pago, telas ou posicionamento de marca?"
    }
};

function detectAppSelection(message: string): string | null {
    const lower = message.toLowerCase().trim();
    if (/^(general|web|p[aá]gina|sitio|alastecno|alas tecno)$/i.test(lower.trim())) {
        return GENERAL_OPTION;
    }
    const num = parseInt(lower);
    if (!isNaN(num) && num >= 1 && num <= availableApps.length) {
        return availableApps[num - 1];
    }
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

export async function handleSupportMessage(
    userMessage: string,
    userName: any,
    category: string,
    supportEmail: string,
    sessionLanguage?: string,
    sessionId?: string,
    chatContext?: 'lavisual' | 'alastecno'
): Promise<SupportResponse> {
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: (sessionLanguage || 'es') as SupportedLanguage, history: [] };

    if (sessionLanguage && ['es', 'en', 'pt'].includes(sessionLanguage)) {
        state.language = sessionLanguage as SupportedLanguage;
    }

    if (chatContext) {
        state.context = chatContext;
    }

    // Filter off-topic messages
    if (!isOnTopic(userMessage, state.context)) {
        const offTopicMsg = offTopicResponses[state.context || 'alastecno'][state.language];
        return { found: false, message: offTopicMsg, needsHumanSupport: false, category: 'off_topic', isLead: false };
    }

    // ── LA VISUAL: sin flujo de selección de app, ir directo a la IA ──
    if (state.context === 'lavisual') {
        // Marcar una app genérica para que searchRelevantContext no filtre nada
        const context = searchRelevantContext(userMessage, undefined);
        const preciosTexto = await getPreciosTexto();
        const response = await generateHumanResponse(userMessage, context, userName, state.history, state.language, 'lavisual', undefined, preciosTexto);

        state.history.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });
        if (state.history.length > 8) state.history.splice(0, 2);
        conversationStates.set(stateKey, state);

        const commercialKeywords = ['precio', 'costo', 'preco', 'preço', 'quanto', 'custa', 'valor', 'promo', 'contratar', 'quiero', 'presupuesto', 'orçamento', 'orcamento', 'demo', 'diagnostico', 'diagnóstico'];
        const isLead = commercialKeywords.some(kw => userMessage.toLowerCase().includes(kw));

        return { found: context.length > 0, message: response, needsHumanSupport: isLead, category: 'lavisual_sales', isLead };
    }

    // ── ALAS TECNO: flujo de selección de app ──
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
        const isGreeting = /^(hola|buenas|buenos|hey|hello|hi|olá|oi)\b/i.test(userMessage.trim());
        if (isGreeting || state.history.length === 0) {
            conversationStates.set(stateKey, state);
            return { found: true, message: getAppSelectionMessage(state.language), needsHumanSupport: false, category: 'app_selection', isLead: false };
        }
        conversationStates.set(stateKey, state);
        return { found: true, message: getAppSelectionMessage(state.language), needsHumanSupport: false, category: 'app_selection', isLead: false };
    }

    // Allow user to switch app
    if (/^(cambiar|otra|switch|change|trocar|mudar)\s*(app)?/i.test(userMessage.trim())) {
        state.selectedApp = undefined;
        state.history = [];
        conversationStates.set(stateKey, state);
        return { found: true, message: getAppSelectionMessage(state.language), needsHumanSupport: false, category: 'app_selection', isLead: false };
    }

    // Normal flow
    const context = searchRelevantContext(userMessage, state.selectedApp);
    const response = await generateHumanResponse(userMessage, context, userName, state.history, state.language, state.context, state.selectedApp);

    state.history.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });
    if (state.history.length > 8) state.history.splice(0, 2);
    conversationStates.set(stateKey, state);

    const commercialKeywords = ['precio', 'costo', 'comprar', 'contratar', 'quiero', 'info', 'vender', 'plan', 'bot', 'turnos', 'demo', 'agenda'];
    const isLead = commercialKeywords.some(kw => userMessage.toLowerCase().includes(kw));

    return { found: context.length > 0, message: response, needsHumanSupport: isLead, category: 'smart_sales', isLead };
}

// ── FIX: ahora acepta chatContext para personalizar el saludo ──
export function getWelcomeMessage(userName: any, category: string, userLanguage?: string, chatContext?: 'lavisual' | 'alastecno'): string {
    const safeName = (typeof userName === 'string' && userName !== '[object Object]') ? userName : 'Visitante';
    const lang = (userLanguage || 'es') as SupportedLanguage;
    const name = safeName !== 'Visitante' ? `, ${safeName}` : '';

    // ── LA VISUAL ──
    if (chatContext === 'lavisual') {
        const msgs: Record<SupportedLanguage, string> = {
            es: `¡Hola${name}! 👋 Soy el asistente de **La Visual**.\n\n¿En qué te puedo ayudar hoy? Contame sobre tu negocio y te orientamos con nuestros servicios de marketing.`,
            en: `Hello${name}! 👋 I'm the **La Visual** assistant.\n\nHow can I help you today? Tell me about your business and we'll guide you through our marketing services.`,
            pt: `Olá${name}! 👋 Sou o assistente da **La Visual**.\n\nComo posso te ajudar hoje? Conta sobre o seu negócio e te orientamos com nossos serviços de marketing.`
        };
        return msgs[lang];
    }

    // ── ALAS TECNO (default) ──
    const appList = availableApps.map((app, i) => `  ${i + 1}. **${app}**`).join('\n');
    const msgs: Record<SupportedLanguage, string> = {
        es: `¡Hola${name}! 👋 Soy el experto de **Alas Tecno**.\n\n¿Sobre cuál de nuestras apps necesitás ayuda?\n\n${appList}\n\nEscribí el nombre o número de la app 👆`,
        en: `Hello${name}! 👋 I'm the **Alas Tecno** expert.\n\nWhich of our apps do you need help with?\n\n${appList}\n\nType the name or number of the app 👆`,
        pt: `Olá${name}! 👋 Sou o especialista da **Alas Tecno**.\n\nCom qual dos nossos apps você precisa de ajuda?\n\n${appList}\n\nDigite o nome ou número do app 👆`
    };
    return msgs[lang];
}

export function getAvailableCategories() { return [{ id: 'general', name: 'Soporte & Ventas' }]; }
export function reloadDocuments(): void { loadHelpDocuments(); conversationStates.clear(); }
