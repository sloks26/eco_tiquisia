require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const apiRoutes = require('./routes/api');
const { UPLOADS } = require('./config/multerConfig');
const { initBot } = require('./bot/whatsappBot');

const app = express();
const PORT = process.env.PORT || 8087;

app.use(cors());
app.use(express.json());

// Servir archivos estáticos
const DIST = path.join(__dirname, '../frontend/dist');
app.use(express.static(DIST));
app.use('/uploads', express.static(UPLOADS));

// Rutas de API
app.use('/api', apiRoutes);

// SPA Fallback
app.get('*', (_, res) => res.sendFile(path.join(DIST, 'index.html')));

// Iniciar Bot
initBot();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Don Cornejo Server corriendo en http://0.0.0.0:${PORT}`);
});
