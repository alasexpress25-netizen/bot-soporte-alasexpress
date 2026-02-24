/**
 * Servicio de IA para Soporte y VENTAS - Versión 5.7 "FIX NAME BUG"
 */
export declare function initializeAI(): void;
export interface SupportResponse {
    found: boolean;
    message: string;
    needsHumanSupport: boolean;
    category?: string;
    isLead?: boolean;
}
export declare function handleSupportMessage(userMessage: string, userName: any, category: string, supportEmail: string, sessionLanguage?: string, sessionId?: string): Promise<SupportResponse>;
export declare function getWelcomeMessage(userName: any, category: string, userLanguage?: string): string;
export declare function getAvailableCategories(): {
    id: string;
    name: string;
}[];
export declare function reloadDocuments(): void;
//# sourceMappingURL=supportService.d.ts.map