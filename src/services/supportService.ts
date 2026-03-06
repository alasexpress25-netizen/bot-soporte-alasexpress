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
}

const conversationStates = new Map<string, ConversationState>();

interface HelpDocument {
    title: string;
    content: string;
    keywords: string[];
    category: string;
}

let helpDocuments: Map<string, HelpDocument> = new Map();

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
}

function searchRelevantContext(query: string): string {
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (words.length === 0) return '';
    const matches: { doc: HelpDocument; score: number }[] = [];
    for (const [key, doc] of helpDocuments) {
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

async function generateHumanResponse(userMessage: string, context: string, userName: any, history: { role: 'user' | 'assistant'; content: string }[], language: SupportedLanguage): Promise<string> {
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

    const systemPrompt = `Eres el Asistente Experto de AlasTecno.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    REGLA DE ORO: Solo puedes hablar sobre AlasTecno y sus servicios tecnológicos.
    INSTRUCCIÓN CRÍTICA: Si hay documentación interna disponible, usá ESA información para responder. NO inventes información que no esté en los documentos.
    DATOS DE CONTACTO OFICIALES (usá SIEMPRE estos datos, NUNCA inventes otros):
    - WhatsApp: +54 9 11 3465-9651
    - Email: contacto@alastecno.com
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

function isOnTopic(message: string): boolean {
    const lower = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Short messages (greetings, single words) — let them through
    if (lower.split(/\s+/).length <= 3) return true;
    // Check if any topic keyword appears in the message
    return topicKeywords.some(kw => lower.includes(kw));
}

const offTopicResponses: Record<SupportedLanguage, string> = {
    es: '¡Hola! 😊 Solo puedo ayudarte con temas relacionados a **Alas Tecno**, nuestras aplicaciones y servicios. Si tenés alguna consulta sobre nuestros productos, ¡preguntame con confianza!',
    en: "Hi! 😊 I can only help you with topics related to **Alas Tecno**, our apps and services. If you have any questions about our products, feel free to ask!",
    pt: "Oi! 😊 Só posso ajudar com temas relacionados ao **Alas Tecno**, nossos aplicativos e serviços. Se você tiver dúvidas sobre nossos produtos, pode perguntar!"
};

export async function handleSupportMessage(userMessage: string, userName: any, category: string, supportEmail: string, sessionLanguage?: string, sessionId?: string): Promise<SupportResponse> {
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: (sessionLanguage || 'es') as SupportedLanguage, history: [] };

    if (sessionLanguage && ['es', 'en', 'pt'].includes(sessionLanguage)) {
        state.language = sessionLanguage as SupportedLanguage;
    }

    // Filter off-topic messages WITHOUT consuming an API request
    if (!isOnTopic(userMessage)) {
        const offTopicMsg = offTopicResponses[state.language];
        return { found: false, message: offTopicMsg, needsHumanSupport: false, category: 'off_topic', isLead: false };
    }

    const context = searchRelevantContext(userMessage);
    const response = await generateHumanResponse(userMessage, context, userName, state.history, state.language);

    state.history.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });
    if (state.history.length > 8) state.history.splice(0, 2);
    conversationStates.set(stateKey, state);

    const commercialKeywords = ['precio', 'costo', 'comprar', 'contratar', 'quiero', 'info', 'vender', 'plan', 'bot', 'turnos', 'demo', 'agenda'];
    const isLead = commercialKeywords.some(kw => userMessage.toLowerCase().includes(kw));

    return { found: context.length > 0, message: response, needsHumanSupport: isLead, category: 'smart_sales', isLead };
}

export function getWelcomeMessage(userName: any, category: string, userLanguage?: string): string {
    // CORRECCIÓN: Validar que userName sea un string, si es objeto o nulo, usar Visitante
    const safeName = (typeof userName === 'string' && userName !== '[object Object]') ? userName : 'Visitante';

    const msgs = {
        es: `¡Hola${safeName !== 'Visitante' ? `, ${safeName}` : ''}! 👋 Soy el experto de **Alas Tecno**. ¿Buscás automatizar tu negocio o necesitás soporte?`,
        en: `Hello! 👋 I'm the **Alas Tecno** expert. Looking to automate or need support?`,
        pt: `Olá! 👋 Sou o especialista da **Alas Tecno**. Quer automatizar seu negócio o precisa de suporte?`
    };
    return msgs[(userLanguage || 'es') as SupportedLanguage];
}

export function getAvailableCategories() { return [{ id: 'general', name: 'Soporte & Ventas' }]; }
export function reloadDocuments(): void { loadHelpDocuments(); conversationStates.clear(); }

