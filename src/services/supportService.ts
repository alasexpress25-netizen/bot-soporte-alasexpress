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
    const subdirs = ['main', 'apps', 'servicios'];
    subdirs.forEach(dir => {
        const fullPath = path.join(docsPath, dir);
        if (!fs.existsSync(fullPath)) return;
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

function searchRelevantContext(query: string): string {
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const matches: { doc: HelpDocument; score: number }[] = [];
    for (const [key, doc] of helpDocuments) {
        let score = 0;
        words.forEach(w => {
            if (doc.title.toLowerCase().includes(w)) score += 10;
            if (doc.content.toLowerCase().includes(w)) score += 2;
        });
        if (score > 0) matches.push({ doc, score });
    }
    return matches.sort((a, b) => b.score - a.score).slice(0, 3).map(m => `DOC: ${m.doc.title}\nCONTENIDO: ${m.doc.content}`).join('\n\n---\n\n');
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

    const systemPrompt = `Eres el Asistente Experto de AlasTecno.
    IDIOMA OBLIGATORIO: ${langInstructions[language]}
    REGLA DE ORO: Solo puedes hablar sobre AlasTecno y sus servicios tecnológicos.
    DATOS DE CONTACTO OFICIALES (usá SIEMPRE estos datos, NUNCA inventes otros):
    - WhatsApp: +54 9 11 3465-9651
    - Email: contacto@alastecno.com
    Usuario: ${safeName}`;

    try {
        const messages: any[] = [{ role: 'system', content: systemPrompt }];
        history.slice(-4).forEach(h => messages.push({ role: h.role, content: h.content }));
        messages.push({ role: 'user', content: userMessage });

        const completion = await groq.chat.completions.create({
            messages,
            model: MODEL_SMART,
            temperature: 0.5,
            max_tokens: 400
        });
        return completion.choices[0].message.content || "Sin respuesta.";
    } catch (error: any) {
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

export async function handleSupportMessage(userMessage: string, userName: any, category: string, supportEmail: string, sessionLanguage?: string, sessionId?: string): Promise<SupportResponse> {
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: (sessionLanguage || 'es') as SupportedLanguage, history: [] };

    if (sessionLanguage && ['es', 'en', 'pt'].includes(sessionLanguage)) {
        state.language = sessionLanguage as SupportedLanguage;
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

