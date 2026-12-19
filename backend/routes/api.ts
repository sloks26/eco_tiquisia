import express from 'express';
import { exec } from 'child_process';
import { botState } from '../bot/whatsappBot';

import authRoutes from './auth.routes';
import productRoutes from './product.routes';
import orderRoutes from './order.routes';
import configRoutes from './config.routes';
import reviewRoutes from './review.routes';
import categoryRoutes from './category.routes';

const router = express.Router();

// Modular Routes
router.use('/auth', authRoutes);
router.use('/productos', productRoutes);
router.use('/ordenes', orderRoutes);
router.use('/config', configRoutes);
router.use('/reviews', reviewRoutes);
router.use('/categorias', categoryRoutes);

// Mantener compatibilidad con los endpoints viejos de config si es necesario,
// pero en nuestro refactor el GET config es `/api/config/`
// Y metricas es `/api/config/metricas`
// Hero es `/api/config/hero`

// Estado del Bot
router.get('/bot/status', (_, res) => {
  res.json({ status: botState.status, qr: botState.qrDataUrl });
});

// Estado del Servidor
router.get('/server/status', (req, res) => {
  exec('pm2 jlist', (error, stdout) => {
    if (error) return res.status(500).json({ error: 'Failed to read PM2' });
    try {
      const list = JSON.parse(stdout);
      const data = list.map((p: any) => ({
        id: p.pm_id,
        name: p.name,
        status: p.pm2_env.status,
        cpu: p.monit ? p.monit.cpu : 0,
        mem: p.monit ? Math.round(p.monit.memory / 1024 / 1024) : 0,
        uptime: Date.now() - p.pm2_env.pm_uptime,
      }));
      res.json(data);
    } catch (_e) {
      res.status(500).json({ error: 'Parse error' });
    }
  });
});

export default router;
