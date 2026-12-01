/**
 * Respaldo con Gemini cuando Groq falla (cuota, modelo dado de baja, caída, timeout).
 * Usa la API REST (sin dependencias nuevas). Prueba los modelos de la lista en orden:
 * si uno devuelve 404/error, pasa al siguiente.
 *
 * Configurable por entorno:
 *   GEMINI_API_KEY  (obligatoria para activar el respaldo)
 *   GEMINI_MODELS   (lista separada por comas, en orden de preferencia)
 */

export interface ChatMsg { role: 'system' | 'user' | 'assistant'; content: string }

// Verificados en la documentación de Google (dic/2026). Revisar: https://ai.google.dev/gemini-api/docs/deprecations
const DEFAULT_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
const TIMEOUT_MS = 20000;

export function isGeminiConfigured(): boolean {
    return !!process.env.GEMINI_API_KEY?.trim();
}

function getModels(): string[] {
    const fromEnv = (process.env.GEMINI_MODELS || '').split(',').map(s => s.trim()).filter(Boolean);
    return fromEnv.length > 0 ? fromEnv : DEFAULT_MODELS;
}

async function callModel(model: string, messages: ChatMsg[], maxTokens: number, temperature: number): Promise<string> {
    const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n\n');
    const contents = messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY!.trim() },
            body: JSON.stringify({
                systemInstruction: system ? { parts: [{ text: system }] } : undefined,
                contents,
                // margen extra: los modelos con "thinking" gastan parte de los tokens razonando
                generationConfig: { temperature, maxOutputTokens: Math.max(maxTokens, 1500) }
            }),
            signal: ctrl.signal
        });
        if (!res.ok) {
            const body = (await res.text()).slice(0, 200);
            throw new Error(`HTTP ${res.status} ${body}`);
        }
        const data: any = await res.json();
        const text = (data?.candidates?.[0]?.content?.parts || []).map((p: any) => p?.text || '').join('').trim();
        if (!text) throw new Error('respuesta vacía');
        return text;
    } finally {
        clearTimeout(timer);
    }
}

export async function generateWithGemini(messages: ChatMsg[], maxTokens = 800, temperature = 0.5): Promise<string> {
    let lastErr: any;
    for (const model of getModels()) {
        try {
            const text = await callModel(model, messages, maxTokens, temperature);
            console.log(`[AI] Respondió Gemini (${model})`);
            return text;
        } catch (err: any) {
            lastErr = err;
            console.error(`[Gemini] ${model} falló: ${err?.message || err}`);
        }
    }
    throw lastErr || new Error('Gemini no disponible');
}
