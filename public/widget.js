/**
 * Widget de Chat Embebible para Alas Tecno
 * Versión con posicionamiento ajustable
 */
(function() {
    'use strict';

    // Configuración
    const SCRIPT = document.currentScript;
    const BOT_URL = SCRIPT ? SCRIPT.src.replace('/widget.js', '') : '';
    const POSITION = SCRIPT?.dataset.position || 'right';
    const PRIMARY_COLOR = SCRIPT?.dataset.color || '#667eea';
    const SECONDARY_COLOR = SCRIPT?.dataset.colorSecondary || '#764ba2';

    // NUEVO: Permite ajustar la distancia desde el fondo (por defecto 90px para no tapar WhatsApp)
    const BOTTOM_SPACING = SCRIPT?.dataset.bottom || '90px';

    // NUEVO: Detección de idioma (prioridad: data-lang > html[lang] > navigator.language > 'es')
    function detectLang() {
        const supported = ['es', 'pt', 'en'];
        // 1. Atributo explícito en el script: <script src="..." data-lang="es">
        const dataLang = SCRIPT?.dataset.lang?.substring(0, 2).toLowerCase();
        if (supported.includes(dataLang)) return dataLang;
        // 2. Atributo lang del documento: <html lang="pt-BR">
        const htmlLang = document.documentElement.lang?.substring(0, 2).toLowerCase();
        if (supported.includes(htmlLang)) return htmlLang;
        // 3. Idioma del navegador
        const navLang = (navigator.language || navigator.userLanguage || '').substring(0, 2).toLowerCase();
        if (supported.includes(navLang)) return navLang;
        return 'es'; // fallback
    }
    const DEFAULT_LANG = detectLang();

    if (window.__AlasTecnoChatLoaded) return;
    window.__AlasTecnoChatLoaded = true;

    const styles = `
        #alas-chat-widget {
            position: fixed;
            bottom: ${BOTTOM_SPACING};
            ${POSITION}: 20px;
            z-index: 999999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        #alas-chat-button {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background: linear-gradient(135deg, ${PRIMARY_COLOR} 0%, ${SECONDARY_COLOR} 100%);
            border: none;
            cursor: pointer;
            box-shadow: 0 4px 20px rgba(0,0,0,0.25);
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.3s, box-shadow 0.3s;
        }
        #alas-chat-button:hover {
            transform: scale(1.1);
        }
        #alas-chat-button svg { width: 28px; height: 28px; fill: white; }
        #alas-chat-button.open svg.chat-icon { display: none; }
        #alas-chat-button.open svg.close-icon { display: block; }
        #alas-chat-button svg.close-icon { display: none; }

        #alas-chat-iframe-container {
            display: none;
            position: absolute;
            bottom: 70px;
            ${POSITION}: 0;
            width: 380px;
            height: 550px;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 10px 40px rgba(0,0,0,0.3);
            background: white;
        }
        #alas-chat-iframe-container.open {
            display: block;
            animation: slideUp 0.3s ease;
        }
        @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }
        #alas-chat-iframe { width: 100%; height: 100%; border: none; }

        @media (max-width: 480px) {
            #alas-chat-iframe-container {
                width: calc(100vw - 40px);
                height: calc(100vh - 180px);
                bottom: 80px;
                ${POSITION}: -10px;
            }
        }

        #alas-chat-badge {
            position: absolute;
            top: -5px;
            right: -5px;
            width: 20px;
            height: 20px;
            background: #ff4444;
            border-radius: 50%;
            display: none;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 12px;
            font-weight: bold;
            animation: pulse 2s infinite;
        }
        @keyframes pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.2); }
        }
    `;

    const styleSheet = document.createElement('style');
    styleSheet.textContent = styles;
    document.head.appendChild(styleSheet);




    const widget = document.createElement('div');
    widget.id = 'alas-chat-widget';
    widget.innerHTML = `
        <div id="alas-chat-iframe-container">
            <iframe id="alas-chat-iframe" src="${BOT_URL}/chat?lang=${DEFAULT_LANG}" title="Chat de Soporte"></iframe>
        </div>
        <button id="alas-chat-button">
            <svg class="chat-icon" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/><path d="M7 9h10v2H7zm0-3h10v2H7zm0 6h7v2H7z"/></svg>
            <svg class="close-icon" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            <span id="alas-chat-badge">1</span>
        </button>
    `;

    document.body.appendChild(widget);

    const button = document.getElementById('alas-chat-button');
    const container = document.getElementById('alas-chat-iframe-container');
    const badge = document.getElementById('alas-chat-badge');

    let isOpen = false;

    button.addEventListener('click', () => {
        isOpen = !isOpen;
        container.classList.toggle('open', isOpen);
        button.classList.toggle('open', isOpen);
        badge.style.display = 'none';
    });

    setTimeout(() => { if (!isOpen) badge.style.display = 'flex'; }, 5000);
})();
