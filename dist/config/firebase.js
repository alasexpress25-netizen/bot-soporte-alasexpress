"use strict";
/**
 * Configuración de Firebase Admin para AlasExpress
 *
 * SEGURIDAD: Este bot SOLO funciona con el proyecto alasexpresspro
 * No se puede usar con otros proyectos de Firebase
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.admin = exports.db = void 0;
const admin = __importStar(require("firebase-admin"));
exports.admin = admin;
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
// Proyecto permitido - SOLO alasexpresspro puede usar este bot
const ALLOWED_PROJECT_ID = 'alasexpresspro';
let db;
function initializeFirebase() {
    if (admin.apps.length > 0) {
        exports.db = db = admin.firestore();
        return;
    }
    let serviceAccount;
    // Intentar cargar desde variable de entorno (para producción)
    if (process.env.FIREBASE_CREDENTIALS_JSON) {
        try {
            console.log('📦 Cargando credenciales desde variable de entorno...');
            serviceAccount = JSON.parse(process.env.FIREBASE_CREDENTIALS_JSON);
        }
        catch (e) {
            console.error('❌ Error parseando FIREBASE_CREDENTIALS_JSON');
            process.exit(1);
        }
    }
    else {
        // Intentar cargar desde archivo local (para desarrollo)
        const credentialsPath = path.join(__dirname, '..', '..', 'firebase-credentials.json');
        if (fs.existsSync(credentialsPath)) {
            console.log('📦 Cargando credenciales desde archivo local...');
            serviceAccount = require(credentialsPath);
        }
        else {
            console.error('❌ No se encontraron credenciales de Firebase');
            console.error('   Configura FIREBASE_CREDENTIALS_JSON o crea firebase-credentials.json');
            process.exit(1);
        }
    }
    // 🔒 VALIDACIÓN DE SEGURIDAD: Solo permitir proyecto alasexpresspro
    if (serviceAccount.project_id !== ALLOWED_PROJECT_ID) {
        console.error('');
        console.error('╔════════════════════════════════════════════════════════════╗');
        console.error('║  ❌ ERROR DE SEGURIDAD                                     ║');
        console.error('║                                                            ║');
        console.error('║  Este bot es exclusivo para AlasExpress.                   ║');
        console.error('║  No se puede usar con otros proyectos de Firebase.         ║');
        console.error('║                                                            ║');
        console.error(`║  Proyecto detectado: ${serviceAccount.project_id.padEnd(35)}║`);
        console.error(`║  Proyecto requerido: ${ALLOWED_PROJECT_ID.padEnd(35)}║`);
        console.error('╚════════════════════════════════════════════════════════════╝');
        console.error('');
        process.exit(1);
    }
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
    exports.db = db = admin.firestore();
    console.log('✅ Firebase Admin inicializado');
    console.log(`📁 Proyecto: ${serviceAccount.project_id}`);
    console.log('🔒 Verificación de seguridad: OK');
}
initializeFirebase();
//# sourceMappingURL=firebase.js.map