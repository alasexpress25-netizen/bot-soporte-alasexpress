/**
 * Servicio de IA para Soporte Web - Económico y eficiente
 * Versión 2.0 - Con soporte para múltiples carpetas de documentos
 *
 * Estructura de carpetas:
 * - docs/main/      -> Documentos de la página web principal
 * - docs/apps/      -> Documentos sobre las apps
 * - docs/servicios/ -> Otros servicios
 *
 * Usa búsqueda por palabras clave + IA solo cuando es necesario
 * para minimizar el consumo de tokens.
 */

import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';

let groq: Groq | null = null;

// Modelo pequeño y económico
const MODEL_NAME = 'llama-3.1-8b-instant';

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
 */
async function generateResponse(
    userMessage: string,
    documentContent: string,
    userName: string | null
): Promise<string> {
    if (!groq) {
        return documentContent;
    }

    try {
        const completion = await groq.chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: `Sos un asistente de soporte amigable. Respondé de forma concisa.
Usuario: ${userName || 'Cliente'}
Usá la información del documento para responder. Sé breve (máximo 3-4 oraciones).
Si la solución tiene pasos, listalos de forma clara.
No inventes información que no esté en el documento.`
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
 */
export async function handleSupportMessage(
    userMessage: string,
    userName: string | null,
    category: string,
    supportEmail: string
): Promise<SupportResponse> {
    // Paso 1: Buscar en documentos (GRATIS - sin IA)
    const docMatch = searchInDocuments(userMessage, category === 'main' ? category : undefined);

    if (docMatch && docMatch.score >= 5) {
        console.log(`📄 Documento encontrado: ${docMatch.document.filename} (score: ${docMatch.score})`);

        // Generar respuesta humanizada
        const response = await generateResponse(userMessage, docMatch.document.content, userName);

        return {
            found: true,
            message: response,
            needsHumanSupport: false,
            category: docMatch.document.category
        };
    }

    // Paso 2: Si hay coincidencia parcial, usarla
    if (docMatch) {
        const response = await generateResponse(userMessage, docMatch.document.content, userName);
        return {
            found: true,
            message: response + `\n\n¿Esto resolvió tu problema? Si no, podés escribir a: ${supportEmail}`,
            needsHumanSupport: false,
            category: docMatch.document.category
        };
    }

    // Paso 3: No encontramos solución - ofrecer ayuda general
    return {
        found: false,
        message: `${userName ? `${userName}, ` : ''}no encontré una respuesta específica para tu consulta. 🤔

Te sugiero:
1. Revisar la sección de preguntas frecuentes
2. Intentar describir tu problema de otra manera
3. Contactar a nuestro equipo: ${supportEmail}

¿Hay algo más en lo que pueda ayudarte?`,
        needsHumanSupport: true,
        category: 'general'
    };
}

/**
 * Respuesta de bienvenida según categoría
 */
export function getWelcomeMessage(userName: string | null, category: string): string {
    const greeting = new Date().getHours() < 12 ? '¡Buen día' :
                     new Date().getHours() < 19 ? '¡Buenas tardes' : '¡Buenas noches';

    const catInfo = categories.get(category);
    const catName = catInfo?.name || 'General';

    return `${greeting}${userName ? `, ${userName}` : ''}! 👋

Soy el asistente de soporte de **AlasExpress**. 🚀

${category !== 'main' ? `📁 Estás en la sección: **${catName}**\n` : ''}
Contame tu problema o pregunta y voy a intentar ayudarte.

💡 **Tip:** Mientras más detalles me des, mejor voy a poder asistirte.`;
}

/**
 * Recargar documentos de ayuda
 */
export function reloadDocuments(): void {
    helpDocuments.clear();
    categories.clear();
    loadHelpDocuments();
}
