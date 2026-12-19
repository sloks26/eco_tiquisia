import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import apiRoutes from './routes/api';
import { UPLOADS } from './config/multerConfig';
import { initBot } from './bot/whatsappBot';
import './config/db'; // Ensure DB is connected

const app = express();
const PORT = process.env.PORT || 8088;

app.use(
  helmet({
    contentSecurityPolicy: false, // Desactivado para no bloquear assets de React en desarrollo/dist
  })
);
app.use(cors());
app.use(express.json());

// Servir archivos estáticos
const DIST = path.join(__dirname, '..', '..', 'frontend', 'dist');
app.use(express.static(DIST));
app.use('/uploads', express.static(UPLOADS));

// Rutas de API
app.use('/api', apiRoutes);

// SPA Fallback
app.get('*', (_, res) => res.sendFile(path.join(DIST, 'index.html')));

// Iniciar Bot
initBot();

app.listen(PORT, () => {
  console.log(`✅ Eco Tiquisia Server corriendo en http://0.0.0.0:${PORT}`);
});
