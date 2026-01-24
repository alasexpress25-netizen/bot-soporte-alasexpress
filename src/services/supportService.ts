/**
 * Servicio de IA para Soporte Web - Versión 4.0 "SMART"
 *
 * MEJORAS:
 * - Memoria de conversación (History)
 * - Conocimiento general híbrido (Documentos + IA)
 * - Modelo Llama 3.1 70B para mayor razonamiento
 * - Detección de intención mejorada
 */

import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';

let groq: Groq | null = null;

// Modelos: 8b para tareas rápidas, 70b para respuestas inteligentes
const MODEL_FAST = 'llama-3.1-8b-instant';
const MODEL_SMART = 'llama-3.1-70b-versatile';

type SupportedLanguage = 'es' | 'en' | 'pt';

interface ConversationState {
    mode: 'normal' | 'selecting_topic' | 'browsing_docs' | 'viewing_doc';
    foundTopics?: { title: string; filename: string; category: string; score: number }[];
    currentDoc?: string;
    language: SupportedLanguage;
    history: { role: 'user' | 'assistant'; content: string }[];
}

const conversationStates = new Map<string, ConversationState>();

// Patrones para detectar idioma (simplificado)
const languagePatterns: { lang: SupportedLanguage; patterns: RegExp[] }[] = [
    { lang: 'en', patterns: [/\b(help|how|what|when|where|yes|thanks)\b/i] },
    { lang: 'pt', patterns: [/\b(ajuda|como|qual|quando|sim|obrigado)\b/i] },
    { lang: 'es', patterns: [/\b(ayuda|cómo|qué|cuándo|sí|gracias)\b/i] }
];

const menuTexts: Record<SupportedLanguage, any> = {
    es: {
        foundTopics: (count: number) => `📚 Encontré **${count} temas** que podrían ayudarte:\n`,
        selectTopic: `\n\n👉 **Escribí el número** del tema o seguí preguntándome si necesitás más detalle.`,
        topicSelected: (title: string) => `📖 **${title}**\n\n`,
        availableDocs: `📚 **Documentos disponibles:**\n\n`,
        selectDocNumber: `\n\n👉 **Escribí el número** para leerlo, o escribí **"menu"** para volver.`,
        backToMenu: `\n\n---\n💡 Escribí **"temas"** para ver más o hacé otra pregunta.`,
        invalidOption: `❌ Opción no válida. Por favor elegí un número de la lista.`,
        contactSupport: (email: string) => `\n\n📧 ¿Necesitás un humano? Escribinos a **${email}**`,
        askAnother: `\n\n💬 ¿En qué más puedo ayudarte?`
    },
    en: {
        foundTopics: (count: number) => `📚 I found **${count} topics** that might help:\n`,
        selectTopic: `\n\n👉 **Type the number** or keep asking for more details.`,
        topicSelected: (title: string) => `📖 **${title}**\n\n`,
        availableDocs: `📚 **Available documents:**\n\n`,
        selectDocNumber: `\n\n👉 **Type the number** to read it, or type **"menu"** to go back.`,
        backToMenu: `\n\n---\n💡 Type **"topics"** to see more or ask another question.`,
        invalidOption: `❌ Invalid option. Please choose a number from the list.`,
        contactSupport: (email: string) => `\n\n📧 Need a human? Email us at **${email}**`,
        askAnother: `\n\n💬 How else can I help you?`
    },
    pt: {
        foundTopics: (count: number) => `📚 Encontrei **${count} temas** que podem ajudar:\n`,
        selectTopic: `\n\n👉 **Digite o número** ou continue perguntando.`,
        topicSelected: (title: string) => `📖 **${title}**\n\n`,
        availableDocs: `📚 **Documentos disponíveis:**\n\n`,
        selectDocNumber: `\n\n👉 **Digite o número** para ler, ou digite **"menu"** para voltar.`,
        backToMenu: `\n\n---\n💡 Digite **"temas"** para ver mais ou faça outra pergunta.`,
        invalidOption: `❌ Opção inválida. Escolha um número da lista.`,
        contactSupport: (email: string) => `\n\n📧 Precisa de um humano? E-mail: **${email}**`,
        askAnother: `\n\n💬 Como mais posso ajudar?`
    }
};

const welcomeMessages: Record<SupportedLanguage, (name: string | null, catName: string) => string> = {
    es: (name, catName) => `¡Hola${name ? `, ${name}` : ''}! 👋 Soy tu asistente experto de **AlasExpress**. 🚀\n\n¿En qué puedo ayudarte hoy?\n\n(Sección: ${catName})`,
    en: (name, catName) => `Hello${name ? `, ${name}` : ''}! 👋 I'm your **AlasExpress** expert assistant. 🚀\n\nHow can I help you today?\n\n(Section: ${catName})`,
    pt: (name, catName) => `Olá${name ? `, ${name}` : ''}! 👋 Sou seu assistente especialista da **AlasExpress**. 🚀\n\nComo posso ajudar hoje?\n\n(Seção: ${catName})`
};

interface HelpDocument {
    title: string;
    content: string;
    keywords: string[];
    category: string;
    filename: string;
}

let helpDocuments: Map<string, HelpDocument> = new Map();
let categories: Map<string, { name: string; docCount: number }> = new Map();

export function initializeAI(): void {
    if (process.env.GROQ_API_KEY) {
        groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        console.log(`✅ IA Smart Inicializada (${MODEL_SMART})`);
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

        const files = fs.readdirSync(fullPath).filter(f => f.endsWith('.md'));
        categories.set(dir, { name: dir.charAt(0).toUpperCase() + dir.slice(1), docCount: files.length });

        files.forEach(file => {
            const content = fs.readFileSync(path.join(fullPath, file), 'utf-8');
            const title = (content.match(/^#\s+(.+)$/m) || [null, file])[1] || file;
            helpDocuments.set(`${dir}/${file}`, {
                title,
                content,
                keywords: extractKeywords(content + " " + title),
                category: dir,
                filename: file
            });
        });
    });
}

function extractKeywords(text: string): string[] {
    return text.toLowerCase().replace(/[^\w\sáéíóúñ]/g, ' ').split(/\s+/).filter(w => w.length > 3);
}

/**
 * Busca documentos relevantes
 */
function searchDocuments(query: string, category?: string): { doc: HelpDocument; score: number }[] {
    const words = extractKeywords(query);
    const results: any[] = [];

    for (const [key, doc] of helpDocuments) {
        if (category && category !== 'all' && category !== 'main' && doc.category !== category) continue;
        let score = 0;
        words.forEach(w => {
            if (doc.title.toLowerCase().includes(w)) score += 10;
            if (doc.keywords.includes(w)) score += 2;
        });
        if (score > 0) results.push({ doc, score });
    }
    return results.sort((a, b) => b.score - a.score).slice(0, 5);
}

/**
 * Genera respuesta inteligente usando Historia + Documentos + Conocimiento General
 */
async function generateSmartResponse(
    userMessage: string,
    documentContent: string | null,
    userName: string | null,
    language: SupportedLanguage,
    history: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
    if (!groq) return "Servicio de IA no disponible temporalmente.";

    const systemPrompt = `Sos el asistente de soporte experto de AlasExpress, una plataforma líder en gestión de peluquerías y centros de estética.
Tu objetivo es ayudar al usuario de forma cálida, profesional y resolutiva.

CONTEXTO DE ALASEXPRESS:
- Ofrecemos: App Service Pro (para profesionales), Bot de Agenda WhatsApp (para clientes) y Panel Web.
- Estilo: Amigable, usa "vos" (español Argentina), sé conciso pero útil.

REGLAS DE RESPUESTA:
1. PRIORIDAD: Si hay un "DOCUMENTO DE REFERENCIA", usalo para dar la respuesta oficial.
2. HIBRIDEZ: Si el documento no cubre todo, usá tu conocimiento general sobre peluquerías y tecnología para completar la ayuda.
3. MEMORIA: Tené en cuenta el historial de la conversación para no repetirte y entender el contexto.
4. HONESTIDAD: Si algo es muy técnico o requiere intervención humana, indicá que deben contactar a soporte@alasexpress.com.

Usuario actual: ${userName || 'Cliente'}`;

    const messages: any[] = [{ role: 'system', content: systemPrompt }];

    // Agregar historial limitado a los últimos 6 mensajes
    messages.push(...history.slice(-6));

    // Prompt de usuario con o sin documento
    let content = userMessage;
    if (documentContent) {
        content = `DOCUMENTO DE REFERENCIA:\n---\n${documentContent.substring(0, 3000)}\n---\n\nPregunta del usuario: ${userMessage}`;
    } else {
        content = `(No hay documento específico para esta consulta, responde con conocimiento general de AlasExpress) Pregunta: ${userMessage}`;
    }

    messages.push({ role: 'user', content });

    try {
        const completion = await groq.chat.completions.create({
            messages,
            model: MODEL_SMART,
            temperature: 0.6,
            max_tokens: 800
        });
        return completion.choices[0].message.content || "Lo siento, no pude procesar una respuesta.";
    } catch (error) {
        console.error("Error Groq:", error);
        return "Tuve un problema al pensar la respuesta. ¿Podés intentar de nuevo?";
    }
}

/**
 * Manejador principal de mensajes
 */
export async function handleSupportMessage(
    userMessage: string,
    userName: string | null,
    category: string,
    supportEmail: string,
    sessionLanguage?: string,
    sessionId?: string
): Promise<{ found: boolean; message: string; needsHumanSupport: boolean; category?: string }> {

    const language = (sessionLanguage || 'es') as SupportedLanguage;
    const txt = menuTexts[language];
    const msg = userMessage.trim().toLowerCase();
    const stateKey = sessionId || 'default';

    let state = conversationStates.get(stateKey) || { mode: 'normal', language, history: [] };
    if (!state.history) state.history = [];

    // Comandos de menú
    if (['temas', 'menu', 'docs', 'ayuda'].includes(msg)) {
        state.mode = 'browsing_docs';
        const allDocs = Array.from(helpDocuments.values());
        let response = txt.availableDocs;
        allDocs.forEach((d, i) => response += `${i + 1}️⃣ ${d.title}\n`);
        state.foundTopics = allDocs.map(d => ({ ...d, score: 0 }));
        conversationStates.set(stateKey, state);
        return { found: true, message: response + txt.selectDocNumber, needsHumanSupport: false };
    }

    // Navegación por números
    if ((state.mode === 'browsing_docs' || state.mode === 'selecting_topic') && /^\d+$/.test(msg)) {
        const index = parseInt(msg) - 1;
        if (state.foundTopics && state.foundTopics[index]) {
            const selected = state.foundTopics[index];
            const doc = helpDocuments.get(`${selected.category}/${selected.filename}`);
            if (doc) {
                const aiResponse = await generateSmartResponse(userMessage, doc.content, userName, language, state.history);
                state.history.push({ role: 'user', content: userMessage });
                state.history.push({ role: 'assistant', content: aiResponse });
                state.mode = 'normal';
                conversationStates.set(stateKey, state);
                return { found: true, message: aiResponse + txt.backToMenu, needsHumanSupport: false };
            }
        }
    }

    // Búsqueda Inteligente
    const matches = searchDocuments(msg, category);
    let responseMessage = "";
    let found = false;

    if (matches.length === 1 && matches[0].score > 15) {
        // Match perfecto
        responseMessage = await generateSmartResponse(userMessage, matches[0].doc.content, userName, language, state.history);
        found = true;
    } else if (matches.length > 1) {
        // Múltiples opciones
        let list = txt.foundTopics(matches.length);
        matches.forEach((m, i) => list += `${i + 1}️⃣ ${m.doc.title}\n`);
        state.mode = 'selecting_topic';
        state.foundTopics = matches.map(m => ({ ...m.doc, score: m.score }));
        conversationStates.set(stateKey, state);
        return { found: true, message: list + txt.selectTopic, needsHumanSupport: false };
    } else {
        // No hay docs o score bajo -> Usar IA con conocimiento general (EL "CEREBRO")
        responseMessage = await generateSmartResponse(userMessage, null, userName, language, state.history);
        found = false;
    }

    // Actualizar historial y estado
    state.history.push({ role: 'user', content: userMessage });
    state.history.push({ role: 'assistant', content: responseMessage });
    if (state.history.length > 10) state.history.shift(); // Mantener historial corto
    conversationStates.set(stateKey, state);

    return {
        found,
        message: responseMessage + (found ? txt.askAnother : txt.contactSupport(supportEmail)),
        needsHumanSupport: !found,
        category: found ? 'doc_match' : 'general_ai'
    };
}

export function getWelcomeMessage(userName: string | null, category: string, userLanguage?: string): string {
    const language = (userLanguage || 'es') as SupportedLanguage;
    const catName = categories.get(category)?.name || 'General';
    return welcomeMessages[language](userName, catName);
}

export function getAvailableCategories() {
    return Array.from(categories.entries()).map(([id, info]) => ({ id, ...info }));
}

export function reloadDocuments(): void {
    loadHelpDocuments();
    conversationStates.clear();
}
