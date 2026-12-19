import { env } from './config/env';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import apiRoutes from './routes/api';
import { UPLOADS } from './config/multerConfig';
import { errorHandler } from './middlewares/errorHandler';
import { apiGlobalLimiter } from './middlewares/rateLimiters';
import { initBot } from './bot/whatsappBot';
import './config/db';

export const createApp = () => {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          mediaSrc: ["'self'", 'blob:'],
          connectSrc: ["'self'", ...env.corsOriginsList],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          upgradeInsecureRequests: null,
        },
      },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOriginsList.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origen no permitido por CORS'));
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-receipt-token'],
    })
  );

  app.use(express.json({ limit: '100kb' }));

  const DIST = path.join(__dirname, '..', '..', 'frontend', 'dist');
  app.use(express.static(DIST));

  // Bloquear acceso público a comprobantes heredados en /uploads
  app.use('/uploads', (req, res, next) => {
    const reqPath = decodeURIComponent(req.path || '');
    if (/comprobante_/i.test(reqPath) || reqPath.includes('..')) {
      return res.status(403).json({ success: false, error: 'Acceso denegado.' });
    }
    next();
  });
  app.use('/uploads', express.static(UPLOADS, { dotfiles: 'ignore', fallthrough: true }));

  app.use('/api', apiGlobalLimiter, apiRoutes);

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ success: false, error: 'Endpoint no encontrado.' });
    }
    return res.sendFile(path.join(DIST, 'index.html'), (err) => {
      if (err) next(err);
    });
  });

  app.use(errorHandler);
  return app;
};

if (require.main === module) {
  const app = createApp();
  if (env.ENABLE_BOT) {
    initBot();
  }
  app.listen(env.PORT, () => {
    console.log(`✅ Eco Tiquicia Server corriendo en http://0.0.0.0:${env.PORT}`);
  });
}
