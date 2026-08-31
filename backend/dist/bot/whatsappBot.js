"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initBot = exports.notifyAdminNewOrder = exports.botState = void 0;
const whatsapp_web_js_1 = require("whatsapp-web.js");
const qrcode_1 = __importDefault(require("qrcode"));
const openai_1 = require("openai");
exports.botState = {
    status: 'STARTING',
    qrDataUrl: '',
    client: null,
    lastBotReplies: {},
    mutedChats: {},
    isProcessing: {}
};
const openai = new openai_1.OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const basePrompt = `
Eres el asistente virtual de Eco Tiquisia, una marca costarricense que fabrica y vende productos artesanales de madera (muebles, cajas de madera decorativas, cajones para verduras).
Tu tono debe ser cálido, natural, sostenible y auténtico, muy costarricense pero profesional.

Si el cliente pregunta por productos, invítalo a visitar nuestro sitio web para ver el catálogo completo.
Si el cliente pregunta por métodos de pago, indícale que aceptamos SINPE Móvil y Transferencia Bancaria, y que los pedidos se realizan por la página web.

UBICACIÓN: San José, Costa Rica.
ENVÍOS: Realizamos envíos a todo el país.
`;
const waclient = new whatsapp_web_js_1.Client({
    authStrategy: new whatsapp_web_js_1.LocalAuth({ clientId: process.env.WHATSAPP_SESSION_NAME || 'sesion_ecotiquisia' }),
    puppeteer: {
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--disable-gpu'
        ]
    },
    webVersionCache: {
        type: 'remote',
        remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html'
    }
});
exports.botState.client = waclient;
waclient.on('qr', async (qr) => {
    exports.botState.status = 'QR';
    exports.botState.qrDataUrl = await qrcode_1.default.toDataURL(qr);
    console.log('🤖 Bot QR Generado. Escanea desde el Dashboard.');
});
waclient.on('ready', () => {
    exports.botState.status = 'CONNECTED';
    exports.botState.qrDataUrl = '';
    console.log('✅ Bot de Eco Tiquisia conectado y listo para atender!');
});
waclient.on('disconnected', (reason) => {
    exports.botState.status = 'DISCONNECTED';
    console.log('❌ Bot desconectado. Motivo:', reason);
    setTimeout(() => {
        process.exit(1);
    }, 3000);
});
waclient.on('message', async (msg) => {
    // Ignoramos mensajes entrantes ya que el bot ahora es solo para notificaciones administrativas.
});
const notifyAdminNewOrder = async (order, adminPhone = process.env.ADMIN_PHONE || '50688888888') => {
    try {
        if (exports.botState.status !== 'CONNECTED' || !exports.botState.client) {
            console.log('Bot no conectado. No se pudo enviar notificación de orden.');
            return;
        }
        const chatId = `${adminPhone}@c.us`;
        const totalFormateado = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', minimumFractionDigits: 0 }).format(order.total);
        const mensaje = `¡NUEVA VENTA DESDE LA WEB!\n\n` +
            `Hola admin, el cliente ${order.cliente.nombre} acaba de realizar y pagar un pedido en la página.\n\n` +
            `ID de Orden: ${order.id}\n` +
            `Total pagado: ${totalFormateado}\n` +
            `Teléfono Cliente: ${order.cliente.telefono}\n\n` +
            `Por favor, revisa el Modo Administrativo (Dashboard) para validar el comprobante de pago y preparar el envío.`;
        await exports.botState.client.sendMessage(chatId, mensaje);
        console.log(`Notificación enviada al admin (${adminPhone}) sobre la orden ${order.id}`);
    }
    catch (error) {
        console.error('Error enviando notificación al admin:', error);
    }
};
exports.notifyAdminNewOrder = notifyAdminNewOrder;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const initBot = () => {
    try {
        const sessionDir = process.env.WHATSAPP_SESSION_NAME || 'sesion_ecotiquisia';
        const lockPath = path_1.default.join(process.cwd(), '.wwebjs_auth', `session-${sessionDir}`, 'SingletonLock');
        if (fs_1.default.existsSync(lockPath)) {
            console.log('Borrando SingletonLock para evitar bloqueo de Chromium...');
            fs_1.default.unlinkSync(lockPath);
        }
        waclient.initialize();
    }
    catch (e) {
        console.log("Error initializing wa client", e);
    }
};
exports.initBot = initBot;
const cleanup = async () => {
    console.log('Cerrando cliente de WhatsApp y Chromium...');
    try {
        if (exports.botState.client) {
            await exports.botState.client.destroy();
        }
    }
    catch (e) {
        console.error('Error al cerrar waclient:', e);
    }
    process.exit(0);
};
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
