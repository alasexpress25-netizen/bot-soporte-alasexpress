/**
 * Servicio de IA para Soporte Web - Económico y eficiente
 * Versión 2.0 - Con soporte para múltiples carpetas de documentos
 * Versión 2.1 - Con detección automática de idioma
 *
 * Estructura de carpetas:
 * - docs/main/      -> Documentos de la página web principal
 * - docs/apps/      -> Documentos sobre las apps
 * - docs/servicios/ -> Otros servicios
 *
 * Usa búsqueda por palabras clave + IA solo cuando es necesario
 * para minimizar el consumo de tokens.
 *
 * NUEVO: Detecta el idioma del usuario y responde en el mismo idioma
 */

import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';

let groq: Groq | null = null;

// Modelo pequeño y económico
const MODEL_NAME = 'llama-3.1-8b-instant';

// Idiomas soportados
type SupportedLanguage = 'es' | 'en' | 'pt' | 'fr' | 'de' | 'it';

// Patrones para detectar idioma - Mejorado para palabras cortas
const languagePatterns: { lang: SupportedLanguage; patterns: RegExp[] }[] = [
    {
        lang: 'en',
        patterns: [
            /^hi$/i,
            /^hey$/i,
            /^hello$/i,
            /\b(help|how|what|when|where|why|can|could|would|should|the|and|yes|no|please|thanks|thank you|I'm|I am|my|your|problem|issue|error|need|want|good morning|good afternoon|good evening)\b/i
        ]
    },
    {
        lang: 'pt',
        patterns: [
            /^oi$/i,
            /^olá$/i,
            /^opa$/i,
            /^eai$/i,
            /^e aí$/i,
            /\b(ajuda|como|qual|quando|onde|porque|você|não|sim|por favor|obrigado|obrigada|meu|minha|problema|erro|preciso|quero|tenho|está|estou|bom dia|boa tarde|boa noite|tudo bem)\b/i
        ]
    },
    {
        lang: 'fr',
        patterns: [
            /^salut$/i,
            /^bonjour$/i,
            /^bonsoir$/i,
            /\b(aide|comment|quoi|quand|où|pourquoi|vous|oui|non|s'il vous plaît|merci|mon|ma|problème|erreur|besoin|veux|je suis)\b/i
        ]
    },
    {
        lang: 'de',
        patterns: [
            /^hallo$/i,
            /^guten tag$/i,
            /\b(hilfe|wie|was|wann|wo|warum|ja|nein|bitte|danke|mein|meine|problem|fehler|brauche|will|ich bin|haben|können|guten morgen|guten abend)\b/i
        ]
    },
    {
        lang: 'it',
        patterns: [
            /^ciao$/i,
            /^salve$/i,
            /\b(aiuto|come|cosa|quando|dove|perché|sì|no|per favore|grazie|mio|mia|problema|errore|bisogno|voglio|sono|ho|buongiorno|buonasera)\b/i
        ]
    },
    {
        lang: 'es',
        patterns: [
            /^hola$/i,
            /^buenas$/i,
            /\b(ayuda|cómo|qué|cuándo|dónde|por qué|sí|no|por favor|gracias|mi|tu|problema|error|necesito|quiero|tengo|estoy|buen día|buenas tardes|buenas noches)\b/i
        ]
    }
];

// Mensajes de bienvenida por idioma
const welcomeMessages: Record<SupportedLanguage, (name: string | null, category: string, catName: string) => string> = {
    es: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? '¡Buen día' :
                         new Date().getHours() < 19 ? '¡Buenas tardes' : '¡Buenas noches';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nSoy el asistente de soporte de **AlasExpress**. 🚀\n\n${category !== 'main' ? `📁 Estás en la sección: **${catName}**\n` : ''}Contame tu problema o pregunta y voy a intentar ayudarte.\n\n💡 **Tip:** Mientras más detalles me des, mejor voy a poder asistirte.`;
    },
    en: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? 'Good morning' :
                         new Date().getHours() < 19 ? 'Good afternoon' : 'Good evening';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nI'm the **AlasExpress** support assistant. 🚀\n\n${category !== 'main' ? `📁 You're in: **${catName}**\n` : ''}Tell me your problem or question and I'll try to help you.\n\n💡 **Tip:** The more details you give me, the better I can assist you.`;
    },
    pt: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? 'Bom dia' :
                         new Date().getHours() < 19 ? 'Boa tarde' : 'Boa noite';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nSou o assistente de suporte da **AlasExpress**. 🚀\n\n${category !== 'main' ? `📁 Você está em: **${catName}**\n` : ''}Me conte seu problema ou pergunta e vou tentar ajudar.\n\n💡 **Dica:** Quanto mais detalhes você me der, melhor posso ajudá-lo.`;
    },
    fr: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? 'Bonjour' :
                         new Date().getHours() < 19 ? 'Bon après-midi' : 'Bonsoir';
        return `${greeting}${name ? `, ${name}` : ''} ! 👋\n\nJe suis l'assistant de support d'**AlasExpress**. 🚀\n\n${category !== 'main' ? `📁 Vous êtes dans : **${catName}**\n` : ''}Dites-moi votre problème ou question et je vais essayer de vous aider.\n\n💡 **Conseil :** Plus vous me donnez de détails, mieux je peux vous aider.`;
    },
    de: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? 'Guten Morgen' :
                         new Date().getHours() < 19 ? 'Guten Tag' : 'Guten Abend';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nIch bin der Support-Assistent von **AlasExpress**. 🚀\n\n${category !== 'main' ? `📁 Sie sind in: **${catName}**\n` : ''}Erzählen Sie mir Ihr Problem oder Ihre Frage und ich werde versuchen zu helfen.\n\n💡 **Tipp:** Je mehr Details Sie mir geben, desto besser kann ich Ihnen helfen.`;
    },
    it: (name, category, catName) => {
        const greeting = new Date().getHours() < 12 ? 'Buongiorno' :
                         new Date().getHours() < 19 ? 'Buon pomeriggio' : 'Buonasera';
        return `${greeting}${name ? `, ${name}` : ''}! 👋\n\nSono l'assistente di supporto di **AlasExpress**. 🚀\n\n${category !== 'main' ? `📁 Sei in: **${catName}**\n` : ''}Dimmi il tuo problema o domanda e cercherò di aiutarti.\n\n💡 **Suggerimento:** Più dettagli mi dai, meglio posso assisterti.`;
    }
};

// Mensajes de no encontrado por idioma
const notFoundMessages: Record<SupportedLanguage, (name: string | null, email: string) => string> = {
    es: (name, email) => `${name ? `${name}, ` : ''}no encontré una respuesta específica para tu consulta. 🤔\n\nTe sugiero:\n1. Revisar la sección de preguntas frecuentes\n2. Intentar describir tu problema de otra manera\n3. Contactar a nuestro equipo: ${email}\n\n¿Hay algo más en lo que pueda ayudarte?`,
    en: (name, email) => `${name ? `${name}, ` : ''}I couldn't find a specific answer for your question. 🤔\n\nI suggest:\n1. Check the FAQ section\n2. Try describing your problem differently\n3. Contact our team: ${email}\n\nIs there anything else I can help you with?`,
    pt: (name, email) => `${name ? `${name}, ` : ''}não encontrei uma resposta específica para sua consulta. 🤔\n\nSugiro:\n1. Verificar a seção de perguntas frequentes\n2. Tentar descrever seu problema de outra forma\n3. Contatar nossa equipe: ${email}\n\nPosso ajudar em mais alguma coisa?`,
    fr: (name, email) => `${name ? `${name}, ` : ''}je n'ai pas trouvé de réponse spécifique à votre question. 🤔\n\nJe suggère:\n1. Consulter la section FAQ\n2. Essayer de décrire votre problème différemment\n3. Contacter notre équipe: ${email}\n\nY a-t-il autre chose que je puisse faire pour vous?`,
    de: (name, email) => `${name ? `${name}, ` : ''}ich konnte keine spezifische Antwort auf Ihre Frage finden. 🤔\n\nIch schlage vor:\n1. Den FAQ-Bereich zu überprüfen\n2. Ihr Problem anders zu beschreiben\n3. Unser Team zu kontaktieren: ${email}\n\nKann ich Ihnen noch bei etwas anderem helfen?`,
    it: (name, email) => `${name ? `${name}, ` : ''}non ho trovato una risposta specifica per la tua domanda. 🤔\n\nSuggerisco:\n1. Controllare la sezione FAQ\n2. Provare a descrivere il problema in modo diverso\n3. Contattare il nostro team: ${email}\n\nC'è qualcos'altro in cui posso aiutarti?`
};

/**
 * Detecta el idioma del mensaje del usuario
 * Prioriza coincidencias exactas (saludos cortos como "oi", "hi", "hola")
 */
function detectLanguage(text: string): SupportedLanguage {
    const normalizedText = text.trim().toLowerCase();
    let maxScore = 0;
    let detectedLang: SupportedLanguage = 'es'; // Default español

    for (const { lang, patterns } of languagePatterns) {
        let score = 0;
        for (const pattern of patterns) {
            // Si es un patrón de coincidencia exacta (^...$), darle más peso
            const isExactMatch = pattern.source.startsWith('^') && pattern.source.endsWith('$');

            if (pattern.test(normalizedText)) {
                score += isExactMatch ? 10 : 1; // Coincidencia exacta vale 10 puntos
            }

            // También contar matches normales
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

    console.log(`🌍 Texto: "${normalizedText}" -> Idioma: ${detectedLang} (score: ${maxScore})`);
    return detectedLang;
}

// Estructura para documentos con categorías
interface HelpDocument {
    title: string;
    content: string;
    keywords: string[];
    category: string;
    filename: string;
}

// Cache de documentos de ayuda organizados por categoría
let helpDocuments: Map<string, HelpDocument> = new Map();
let categories: Map<string, { name: string; description: string; docCount: number }> = new Map();

export function initializeAI(): void {
    if (!process.env.GROQ_API_KEY) {
        console.warn('⚠️ GROQ_API_KEY no configurada. IA deshabilitada.');
    } else {
        groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        console.log(`✅ IA inicializada (${MODEL_NAME})`);
    }

    // Cargar documentos de ayuda
    loadHelpDocuments();
}

/**
 * Carga los documentos de ayuda desde la estructura de carpetas
 * docs/main/    - Web principal
 * docs/apps/    - Apps
 * docs/         - General (retrocompatibilidad)
 */
function loadHelpDocuments(): void {
    const docsPath = path.join(__dirname, '..', '..', 'docs');

    if (!fs.existsSync(docsPath)) {
        console.log('📁 Creando estructura de carpetas docs/...');
        fs.mkdirSync(path.join(docsPath, 'main'), { recursive: true });
        fs.mkdirSync(path.join(docsPath, 'apps'), { recursive: true });
        createDefaultDocs(docsPath);
        return;
    }

    helpDocuments.clear();
    categories.clear();

    // Definir categorías predefinidas
    const categoryDefs: { folder: string; name: string; description: string }[] = [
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

            // Extraer título (primera línea con #)
            const titleMatch = content.match(/^#\s+(.+)$/m);
            const title = titleMatch ? titleMatch[1] : file.replace('.md', '');

            // Extraer palabras clave del contenido
            const keywords = extractKeywords(content.toLowerCase());

            const docKey = `${catDef.folder === '.' ? 'general' : catDef.folder}/${file}`;
            helpDocuments.set(docKey, {
                title,
                content,
                keywords,
                category: catDef.folder === '.' ? 'general' : catDef.folder,
                filename: file
            });
        }
    }

    console.log(`📚 ${helpDocuments.size} documentos cargados en ${categories.size} categorías`);
    for (const [cat, info] of categories) {
        console.log(`   📁 ${cat}: ${info.docCount} documentos`);
    }
}

/**
 * Crea documentos de ejemplo si no existen
 */
function createDefaultDocs(docsPath: string): void {
    // Documento de ejemplo para main
    const mainDoc = `# Bienvenido a AlasExpress

## ¿Qué es AlasExpress?
AlasExpress es una plataforma de servicios que te permite...

## Preguntas Frecuentes

### ¿Cómo me registro?
Para registrarte, hacé clic en el botón "Registrarse" y completá tus datos.

### ¿Cómo contacto a soporte?
Podés escribirnos por este chat o enviar un email a soporte@alasexpress.com
`;

    // Documento de ejemplo para apps
    const appsDoc = `# Apps de AlasExpress

## Service Pro
Service Pro es nuestra app para gestionar negocios de servicios.

### Características principales:
- Gestión de turnos
- Control de clientes
- Reportes y estadísticas

### Problemas comunes

#### La app no carga
1. Verificá tu conexión a internet
2. Cerrá y volvé a abrir la app
3. Si el problema persiste, reinstalá la app

#### No puedo iniciar sesión
1. Verificá que tu email sea correcto
2. Usá la opción "Olvidé mi contraseña"
3. Contactá a soporte si el problema continúa
`;

    fs.mkdirSync(path.join(docsPath, 'main'), { recursive: true });
    fs.mkdirSync(path.join(docsPath, 'apps'), { recursive: true });
    fs.writeFileSync(path.join(docsPath, 'main', 'bienvenida.md'), mainDoc);
    fs.writeFileSync(path.join(docsPath, 'apps', 'service-pro.md'), appsDoc);

    console.log('📝 Documentos de ejemplo creados');
    loadHelpDocuments();
}

/**
 * Extrae palabras clave de un texto
 */
function extractKeywords(text: string): string[] {
    const stopWords = new Set([
        'el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'en', 'con', 'por', 'para',
        'que', 'es', 'se', 'no', 'si', 'su', 'al', 'lo', 'como', 'más', 'pero', 'sus',
        'le', 'ya', 'o', 'este', 'ha', 'me', 'sin', 'sobre', 'ser', 'tiene', 'también',
        'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have',
        'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may',
        'might', 'must', 'shall', 'can', 'need', 'to', 'of', 'in', 'for', 'on', 'with'
    ]);

    const words = text
        .replace(/[^\w\sáéíóúñ]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 3 && !stopWords.has(word));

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
 * Busca en los documentos de ayuda por coincidencia de palabras clave
 * Filtra por categoría si se especifica
 */
function searchInDocuments(query: string, category?: string): { document: HelpDocument; score: number } | null {
    const queryKeywords = extractKeywords(query.toLowerCase());

    let bestMatch: { document: HelpDocument; score: number } | null = null;
    let bestScore = 0;

    for (const [key, doc] of helpDocuments) {
        // Filtrar por categoría si se especifica
        if (category && category !== 'all' && doc.category !== category) {
            continue;
        }

        let score = 0;

        // Contar coincidencias de palabras clave
        for (const keyword of queryKeywords) {
            if (doc.keywords.includes(keyword)) {
                score += 2;
            }
            // Búsqueda parcial
            if (doc.keywords.some(k => k.includes(keyword) || keyword.includes(k))) {
                score += 1;
            }
        }

        // Bonus si el título contiene alguna palabra clave
        for (const keyword of queryKeywords) {
            if (doc.title.toLowerCase().includes(keyword)) {
                score += 3;
            }
        }

        if (score > bestScore && score >= 3) {
            bestScore = score;
            bestMatch = { document: doc, score };
        }
    }

    return bestMatch;
}

/**
 * Genera una respuesta humanizada basada en el documento encontrado
 * NUEVO: Responde en el idioma detectado del usuario
 */
async function generateResponse(
    userMessage: string,
    documentContent: string,
    userName: string | null,
    language: SupportedLanguage
): Promise<string> {
    if (!groq) {
        return documentContent;
    }

    const languageInstructions: Record<SupportedLanguage, string> = {
        es: 'Respondé en español de forma amigable usando "vos" en lugar de "tú". Sé breve (máximo 3-4 oraciones).',
        en: 'Respond in English in a friendly manner. Be brief (maximum 3-4 sentences).',
        pt: 'Responda em português de forma amigável usando "você". Seja breve (máximo 3-4 frases).',
        fr: 'Répondez en français de manière amicale en utilisant "vous". Soyez bref (maximum 3-4 phrases).',
        de: 'Antworten Sie auf Deutsch freundlich mit "Sie". Seien Sie kurz (maximal 3-4 Sätze).',
        it: 'Rispondi in italiano in modo amichevole usando "tu". Sii breve (massimo 3-4 frasi).'
    };

    try {
        const completion = await groq.chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: `Sos un asistente de soporte amigable.
${languageInstructions[language]}
Usuario: ${userName || 'Cliente'}
Usá la información del documento para responder.
Si la solución tiene pasos, listalos de forma clara.
No inventes información que no esté en el documento.
IMPORTANTE: Aunque el documento esté en español, tu respuesta DEBE ser en ${language === 'es' ? 'español' : language === 'en' ? 'inglés' : language === 'pt' ? 'portugués' : language === 'fr' ? 'francés' : language === 'de' ? 'alemán' : 'italiano'}.`
                },
                {
                    role: 'user',
                    content: `Problema: "${userMessage}"\n\nDocumento:\n${documentContent.substring(0, 1500)}`
                }
            ],
            model: MODEL_NAME,
            temperature: 0.5,
            max_tokens: 300
        });

        return completion.choices[0].message.content || documentContent;
    } catch (error) {
        console.error('Error generando respuesta:', error);
        return documentContent;
    }
}

export interface SupportResponse {
    found: boolean;
    message: string;
    needsHumanSupport: boolean;
    category?: string;
}

/**
 * Procesa un mensaje de soporte y devuelve la respuesta
 * NUEVO: Usa el idioma de la sesión si se proporciona, sino detecta automáticamente
 */
export async function handleSupportMessage(
    userMessage: string,
    userName: string | null,
    category: string,
    supportEmail: string,
    sessionLanguage?: string // Idioma de la sesión (opcional)
): Promise<SupportResponse> {
    // Usar idioma de la sesión si está definido, sino detectar del mensaje
    const language = (sessionLanguage && ['es', 'en', 'pt', 'fr', 'de', 'it'].includes(sessionLanguage))
        ? sessionLanguage as SupportedLanguage
        : detectLanguage(userMessage);
    console.log(`🌍 Idioma: ${language} (sesión: ${sessionLanguage || 'no definido'})`);

    // Paso 1: Buscar en documentos (GRATIS - sin IA)
    const docMatch = searchInDocuments(userMessage, category === 'main' ? category : undefined);

    if (docMatch && docMatch.score >= 5) {
        console.log(`📄 Documento encontrado: ${docMatch.document.filename} (score: ${docMatch.score})`);

        // Generar respuesta humanizada en el idioma del usuario
        const response = await generateResponse(userMessage, docMatch.document.content, userName, language);

        return {
            found: true,
            message: response,
            needsHumanSupport: false,
            category: docMatch.document.category
        };
    }

    // Paso 2: Si hay coincidencia parcial, usarla
    if (docMatch) {
        const response = await generateResponse(userMessage, docMatch.document.content, userName, language);

        // Mensaje de seguimiento en el idioma detectado
        const followUp: Record<SupportedLanguage, string> = {
            es: `\n\n¿Esto resolvió tu problema? Si no, podés escribir a: ${supportEmail}`,
            en: `\n\nDid this solve your problem? If not, you can write to: ${supportEmail}`,
            pt: `\n\nIsso resolveu seu problema? Se não, você pode escrever para: ${supportEmail}`,
            fr: `\n\nCela a-t-il résolu votre problème ? Si non, vous pouvez écrire à: ${supportEmail}`,
            de: `\n\nHat das Ihr Problem gelöst? Wenn nicht, können Sie schreiben an: ${supportEmail}`,
            it: `\n\nQuesto ha risolto il tuo problema? Se no, puoi scrivere a: ${supportEmail}`
        };

        return {
            found: true,
            message: response + followUp[language],
            needsHumanSupport: false,
            category: docMatch.document.category
        };
    }

    // Paso 3: No encontramos solución - ofrecer ayuda general en el idioma del usuario
    return {
        found: false,
        message: notFoundMessages[language](userName, supportEmail),
        needsHumanSupport: true,
        category: 'general'
    };
}

/**
 * Respuesta de bienvenida según categoría e idioma
 * Detecta el idioma del nombre o usa español por defecto
 */
export function getWelcomeMessage(userName: string | null, category: string, userLanguage?: string): string {
    const catInfo = categories.get(category);
    const catName = catInfo?.name || 'General';

    // Detectar idioma del usuario (del nombre o parámetro)
    let language: SupportedLanguage = 'es';
    if (userLanguage) {
        const validLangs: SupportedLanguage[] = ['es', 'en', 'pt', 'fr', 'de', 'it'];
        if (validLangs.includes(userLanguage as SupportedLanguage)) {
            language = userLanguage as SupportedLanguage;
        }
    }

    return welcomeMessages[language](userName, category, catName);
}

/**
 * Obtener el idioma detectado de un mensaje (exportado para uso externo)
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
    loadHelpDocuments();
}
