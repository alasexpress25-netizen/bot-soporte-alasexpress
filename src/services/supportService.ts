/**
 * Servicio de IA para Soporte Web - Versión 5.0 "CONVERSACIONAL"
 *
 * Cambios clave:
 * - Ya no muestra menús de números por defecto (esto lo hacía sentir como un contestador).
 * - Realiza RAG (Retrieval Augmented Generation): Lee múltiples docs y responde directamente.
 * - Solo muestra la lista de temas si el usuario lo pide explícitamente.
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

const welcomeMessages: Record<SupportedLanguage, (name: string | null) => string> = {
    es: (name) => `¡Hola${name ? `, ${name}` : ''}! 👋 Soy el asistente experto de **AlasExpress**. Contame, ¿en qué puedo ayudarte hoy?`,
    en: (name) => `Hello${name ? `, ${name}` : ''}! 👋 I'm the **AlasExpress** expert assistant. How can I help you today?`,
    pt: (name) => `Olá${name ? `, ${name}` : ''}! 👋 Sou o assistente especialista da **AlasExpress**. Como posso ajudar hoje?`
};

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

    // Tomar los 3 documentos más relevantes y combinarlos
    return matches
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map(m => `DOC: ${m.doc.title}\nCONTENIDO: ${m.doc.content}`)
        .join('\n\n---\n\n');
}

async function generateHumanResponse(
    userMessage: string,
    context: string,
    userName: string | null,
    history: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
    if (!groq) return "Lo siento, la IA no está configurada.";

    const systemPrompt = `Eres el asistente de soporte experto de AlasExpress.
Tu personalidad es idéntica a la de un asistente de IA avanzado: inteligente, resolutivo, amable y muy humano.
Usa el español de Argentina (habla de "vos"), sé directo y evita parecer un robot con opciones numeradas.

INSTRUCCIONES:
1. Si el "CONTEXTO DE DOCUMENTOS" tiene la respuesta, úsala para responder de forma natural.
2. Si la pregunta es general, responde con tu conocimiento experto sobre gestión de peluquerías y tecnología.
3. No digas "según el documento", simplemente da la información como si fuera tu propio conocimiento.
4. Si el usuario te saluda, salúdalo con calidez.
5. Al final de una explicación técnica, ofrece ayuda adicional de forma sutil.

CONTEXTO DE DOCUMENTOS DE ALASEXPRESS:
${context || 'No hay documentos específicos, usa tu conocimiento general del sistema.'}

Usuario actual: ${userName || 'Cliente'}`;

    try {
        const completion = await groq.chat.completions.create({
            messages: [
                { role: 'system', content: systemPrompt },
                ...history.slice(-6),
                { role: 'user', content: userMessage }
            ],
            model: MODEL_SMART,
            temperature: 0.7,
        });
        return completion.choices[0].message.content || "No pude generar una respuesta.";
    } catch (error) {
        console.error("Error Groq:", error);
        return "Perdón, tuve un problema técnico. ¿Podés repetirme la pregunta?";
    }
}

export async function handleSupportMessage(
    userMessage: string,
    userName: string | null,
    category: string,
    supportEmail: string,
    sessionLanguage?: string,
    sessionId?: string
): Promise<{ found: boolean; message: string; needsHumanSupport: boolean }> {

    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { language: 'es' as SupportedLanguage, history: [] };

    // Buscar contexto en los documentos
    const context = searchRelevantContext(userMessage);

    // Generar respuesta humana directamente
    const response = await generateHumanResponse(userMessage, context, userName, state.history);

    // Guardar en historial
    state.history.push({ role: 'user', content: userMessage });
    state.history.push({ role: 'assistant', content: response });
    if (state.history.length > 10) state.history.shift();
    conversationStates.set(stateKey, state);

    return {
        found: context.length > 0,
        message: response,
        needsHumanSupport: false
    };
}

export function getWelcomeMessage(userName: string | null, category: string, userLanguage?: string): string {
    const lang = (userLanguage || 'es') as SupportedLanguage;
    return welcomeMessages[lang](userName);
}

export function getAvailableCategories() {
    return [{ id: 'general', name: 'Soporte General' }];
}

export function reloadDocuments(): void {
    loadHelpDocuments();
    conversationStates.clear();
}
