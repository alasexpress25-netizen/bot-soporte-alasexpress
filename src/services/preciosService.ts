/**
 * Precios y promociones de La Visual (tabla `servicios_precios` en Supabase).
 * Lee la tabla con la clave pública (RLS: solo filas activo=true) y la convierte
 * en texto para el system prompt. Caché en memoria para no consultar en cada mensaje.
 */

const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://redaqqxoeciycqgjhpbv.supabase.co').replace(/\/$/, '');
// Clave publishable (pública por diseño; la RLS limita a filas activas)
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_XYeljNeSm2awnovoTvzXiQ_va4cFyvU';
const CACHE_TTL_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 4000;

interface ServicioPrecio {
    codigo: string;
    nombre: string;
    precio: number | string | null;
    precio_max: number | string | null;
    precio_promo: number | string | null;
    promo_hasta: string | null; // YYYY-MM-DD
    moneda: string;
    desde: boolean;
    periodo: string | null;
    incluye: string | null;
    orden: number;
}

let cache: { text: string; at: number } | null = null;
let lastError: string | null = null;
let lastOkAt: string | null = null;
let inflight: Promise<string> | null = null;

function hoyBrasil(): string {
    // YYYY-MM-DD en America/Sao_Paulo
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

function fmt(n: number | string, moneda: string): string {
    const v = Number(n);
    const num = v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    return moneda === 'BRL' ? `R$ ${num}` : moneda === 'USD' ? `US$ ${num}` : `${moneda} ${num}`;
}

function formatDate(d: string): string {
    const [y, m, day] = d.split('-');
    return `${day}/${m}/${y}`;
}

function lineaServicio(s: ServicioPrecio, hoy: string): string {
    const promoVigente = s.precio_promo != null && (!s.promo_hasta || s.promo_hasta >= hoy);
    const sufijo = s.periodo ? ` / ${s.periodo}` : '';
    const prefijo = s.desde ? 'a partir de ' : '';

    let precioTxt: string;
    if (promoVigente) {
        const base = s.precio != null ? ` (preço normal: ${prefijo}${fmt(s.precio, s.moneda)}${sufijo})` : '';
        const hasta = s.promo_hasta ? ` — PROMOÇÃO válida até ${formatDate(s.promo_hasta)}` : ' — PROMOÇÃO';
        precioTxt = `${prefijo}${fmt(s.precio_promo!, s.moneda)}${sufijo}${hasta}${base}`;
    } else if (s.precio != null) {
        const rango = s.precio_max != null ? `${fmt(s.precio, s.moneda)} a ${fmt(s.precio_max, s.moneda)}` : `${prefijo}${fmt(s.precio, s.moneda)}`;
        precioTxt = `${rango}${sufijo}`;
    } else {
        precioTxt = 'sob consulta';
    }

    const incluye = s.incluye ? ` | Inclui: ${s.incluye}` : '';
    return `- ${s.nombre}: ${precioTxt}${incluye}`;
}

async function fetchPrecios(): Promise<string> {
    const url = `${SUPABASE_URL}/rest/v1/servicios_precios?select=*&activo=eq.true&order=orden.asc`;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
        // Las claves nuevas (sb_publishable_...) no son JWT: solo van en `apikey`.
        const headers: Record<string, string> = { apikey: SUPABASE_KEY };
        if (!SUPABASE_KEY.startsWith('sb_')) headers.Authorization = `Bearer ${SUPABASE_KEY}`;
        const res = await fetch(url, { headers, signal: ctrl.signal });
        if (!res.ok) {
            const body = (await res.text().catch(() => '')).slice(0, 200);
            throw new Error(`HTTP ${res.status} ${body}`);
        }
        const rows = (await res.json()) as ServicioPrecio[];
        if (!Array.isArray(rows) || rows.length === 0) return '';
        const hoy = hoyBrasil();
        return rows.map(r => lineaServicio(r, hoy)).join('\n');
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Devuelve la lista de precios vigente como texto ('' si no se pudo obtener y no hay caché).
 * Ante un error de red usa la última versión en caché, aunque esté vencida.
 */
export async function getPreciosTexto(): Promise<string> {
    const now = Date.now();
    if (cache && now - cache.at < CACHE_TTL_MS) return cache.text;
    if (!inflight) {
        inflight = fetchPrecios()
            .then(text => {
                cache = { text, at: Date.now() };
                lastError = null;
                lastOkAt = new Date().toISOString();
                return text;
            })
            .catch(err => {
                lastError = String(err?.message || err);
                console.error('[Precios] Error consultando Supabase:', lastError);
                return cache?.text || '';
            })
            .finally(() => { inflight = null; });
    }
    return inflight;
}

export function clearPreciosCache(): void { cache = null; }

/** Diagnóstico para /api/precios-status */
export async function getPreciosStatus() {
    clearPreciosCache();
    const text = await getPreciosTexto();
    return {
        ok: text.length > 0,
        servicios: text ? text.split('\n').length : 0,
        lastError,
        lastOkAt,
        supabaseUrl: SUPABASE_URL,
        preview: text.split('\n').slice(0, 3)
    };
}
