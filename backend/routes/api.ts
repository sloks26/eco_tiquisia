import express from 'express';
import { execFile } from 'child_process';
import { botState } from '../bot/whatsappBot';
import { authMiddleware } from '../middlewares/auth';

import authRoutes from './auth.routes';
import productRoutes from './product.routes';
import orderRoutes from './order.routes';
import configRoutes from './config.routes';
import reviewRoutes from './review.routes';
import categoryRoutes from './category.routes';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/productos', productRoutes);
router.use('/ordenes', orderRoutes);
router.use('/config', configRoutes);
router.use('/reviews', reviewRoutes);
router.use('/categorias', categoryRoutes);

// Estado del Bot (protegido: expone el QR vivo de WhatsApp)
router.get('/bot/status', authMiddleware, (_req, res) => {
  res.json({ status: botState.status, qr: botState.qrDataUrl });
});

// Estado del Servidor (protegido: expone procesos PM2)
router.get('/server/status', authMiddleware, (_req, res) => {
  execFile('pm2', ['jlist'], { timeout: 5000 }, (error, stdout) => {
    if (error) return res.status(500).json({ error: 'No se pudo consultar el estado de PM2.' });
    try {
      const list = JSON.parse(stdout);
      const data = list.map(
        (p: {
          pm_id: number;
          name: string;
          pm2_env?: { status?: string; pm_uptime?: number };
          monit?: { cpu?: number; memory?: number };
        }) => ({
          id: p.pm_id,
          name: p.name,
          status: p.pm2_env?.status || 'unknown',
          cpu: p.monit ? p.monit.cpu : 0,
          mem: p.monit ? Math.round((p.monit.memory || 0) / 1024 / 1024) : 0,
          uptime: p.pm2_env?.pm_uptime ? Date.now() - p.pm2_env.pm_uptime : 0,
        })
      );
      res.json(data);
    } catch (_e) {
      res.status(500).json({ error: 'Error procesando respuesta de PM2.' });
    }
  });
});

export default router;
