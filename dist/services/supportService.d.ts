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
export declare function initializeAI(): void;
/**
 * Obtiene las categorías disponibles
 */
export declare function getAvailableCategories(): {
    id: string;
    name: string;
    description: string;
    docCount: number;
}[];
export interface SupportResponse {
    found: boolean;
    message: string;
    needsHumanSupport: boolean;
    category?: string;
}
/**
 * Procesa un mensaje de soporte y devuelve la respuesta
 */
export declare function handleSupportMessage(userMessage: string, userName: string | null, category: string, supportEmail: string): Promise<SupportResponse>;
/**
 * Respuesta de bienvenida según categoría
 */
export declare function getWelcomeMessage(userName: string | null, category: string): string;
/**
 * Recargar documentos de ayuda
 */
export declare function reloadDocuments(): void;
//# sourceMappingURL=supportService.d.ts.map