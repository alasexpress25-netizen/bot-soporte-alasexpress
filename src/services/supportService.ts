/**
 * Servicio de IA para Soporte Web - Versión 3.0 MEJORADA
 *
 * MEJORAS:
 * - Búsqueda mejorada con múltiples coincidencias
 * - Menú interactivo: muestra temas encontrados para elegir
 * - Listado de documentos disponibles cuando no encuentra
 * - El usuario puede explorar los documentos manualmente
 * - Sistema de estados para conversación más fluida
 *
 * Estructura de carpetas:
 * - docs/main/      -> Documentos de la página web principal
 * - docs/apps/      -> Documentos sobre las apps (Service Pro, etc.)
 * - docs/servicios/ -> Otros servicios
 */

import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';

let groq: Groq | null = null;

// Modelo pequeño y económico
const MODEL_NAME = 'llama-3.1-8b-instant';

// Idiomas soportados
type SupportedLanguage = 'es' | 'en' | 'pt';

// Estado de conversación del usuario
interface ConversationState {
    mode: 'normal' | 'selecting_topic' | 'browsing_docs' | 'viewing_doc';
    foundTopics?: { title: string; filename: string; category: string; score: number }[];
    currentDoc?: string;
    language: SupportedLanguage;
}

// Cache de estados por sesión
const conversationStates = new Map<string, ConversationState>();

// Patrones para detectar idioma
const languagePatterns: { lang: SupportedLanguage; patterns: RegExp[] }[] = [
    {
        lang: 'en',
        patterns: [
            /^hi$/i, /^hey$/i, /^hello$/i,
            /\b(help|how|what|when|where|why|can|could|would|should|the|yes|no|please|thanks|thank you|I'm|I am|my|your|problem|issue|error|need|want)\b/i
        ]
    },
    {
        lang: 'pt',
        patterns: [
            /^oi$/i, /^olá$/i, /^opa$/i, /^eai$/i,
            /\b(ajuda|como|qual|quando|onde|porque|você|não|sim|por favor|obrigado|meu|minha|problema|erro|preciso|quero|tenho)\b/i
        ]
    },
    {
        lang: 'es',
        patterns: [
            /^hola$/i, /^buenas$/i,
            /\b(ayuda|cómo|qué|cuándo|dónde|por qué|sí|no|por favor|gracias|mi|tu|problema|error|necesito|quiero|tengo)\b/i
        ]
    }
];

// Traducciones del sistema de menú
const menuTexts: Record<SupportedLanguage, {
    foundTopics: (count: number) => string;
    selectTopic: string;
    topicSelected: (title: string) => string;
    notFound: (email: string) => string;
    browseDocsOption: string;
    availableDocs: string;
    selectDocNumber: string;
    docContent: (title: string) => string;
    backToMenu: string;
    invalidOption: string;
    contactSupport: (email: string) => string;
    askAnother: string;
}> = {
    es: {
        foundTopics: (count) => `📚 Encontré **${count} tema(s) relacionado(s)**:\n`,
        selectTopic: `\n\n👉 **Escribí el número** del tema que te interesa, o escribí tu pregunta de otra forma.`,
        topicSelected: (title) => `📖 **${title}**\n\n`,
        notFound: (email) => `🤔 No encontré información específica sobre eso.\n\n**Pero puedo ayudarte de otras formas:**\n\n`,
        browseDocsOption: `📋 Escribí **"temas"** para ver todos los documentos disponibles\n📧 O contactá a soporte: `,
        availableDocs: `📚 **Documentos disponibles:**\n\n`,
        selectDocNumber: `\n\n👉 **Escribí el número** del documento que querés ver, o escribí **"menu"** para volver.`,
        docContent: (title) => `📖 **${title}**\n\n`,
        backToMenu: `\n\n---\n💡 Escribí **"menu"** para ver más documentos o hacé otra pregunta.`,
        invalidOption: `❌ Opción no válida. Por favor escribí un número de la lista.`,
        contactSupport: (email) => `\n\n📧 ¿Necesitás más ayuda? Contactanos: **${email}**`,
        askAnother: `\n\n💬 ¿Tenés otra consulta? Escribila o escribí **"temas"** para explorar.`
    },
    en: {
        foundTopics: (count) => `📚 I found **${count} related topic(s)**:\n`,
        selectTopic: `\n\n👉 **Type the number** of the topic you're interested in, or rephrase your question.`,
        topicSelected: (title) => `📖 **${title}**\n\n`,
        notFound: (email) => `🤔 I couldn't find specific information about that.\n\n**But I can help you in other ways:**\n\n`,
        browseDocsOption: `📋 Type **"topics"** to see all available documents\n📧 Or contact support: `,
        availableDocs: `📚 **Available documents:**\n\n`,
        selectDocNumber: `\n\n👉 **Type the number** of the document you want to see, or type **"menu"** to go back.`,
        docContent: (title) => `📖 **${title}**\n\n`,
        backToMenu: `\n\n---\n💡 Type **"menu"** to see more documents or ask another question.`,
        invalidOption: `❌ Invalid option. Please type a number from the list.`,
        contactSupport: (email) => `\n\n📧 Need more help? Contact us: **${email}**`,
        askAnother: `\n\n💬 Have another question? Type it or type **"topics"** to explore.`
    },
    pt: {
        foundTopics: (count) => `📚 Encontrei **${count} tema(s) relacionado(s)**:\n`,
        selectTopic: `\n\n👉 **Digite o número** do tema que te interessa, ou faça sua pergunta de outra forma.`,
        topicSelected: (title) => `📖 **${title}**\n\n`,
        notFound: (email) => `🤔 Não encontrei informação específica sobre isso.\n\n**Mas posso ajudar de outras formas:**\n\n`,
        browseDocsOption: `📋 Digite **"temas"** para ver todos os documentos disponíveis\n📧 Ou contate o suporte: `,
        availableDocs: `📚 **Documentos disponíveis:**\n\n`,
        selectDocNumber: `\n\n👉 **Digite o número** do documento que deseja ver, ou digite **"menu"** para voltar.`,
        docContent: (title) => `📖 **${title}**\n\n`,
        backToMenu: `\n\n---\n💡 Digite **"menu"** para ver mais documentos ou faça outra pergunta.`,
        invalidOption: `❌ Opção inválida. Por favor digite um número da lista.`,
        contactSupport: (email) => `\n\n📧 Precisa de mais ajuda? Contate-nos: **${email}**`,
        askAnother: `\n\n💬 Tem outra dúvida? Digite-a ou digite **"temas"** para explorar.`
    }
};

// Mensajes de bienvenida por idioma
const welcomeMessages: Record<SupportedLanguage, (name: string | null, category: string, catName: string) => string> = {
    es: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? '¡Buen día' :
                         new Date().getHours() < 19 ? '¡Buenas tardes' : '¡Buenas noches';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nSoy el asistente de soporte de **AlasExpress**. 🚀\n\n${category !== 'main' ? `📁 Estás en la sección: **${catName}**\n\n` : ''}¿En qué puedo ayudarte?\n\n💡 **Tips:**\n- Describí tu problema con detalles\n- Escribí **"temas"** para ver todos los documentos disponibles`;
    },
    en: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? 'Good morning' :
                         new Date().getHours() < 19 ? 'Good afternoon' : 'Good evening';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nI'm the **AlasExpress** support assistant. 🚀\n\n${category !== 'main' ? `📁 You're in: **${catName}**\n\n` : ''}How can I help you?\n\n💡 **Tips:**\n- Describe your problem in detail\n- Type **"topics"** to see all available documents`;
    },
    pt: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? 'Bom dia' :
                         new Date().getHours() < 19 ? 'Boa tarde' : 'Boa noite';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nSou o assistente de suporte da **AlasExpress**. 🚀\n\n${category !== 'main' ? `📁 Você está em: **${catName}**\n\n` : ''}Como posso ajudar?\n\n💡 **Dicas:**\n- Descreva seu problema com detalhes\n- Digite **"temas"** para ver todos os documentos disponíveis`;
    }
};

/**
 * Detecta el idioma del mensaje del usuario
 */
function detectLanguage(text: string): SupportedLanguage {
    const normalizedText = text.trim().toLowerCase();
    let maxScore = 0;
    let detectedLang: SupportedLanguage = 'es';

    for (const { lang, patterns } of languagePatterns) {
        let score = 0;
        for (const pattern of patterns) {
            const isExactMatch = pattern.source.startsWith('^') && pattern.source.endsWith('$');
            if (pattern.test(normalizedText)) {
                score += isExactMatch ? 10 : 1;
            }
            const matches = text.match(pattern);
            if (matches && !isExactMatch) {
                score += matches.length;
            }
        }
        if (score > maxScore) {
            maxScore = score;
            detectedLang = lang;
        }
    }

    return detectedLang;
}

// Estructura para documentos con categorías
interface HelpDocument {
    title: string;
    content: string;
    keywords: string[];
    category: string;
    filename: string;
    sections: { heading: string; content: string }[];
}

// Cache de documentos de ayuda
let helpDocuments: Map<string, HelpDocument> = new Map();
let categories: Map<string, { name: string; description: string; docCount: number }> = new Map();

export function initializeAI(): void {
    if (!process.env.GROQ_API_KEY) {
        console.warn('⚠️ GROQ_API_KEY no configurada. IA deshabilitada.');
    } else {
        groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        console.log(`✅ IA inicializada (${MODEL_NAME})`);
    }
    loadHelpDocuments();
}

/**
 * Extrae secciones de un documento markdown
 */
function extractSections(content: string): { heading: string; content: string }[] {
    const sections: { heading: string; content: string }[] = [];
    const lines = content.split('\n');
    let currentHeading = '';
    let currentContent: string[] = [];

    for (const line of lines) {
        const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
            if (currentHeading) {
                sections.push({ heading: currentHeading, content: currentContent.join('\n').trim() });
            }
            currentHeading = headingMatch[1];
            currentContent = [];
        } else {
            currentContent.push(line);
        }
    }
    if (currentHeading) {
        sections.push({ heading: currentHeading, content: currentContent.join('\n').trim() });
    }
    return sections;
}

/**
 * Carga los documentos de ayuda desde la estructura de carpetas
 */
function loadHelpDocuments(): void {
    const docsPath = path.join(__dirname, '..', '..', 'docs');

    if (!fs.existsSync(docsPath)) {
        console.log('📁 Creando estructura de carpetas docs/...');
        fs.mkdirSync(path.join(docsPath, 'main'), { recursive: true });
        fs.mkdirSync(path.join(docsPath, 'apps'), { recursive: true });
        return;
    }

    helpDocuments.clear();
    categories.clear();

    const categoryDefs = [
        { folder: 'main', name: 'Página Web', description: 'Ayuda sobre la página web principal' },
        { folder: 'apps', name: 'Apps', description: 'Ayuda sobre nuestras aplicaciones móviles' },
        { folder: 'servicios', name: 'Servicios', description: 'Información sobre servicios' },
        { folder: '.', name: 'General', description: 'Ayuda general' }
    ];

    for (const catDef of categoryDefs) {
        const catPath = catDef.folder === '.' ? docsPath : path.join(docsPath, catDef.folder);

        if (!fs.existsSync(catPath)) {
            if (catDef.folder !== '.') {
                fs.mkdirSync(catPath, { recursive: true });
            }
            continue;
        }

        const files = fs.readdirSync(catPath).filter(f => f.endsWith('.md'));

        if (files.length > 0) {
            categories.set(catDef.folder === '.' ? 'general' : catDef.folder, {
                name: catDef.name,
                description: catDef.description,
                docCount: files.length
            });
        }

        for (const file of files) {
            const filePath = path.join(catPath, file);
            const content = fs.readFileSync(filePath, 'utf-8');

            const titleMatch = content.match(/^#\s+(.+)$/m);
            const title = titleMatch ? titleMatch[1] : file.replace('.md', '');

            const keywords = extractKeywords(content.toLowerCase());
            const sections = extractSections(content);

            const docKey = `${catDef.folder === '.' ? 'general' : catDef.folder}/${file}`;
            helpDocuments.set(docKey, {
                title,
                content,
                keywords,
                category: catDef.folder === '.' ? 'general' : catDef.folder,
                filename: file,
                sections
            });
        }
    }

    console.log(`📚 ${helpDocuments.size} documentos cargados en ${categories.size} categorías`);
    for (const [cat, info] of categories) {
        console.log(`   📁 ${cat}: ${info.docCount} documentos`);
    }
}

/**
 * Extrae palabras clave de un texto - MEJORADO
 */
function extractKeywords(text: string): string[] {
    const stopWords = new Set([
        'el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'en', 'con', 'por', 'para',
        'que', 'es', 'se', 'no', 'si', 'su', 'al', 'lo', 'como', 'más', 'pero', 'sus',
        'le', 'ya', 'o', 'este', 'ha', 'me', 'sin', 'sobre', 'ser', 'tiene', 'también',
        'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have',
        'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may'
    ]);

    const words = text
        .replace(/[^\w\sáéíóúñ]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 2 && !stopWords.has(word));

    return [...new Set(words)];
}

/**
 * Obtiene las categorías disponibles
 */
export function getAvailableCategories(): { id: string; name: string; description: string; docCount: number }[] {
    return Array.from(categories.entries()).map(([id, info]) => ({
        id,
        ...info
    }));
}

/**
 * NUEVA: Busca múltiples documentos relacionados
 */
function searchMultipleDocuments(query: string, category?: string, limit: number = 5): { document: HelpDocument; score: number }[] {
    const queryKeywords = extractKeywords(query.toLowerCase());
    const results: { document: HelpDocument; score: number }[] = [];

    // Palabras clave importantes para Service Pro / Bot de agenda / Bot soporte
    const importantKeywords = [
        // ServicePro
        'servicepro', 'service', 'pro', 'app', 'aplicación', 'aplicacion',
        // Bot de agenda/turnos
        'bot', 'agenda', 'turno', 'turnos', 'reserva', 'reservar', 'cita', 'citas', 'agendar',
        'cancelar', 'cancelación', 'cancelacion', 'modificar', 'cambiar',
        // Configuración
        'firebase', 'configurar', 'configuración', 'configuracion', 'instalar', 'instalación',
        // Pagos
        'suscripción', 'suscripcion', 'pago', 'pagar', 'precio', 'plan', 'planes',
        // Notificaciones
        'notificaciones', 'notificación', 'notificacion', 'push', 'recordatorio', 'recordatorios',
        // Horarios
        'horario', 'horarios', 'hora', 'horas', 'disponibilidad',
        // Clientes/Profesionales
        'cliente', 'clientes', 'profesional', 'profesionales',
        // Soporte
        'soporte', 'ayuda', 'problema', 'error', 'falla', 'no funciona'
    ];

    for (const [key, doc] of helpDocuments) {
        if (category && category !== 'all' && category !== 'main' && doc.category !== category) {
            continue;
        }

        let score = 0;

        // Buscar en keywords
        for (const keyword of queryKeywords) {
            if (doc.keywords.includes(keyword)) {
                score += 3;
            }
            if (doc.keywords.some(k => k.includes(keyword) || keyword.includes(k))) {
                score += 1;
            }
            // Bonus extra para palabras importantes
            if (importantKeywords.includes(keyword)) {
                if (doc.title.toLowerCase().includes(keyword) || doc.content.toLowerCase().includes(keyword)) {
                    score += 5;
                }
            }
        }

        // Bonus si el título contiene alguna palabra clave
        for (const keyword of queryKeywords) {
            if (doc.title.toLowerCase().includes(keyword)) {
                score += 5;
            }
        }

        // Buscar en secciones
        for (const section of doc.sections) {
            for (const keyword of queryKeywords) {
                if (section.heading.toLowerCase().includes(keyword)) {
                    score += 4;
                }
            }
        }

        if (score > 0) {
            results.push({ document: doc, score });
        }
    }

    // Ordenar por score y limitar
    return results.sort((a, b) => b.score - a.score).slice(0, limit);
}

/**
 * NUEVA: Obtiene lista de todos los documentos disponibles
 */
function getAllDocumentsList(): { title: string; filename: string; category: string }[] {
    const docs: { title: string; filename: string; category: string }[] = [];

    for (const [key, doc] of helpDocuments) {
        docs.push({
            title: doc.title,
            filename: key,
            category: doc.category
        });
    }

    return docs;
}

/**
 * Genera respuesta con IA basándose en el documento
 */
async function generateResponse(
    userMessage: string,
    documentContent: string,
    userName: string | null,
    language: SupportedLanguage
): Promise<string> {
    if (!groq) {
        // Sin IA, devolver un resumen del contenido
        const lines = documentContent.split('\n').filter(l => l.trim());
        return lines.slice(0, 20).join('\n');
    }

    const langInstructions: Record<SupportedLanguage, string> = {
        es: 'Respondé en español de Argentina usando "vos". Sé conciso y claro.',
        en: 'Respond in English. Be concise and clear.',
        pt: 'Responda em português. Seja conciso e claro.'
    };

    try {
        const completion = await groq.chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: `Sos un asistente de soporte técnico amigable para AlasExpress.
${langInstructions[language]}
Usuario: ${userName || 'Cliente'}

REGLAS:
1. Usá SOLO la información del documento proporcionado
2. Si el documento tiene pasos, listalos claramente
3. NO inventes información que no esté en el documento
4. Si la información no está completa, decilo honestamente
5. Sé breve (máximo 5-6 oraciones o los pasos necesarios)`
                },
                {
                    role: 'user',
                    content: `Pregunta: "${userMessage}"\n\nDocumento de referencia:\n${documentContent.substring(0, 2000)}`
                }
            ],
            model: MODEL_NAME,
            temperature: 0.3,
            max_tokens: 500
        });

        return completion.choices[0].message.content || documentContent.substring(0, 500);
    } catch (error) {
        console.error('Error generando respuesta:', error);
        return documentContent.substring(0, 500);
    }
}

export interface SupportResponse {
    found: boolean;
    message: string;
    needsHumanSupport: boolean;
    category?: string;
}

/**
 * PRINCIPAL: Procesa un mensaje de soporte con sistema de menú interactivo
 */
export async function handleSupportMessage(
    userMessage: string,
    userName: string | null,
    category: string,
    supportEmail: string,
    sessionLanguage?: string,
    sessionId?: string
): Promise<SupportResponse> {
    const language = (sessionLanguage && ['es', 'en', 'pt'].includes(sessionLanguage))
        ? sessionLanguage as SupportedLanguage
        : detectLanguage(userMessage);

    const txt = menuTexts[language];
    const msg = userMessage.trim().toLowerCase();

    // Obtener o crear estado de conversación
    const stateKey = sessionId || 'default';
    let state = conversationStates.get(stateKey) || { mode: 'normal', language };
    state.language = language;

    console.log(`🌍 Idioma: ${language}, Modo: ${state.mode}, Mensaje: "${msg}"`);

    // ===== COMANDOS ESPECIALES =====

    // Comando "temas" / "topics" / "menu" - listar todos los documentos
    if (msg === 'temas' || msg === 'topics' || msg === 'menu' || msg === 'documentos' || msg === 'docs') {
        const allDocs = getAllDocumentsList();
        let response = txt.availableDocs;

        allDocs.forEach((doc, index) => {
            const catEmoji = doc.category === 'apps' ? '📱' : doc.category === 'main' ? '🌐' : '📄';
            response += `${index + 1}️⃣ ${catEmoji} **${doc.title}**\n`;
        });

        response += txt.selectDocNumber;

        state.mode = 'browsing_docs';
        state.foundTopics = allDocs.map((d, i) => ({
            title: d.title,
            filename: d.filename,
            category: d.category,
            score: 0
        }));
        conversationStates.set(stateKey, state);

        return {
            found: true,
            message: response,
            needsHumanSupport: false,
            category: 'menu'
        };
    }

    // ===== MODOS DE NAVEGACIÓN =====

    // Si está navegando documentos y envía un número
    if ((state.mode === 'browsing_docs' || state.mode === 'selecting_topic') && /^\d+$/.test(msg)) {
        const num = parseInt(msg);
        const topics = state.foundTopics || [];

        if (num >= 1 && num <= topics.length) {
            const selected = topics[num - 1];
            const docKey = selected.filename.includes('/') ? selected.filename : `${selected.category}/${selected.filename}`;
            const doc = helpDocuments.get(docKey);

            if (doc) {
                state.mode = 'viewing_doc';
                state.currentDoc = docKey;
                conversationStates.set(stateKey, state);

                // Generar respuesta usando IA si está disponible
                let response = txt.topicSelected(doc.title);

                if (groq) {
                    const aiResponse = await generateResponse(
                        `Dame un resumen de este documento`,
                        doc.content,
                        userName,
                        language
                    );
                    response += aiResponse;
                } else {
                    // Sin IA, mostrar primeras líneas
                    const preview = doc.content.split('\n').slice(0, 15).join('\n');
                    response += preview;
                }

                response += txt.backToMenu;
                response += txt.contactSupport(supportEmail);

                return {
                    found: true,
                    message: response,
                    needsHumanSupport: false,
                    category: doc.category
                };
            }
        }

        return {
            found: false,
            message: txt.invalidOption,
            needsHumanSupport: false
        };
    }

    // ===== BÚSQUEDA NORMAL =====

    // Resetear modo a normal
    state.mode = 'normal';

    // Buscar documentos relacionados
    const matches = searchMultipleDocuments(msg, category);

    if (matches.length === 0) {
        // NO encontró nada - ofrecer explorar documentos
        const allDocs = getAllDocumentsList();

        let response = txt.notFound(supportEmail);
        response += txt.browseDocsOption + `**${supportEmail}**\n\n`;
        response += `📚 **Documentos que tengo:**\n`;

        allDocs.slice(0, 5).forEach((doc, index) => {
            const catEmoji = doc.category === 'apps' ? '📱' : doc.category === 'main' ? '🌐' : '📄';
            response += `${index + 1}️⃣ ${catEmoji} ${doc.title}\n`;
        });

        if (allDocs.length > 5) {
            response += `\n...y ${allDocs.length - 5} más. Escribí **"temas"** para ver todos.`;
        }

        response += txt.selectDocNumber;

        state.mode = 'browsing_docs';
        state.foundTopics = allDocs.map(d => ({
            title: d.title,
            filename: d.filename,
            category: d.category,
            score: 0
        }));
        conversationStates.set(stateKey, state);

        return {
            found: false,
            message: response,
            needsHumanSupport: true,
            category: 'general'
        };
    }

    if (matches.length === 1 && matches[0].score >= 8) {
        // UN solo documento con alta confianza - responder directo
        const doc = matches[0].document;

        const response = await generateResponse(msg, doc.content, userName, language);

        return {
            found: true,
            message: response + txt.askAnother + txt.contactSupport(supportEmail),
            needsHumanSupport: false,
            category: doc.category
        };
    }

    // MÚLTIPLES documentos encontrados - mostrar opciones
    let response = txt.foundTopics(matches.length);

    matches.forEach((match, index) => {
        const catEmoji = match.document.category === 'apps' ? '📱' : match.document.category === 'main' ? '🌐' : '📄';
        response += `${index + 1}️⃣ ${catEmoji} **${match.document.title}**\n`;
    });

    response += txt.selectTopic;

    state.mode = 'selecting_topic';
    state.foundTopics = matches.map(m => ({
        title: m.document.title,
        filename: m.document.filename,
        category: m.document.category,
        score: m.score
    }));
    conversationStates.set(stateKey, state);

    return {
        found: true,
        message: response,
        needsHumanSupport: false,
        category: 'multiple'
    };
}

/**
 * Respuesta de bienvenida según categoría e idioma
 */
export function getWelcomeMessage(userName: string | null, category: string, userLanguage?: string): string {
    const catInfo = categories.get(category);
    const catName = catInfo?.name || 'General';

    let language: SupportedLanguage = 'es';
    if (userLanguage && ['es', 'en', 'pt'].includes(userLanguage)) {
        language = userLanguage as SupportedLanguage;
    }

    return welcomeMessages[language](userName, category, catName);
}

/**
 * Obtener el idioma detectado de un mensaje
 */
export function getDetectedLanguage(text: string): string {
    return detectLanguage(text);
}

/**
 * Recargar documentos de ayuda
 */
export function reloadDocuments(): void {
    helpDocuments.clear();
    categories.clear();
    conversationStates.clear();
    loadHelpDocuments();
}
