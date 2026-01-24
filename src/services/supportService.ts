/**
 * Servicio de IA para Soporte y VENTAS - Versión 5.3 "FIXED"
 */

import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';

let groq: Groq | null = null;
const MODEL_SMART = 'llama-3.1-70b-versatile';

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
    if (process.env.GROQ_API_KEY) {
        groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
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

async function generateHumanResponse(userMessage: string, context: string, userName: string | null, history: { role: 'user' | 'assistant'; content: string }[]): Promise<string> {
    if (!groq) return "IA no configurada.";
    const systemPrompt = `Eres el Asistente Experto y Vendedor de AlasExpress. Habla de "vos" (argentino).
    Si preguntan por el bot de turnos, ServicePro o precios, sé entusiasta y vende los beneficios de automatizar el negocio.
    \n\nCONTEXTO:\n${context || 'AlasExpress ofrece Apps de gestión y bots de WhatsApp.'}`;
    try {
        const completion = await groq.chat.completions.create({
            messages: [{ role: 'system', content: systemPrompt }, ...history.slice(-6), { role: 'user', content: userMessage }],
            model: MODEL_SMART,
            temperature: 0.7,
        });
        return completion.choices[0].message.content || "Error de respuesta.";
    } catch (error) { return "Error técnico de IA."; }
}

export interface SupportResponse {
    found: boolean;
    message: string;
    needsHumanSupport: boolean;
    category?: string;
    isLead?: boolean;
}

export async function handleSupportMessage(userMessage: string, userName: string | null, category: string, supportEmail: string, sessionLanguage?: string, sessionId?: string): Promise<SupportResponse> {
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: (sessionLanguage || 'es') as SupportedLanguage, history: [] };
    const context = searchRelevantContext(userMessage);
    const response = await generateHumanResponse(userMessage, context, userName, state.history);
    state.history.push({ role: 'user', content: userMessage }, { role: 'assistant', content: response });
    if (state.history.length > 10) state.history.splice(0, 2);
    conversationStates.set(stateKey, state);

    const commercialKeywords = ['precio', 'costo', 'comprar', 'contratar', 'quiero', 'info', 'vender', 'plan', 'bot', 'turnos', 'demo', 'agenda'];
    const isLead = commercialKeywords.some(kw => userMessage.toLowerCase().includes(kw));

    return {
        found: context.length > 0,
        message: response,
        needsHumanSupport: isLead,
        category: 'smart_sales',
        isLead
    };
}

export function getWelcomeMessage(userName: string | null, category: string, userLanguage?: string): string {
    const msgs = {
        es: `¡Hola${userName ? `, ${userName}` : ''}! 👋 Soy el experto de **AlasExpress**. ¿Buscás automatizar tu negocio o necesitás soporte?`,
        en: `Hello! 👋 I'm the **AlasExpress** expert. Looking to automate or need support?`,
        pt: `Olá! 👋 Sou o especialista da **AlasExpress**. Quer automatizar seu negócio ou precisa de suporte?`
    };
    return msgs[(userLanguage || 'es') as SupportedLanguage];
}

export function getAvailableCategories() { return [{ id: 'general', name: 'Soporte & Ventas' }]; }
export function reloadDocuments(): void { loadHelpDocuments(); conversationStates.clear(); }
