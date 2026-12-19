import { Client, LocalAuth } from 'whatsapp-web.js';
import qrcode from 'qrcode';
import { OpenAI } from 'openai';
import { Cliente } from '../config/db';
import { readConfig, saveConfig } from '../config/configManager';

export const botState: any = {
  status: 'STARTING',
  qrDataUrl: '',
  client: null,
  lastBotReplies: {} as Record<string, string[]>,
  mutedChats: {} as Record<string, number>,
  isProcessing: {} as Record<string, boolean>,
};

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const basePrompt = `
Eres el asistente virtual de Eco Tiquisia, una marca costarricense que fabrica y vende productos artesanales de madera (muebles, cajas de madera decorativas, cajones para verduras).
Tu tono debe ser cálido, natural, sostenible y auténtico, muy costarricense pero profesional.

Si el cliente pregunta por productos, invítalo a visitar nuestro sitio web para ver el catálogo completo.
Si el cliente pregunta por métodos de pago, indícale que aceptamos SINPE Móvil y Transferencia Bancaria, y que los pedidos se realizan por la página web.

UBICACIÓN: San José, Costa Rica.
ENVÍOS: Realizamos envíos a todo el país.
`;

const waclient = new Client({
  authStrategy: new LocalAuth({
    clientId: process.env.WHATSAPP_SESSION_NAME || 'sesion_ecotiquisia',
  }),
  puppeteer: {
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--disable-gpu',
    ],
  },
  webVersionCache: {
    type: 'remote',
    remotePath:
      'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
  },
});

botState.client = waclient;

waclient.on('qr', async (qr: string) => {
  botState.status = 'QR';
  botState.qrDataUrl = await qrcode.toDataURL(qr);
  console.log('🤖 Bot QR Generado. Escanea desde el Dashboard.');
});

waclient.on('ready', () => {
  botState.status = 'CONNECTED';
  botState.qrDataUrl = '';
  console.log('✅ Bot de Eco Tiquisia conectado y listo para atender!');
});

waclient.on('disconnected', (reason: any) => {
  botState.status = 'DISCONNECTED';
  console.log('❌ Bot desconectado. Motivo:', reason);
  setTimeout(() => {
    process.exit(1);
  }, 3000);
});

waclient.on('message', async (msg: any) => {
  // Ignoramos mensajes entrantes ya que el bot ahora es solo para notificaciones administrativas.
});

export const notifyAdminNewOrder = async (
  order: any,
  adminPhone: string = process.env.ADMIN_PHONE || '50688888888'
) => {
  try {
    if (botState.status !== 'CONNECTED' || !botState.client) {
      console.log('Bot no conectado. No se pudo enviar notificación de orden.');
      return;
    }
    const chatId = `${adminPhone}@c.us`;
    const totalFormateado = new Intl.NumberFormat('es-CR', {
      style: 'currency',
      currency: 'CRC',
      minimumFractionDigits: 0,
    }).format(order.total);
    const mensaje =
      `¡NUEVA VENTA DESDE LA WEB!\n\n` +
      `Hola admin, el cliente ${order.cliente.nombre} acaba de realizar y pagar un pedido en la página.\n\n` +
      `ID de Orden: ${order.id}\n` +
      `Total pagado: ${totalFormateado}\n` +
      `Teléfono Cliente: ${order.cliente.telefono}\n\n` +
      `Por favor, revisa el Modo Administrativo (Dashboard) para validar el comprobante de pago y preparar el envío.`;

    await botState.client.sendMessage(chatId, mensaje);
    console.log(`Notificación enviada al admin (${adminPhone}) sobre la orden ${order.id}`);
  } catch (error) {
    console.error('Error enviando notificación al admin:', error);
  }
};

import fs from 'fs';
import path from 'path';

export const initBot = () => {
  try {
    const sessionDir = process.env.WHATSAPP_SESSION_NAME || 'sesion_ecotiquisia';
    const lockPath = path.join(
      process.cwd(),
      '.wwebjs_auth',
      `session-${sessionDir}`,
      'SingletonLock'
    );
    if (fs.existsSync(lockPath)) {
      console.log('Borrando SingletonLock para evitar bloqueo de Chromium...');
      fs.unlinkSync(lockPath);
    }
    waclient.initialize();
  } catch (e) {
    console.log('Error initializing wa client', e);
  }
};

const cleanup = async () => {
  console.log('Cerrando cliente de WhatsApp y Chromium...');
  try {
    if (botState.client) {
      await botState.client.destroy();
    }
  } catch (e) {
    console.error('Error al cerrar waclient:', e);
  }
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
