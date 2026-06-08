require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const { OpenAI } = require('openai');
const mongoose = require('mongoose');

if (process.env.MONGO_URL) {
  mongoose.connect(process.env.MONGO_URL)
    .then(() => console.log('✅ Conectado a MongoDB para IA Bot'))
    .catch(err => console.error('❌ Error conectando a MongoDB', err));
}

const ClienteSchema = new mongoose.Schema({
  telefono: String,
  nombre: String,
  sede: String,
  fechaRegistro: { type: Date, default: Date.now }
});
const Cliente = mongoose.model('Cliente', ClienteSchema);
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const app = express();
const PORT = 8087;

// ─── MIDDLEWARE ───────────────────────────────────────────────────
app.use(cors({ origin: '*' }));
app.use(express.json());

// Servir el frontend estático
const DIST = path.join(__dirname, '../frontend/dist');
app.use(express.static(DIST));

// Servir uploads de forma segura fuera de la carpeta dist que se borra al compilar
const UPLOADS = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true });
app.use('/uploads', express.static(UPLOADS));

// ─── CONFIG FILE ──────────────────────────────────────────────────
const CONFIG_FILE = path.join(__dirname, 'config.json');

const DEFAULT_CONFIG = {
  nombre_negocio: 'Don Cornejo Atelier',
  hero_file: null,
  passwords: { admin: 'admin123', alejandro: 'barber1', carlos: 'barber2' },
  barberos: [
    { id: 1, nombre: 'Alejandro', especialidad: 'Master Barber' },
    { id: 2, nombre: 'Carlos', especialidad: 'Especialista en Fades' },
    { id: 3, nombre: 'Miguel', especialidad: 'Asesoría de Imagen' }
  ],
  servicios: [
    { id: 1, nombre: 'Corte Clásico Premium', precio: '15000', duracion: '45 min' },
    { id: 2, nombre: 'Corte + Ritual de Barba', precio: '22000', duracion: '60 min' },
    { id: 3, nombre: 'Afeitado con Navaja', precio: '12000', duracion: '30 min' }
  ],
  citas: [
    { id: 101, fecha: '05/06 - 10:00 AM', cliente: 'José Valerio', servicio: 'Corte Clásico', estado: 'Confirmada', barbero: 'Alejandro' },
    { id: 102, fecha: '05/06 - 02:00 PM', cliente: 'Carlos R.', servicio: 'Ritual Barba', estado: 'Agendada', barbero: 'Carlos' },
    { id: 103, fecha: '06/06 - 11:00 AM', cliente: 'Rodrigo M.', servicio: 'Afeitado con Navaja', estado: 'Agendada', barbero: 'Miguel' }
  ],
  metricas: {
    semanas: [
      { name: '26/05', citas: 18, ingresos: 190000 },
      { name: '27/05', citas: 12, ingresos: 125000 },
      { name: '28/05', citas: 20, ingresos: 210000 },
      { name: '29/05', citas: 9,  ingresos: 92000 },
      { name: '30/05', citas: 16, ingresos: 168000 },
      { name: '31/05', citas: 11, ingresos: 115000 },
      { name: '01/06', citas: 14, ingresos: 148000 },
      { name: '04/06', citas: 3,  ingresos: 31500 }
    ]
  }
};

const readConfig = () => {
  try {
    if (!fs.existsSync(CONFIG_FILE)) {
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2));
      return DEFAULT_CONFIG;
    }
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch { return DEFAULT_CONFIG; }
};

const saveConfig = (data) => {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(data, null, 2));
};

// ─── MULTER (subida de archivos) ──────────────────────────────────
const heroStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `hero${ext}`);
  }
});
const upload = multer({ storage: heroStorage, limits: { fileSize: 100 * 1024 * 1024 } });

const adminBgStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `admin_bg${ext}`);
  }
});
const uploadAdminBg = multer({ storage: adminBgStorage, limits: { fileSize: 100 * 1024 * 1024 } });

const barberoStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `barbero_${req.params.id}_${Date.now()}${ext}`);
  }
});
const uploadBarbero = multer({ storage: barberoStorage, limits: { fileSize: 200 * 1024 * 1024 } });

const servicioStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, `servicio_${req.params.id}${path.extname(file.originalname)}`)
});
const uploadServicio = multer({ storage: servicioStorage });

const boutiqueStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, `boutique_${req.params.id}${path.extname(file.originalname)}`)
});
const uploadBoutique = multer({ storage: boutiqueStorage });

// ─── API ROUTES ───────────────────────────────────────────────────

// Config general
app.get('/api/config', (_, res) => res.json(readConfig()));

app.post('/api/config/textos', (req, res) => {
  const cfg = readConfig();
  cfg.textos = { ...(cfg.textos || {}), ...req.body };
  saveConfig(cfg);
  res.json({ success: true, textos: cfg.textos });
});

// Subir portada hero
app.post('/api/hero', upload.single('hero'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  const cfg = readConfig();
  cfg.hero_file = `/uploads/${req.file.filename}`;
  saveConfig(cfg);
  res.json({ success: true, fileUrl: cfg.hero_file });
});

// Subir fondo del admin dashboard
app.post('/api/admin_bg', uploadAdminBg.single('admin_bg'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  const cfg = readConfig();
  cfg.admin_bg_file = `/uploads/${req.file.filename}`;
  saveConfig(cfg);
  res.json({ success: true, fileUrl: cfg.admin_bg_file });
});

// Settings generales (Nombre, Horarios)
app.put('/api/config/settings', (req, res) => {
  const cfg = readConfig();
  if (req.body.nombre) cfg.nombre_negocio = req.body.nombre;
  if (req.body.horarios) cfg.horarios = req.body.horarios;
  saveConfig(cfg);
  res.json({ success: true });
});

// Contraseñas
app.put('/api/config/password', (req, res) => {
  const { usuario, nueva } = req.body;
  const cfg = readConfig();
  if (!cfg.passwords) cfg.passwords = {};
  cfg.passwords[usuario.toLowerCase()] = nueva;
  saveConfig(cfg);
  res.json({ success: true });
});

// Login
app.post('/api/login', (req, res) => {
  let { usuario, password } = req.body;
  const cfg = readConfig();
  if (!cfg.passwords) cfg.passwords = { admin: 'admin123' };
  
  usuario = (usuario || '').trim();
  if (usuario.toLowerCase() === 'admin@doncornejo.com') {
    usuario = 'admin';
  }
  
  const userKey = Object.keys(cfg.passwords).find(k => k.toLowerCase() === usuario.toLowerCase());
  if (userKey && cfg.passwords[userKey] === password) {
    const role = userKey === 'admin' ? 'admin' : 'barbero';
    res.json({ success: true, role, usuario: userKey });
  } else {
    res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos' });
  }
});

app.get('/api/bot/status', (_, res) => {
  res.json({ status: botStatus, qr: botQrDataUrl });
});

// ─── CITAS ───────────────────────────────────────────────────────
app.get('/api/citas', (_, res) => res.json(readConfig().citas));

const webRateLimits = {};

app.post('/api/citas', (req, res) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  if (!webRateLimits[ip]) webRateLimits[ip] = [];
  webRateLimits[ip] = webRateLimits[ip].filter(t => now - t < 3600000); // 1 hora
  
  if (webRateLimits[ip].length >= 5) {
    return res.status(429).json({ error: 'Has alcanzado el límite de peticiones (máx 5 por hora). Intenta más tarde.' });
  }
  
  const cfg = readConfig();
  
  // Limitar por número de teléfono
  const pendingByPhone = (cfg.citas || []).filter(c => c.telefono === req.body.telefono && (c.estado === 'Agendada' || c.estado === 'Pendiente'));
  if (pendingByPhone.length >= 2) {
    return res.status(403).json({ error: 'Este número ya tiene el máximo de citas pendientes (2). Comuníquese al WhatsApp.' });
  }

  webRateLimits[ip].push(now);

  const nueva = { id: Date.now(), ...req.body };
  cfg.citas.push(nueva);
  saveConfig(cfg);
  res.json(nueva);
  // Notificar al barbero por WhatsApp si tiene número registrado
  try {
    const barbero = (cfg.barberos || []).find(b => b.nombre === nueva.barbero);
    if (barbero && barbero.telefono && waclient && botStatus === 'CONNECTED') {
      const telBarbero = barbero.telefono.replace(/\D/g, '') + '@c.us';
      const msgBarbero = `✂️ *Nueva Cita Agendada*\n\n` +
        `👤 Cliente: *${nueva.cliente}*\n` +
        `📞 Teléfono: *${nueva.telefono}*\n` +
        `🗓️ Fecha: *${nueva.fecha}*\n` +
        `✨ Servicio: *${nueva.servicio}*\n\n` +
        `📌 Recuerda confirmar la cita en el dashboard.`;
      lastBotReply[telBarbero] = msgBarbero;
      waclient.sendMessage(telBarbero, msgBarbero).catch(e => console.error('Error notif barbero:', e));
    }
  } catch(e) { console.error('Error en notificación barbero:', e); }
});

// Función auxiliar para generar slots dinámicos
const generateSlots = (horarios, isSunday = false) => {
  const startStr = (isSunday && horarios && horarios.aperturaDomingo) ? horarios.aperturaDomingo : ((horarios && horarios.apertura) || '09:00 AM');
  const endStr = (isSunday && horarios && horarios.cierreDomingo) ? horarios.cierreDomingo : ((horarios && horarios.cierre) || '08:00 PM');
  const parseHour = (str) => {
    let [time, period] = str.split(' ');
    let [h, m] = time.split(':').map(Number);
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  };
  const startMin = parseHour(startStr);
  const endMin = parseHour(endStr);
  const slots = [];
  for (let m = startMin; m <= endMin; m += 30) {
    let hh = Math.floor(m / 60);
    let mm = m % 60;
    let period = hh >= 12 ? 'PM' : 'AM';
    let dHH = hh > 12 ? hh - 12 : hh === 0 ? 12 : hh;
    slots.push(`${String(dHH).padStart(2,'0')}:${String(mm).padStart(2,'0')} ${period}`);
  }
  return slots;
};

// Endpoint de disponibilidad para el frontend de reservas
app.get('/api/disponibilidad', (req, res) => {
  const cfg = readConfig();
  const { barbero, fecha } = req.query;
  const isReqSunday = fecha ? new Date(fecha + 'T00:00:00').getDay() === 0 : false;
  const ALL_SLOTS = generateSlots(cfg.horarios, isReqSunday);
  
  if (!barbero || !fecha) return res.json({ slots: ALL_SLOTS });

  const slotToMinutes = (slot) => {
    const [time, period] = slot.split(' ');
    let [h, m] = time.split(':').map(Number);
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  };

  const nowCR = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Costa_Rica' }));
  const todayStr = nowCR.toISOString().split('T')[0];
  const nowMinutes = nowCR.getHours() * 60 + nowCR.getMinutes();
  const isToday = fecha === todayStr;

  const ocupadas = (cfg.citas || [])
    .filter(c => c.barbero === barbero && c.fecha && c.fecha.startsWith(fecha))
    .map(c => c.fecha.split(' ')[1]);

  const disponibles = ALL_SLOTS.filter(s => {
    if (ocupadas.includes(s)) return false;
    if (isToday && slotToMinutes(s) <= nowMinutes + 30) return false;
    return true;
  });

  res.json({ slots: disponibles, ocupadas });
});


app.delete('/api/citas/:id', (req, res) => {
  const cfg = readConfig();
  const before = cfg.citas.length;
  cfg.citas = cfg.citas.filter(c => String(c.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true, deleted: before - cfg.citas.length });
});

// ─── SERVICIOS ───────────────────────────────────────────────────
app.get('/api/servicios', (_, res) => res.json(readConfig().servicios));

app.post('/api/servicios', (req, res) => {
  const cfg = readConfig();
  const nuevo = { id: Date.now(), ...req.body };
  cfg.servicios.push(nuevo);
  saveConfig(cfg);
  res.json(nuevo);
});

app.put('/api/servicios/:id', (req, res) => {
  const cfg = readConfig();
  cfg.servicios = cfg.servicios.map(s => String(s.id) === req.params.id ? { ...s, ...req.body } : s);
  saveConfig(cfg);
  res.json({ success: true });
});

app.delete('/api/servicios/:id', (req, res) => {
  const cfg = readConfig();
  cfg.servicios = cfg.servicios.filter(s => String(s.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});

app.post('/api/servicios/:id/media', uploadServicio.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  const cfg = readConfig();
  const fileUrl = `/uploads/${req.file.filename}`;
  cfg.servicios = cfg.servicios.map(s => String(s.id) === req.params.id ? { ...s, imagen: fileUrl } : s);
  saveConfig(cfg);
  res.json({ success: true, url: fileUrl });
});

// ─── BARBEROS ────────────────────────────────────────────────────
app.get('/api/barberos', (_, res) => res.json(readConfig().barberos));

app.post('/api/barberos', (req, res) => {
  const cfg = readConfig();
  const nuevo = { id: Date.now(), ...req.body };
  cfg.barberos.push(nuevo);
  saveConfig(cfg);
  res.json(nuevo);
});

app.put('/api/barberos/:id', (req, res) => {
  const cfg = readConfig();
  cfg.barberos = cfg.barberos.map(b => String(b.id) === req.params.id ? { ...b, ...req.body } : b);
  saveConfig(cfg);
  res.json({ success: true });
});

app.delete('/api/barberos/:id', (req, res) => {
  const cfg = readConfig();
  cfg.barberos = cfg.barberos.filter(b => String(b.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});

// Subir video/foto de barbero
app.post('/api/barberos/:id/media', uploadBarbero.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  const cfg = readConfig();
  const ext = path.extname(req.file.originalname).toLowerCase();
  const isVideo = ['.mp4', '.webm', '.mov'].includes(ext);
  const fileUrl = `/uploads/${req.file.filename}`;
  cfg.barberos = cfg.barberos.map(b =>
    String(b.id) === req.params.id
      ? { ...b, [isVideo ? 'video' : 'imagen']: fileUrl }
      : b
  );
  saveConfig(cfg);
  res.json({ success: true, url: fileUrl, type: isVideo ? 'video' : 'imagen' });
});

// ─── RESEÑAS ──────────────────────────────────────────────────────
app.get('/api/resenas', (_, res) => res.json(readConfig().resenas || []));

app.post('/api/resenas', (req, res) => {
  const cfg = readConfig();
  if (!cfg.resenas) cfg.resenas = [];
  const nueva = { id: Date.now(), fecha: new Date().toISOString(), estado: 'Pendiente', ...req.body };
  cfg.resenas.push(nueva);
  saveConfig(cfg);
  res.json(nueva);
});

app.put('/api/resenas/:id', (req, res) => {
  const cfg = readConfig();
  cfg.resenas = (cfg.resenas || []).map(r => String(r.id) === req.params.id ? { ...r, ...req.body } : r);
  saveConfig(cfg);
  res.json({ success: true });
});

app.delete('/api/resenas/:id', (req, res) => {
  const cfg = readConfig();
  cfg.resenas = (cfg.resenas || []).filter(r => String(r.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});

// ─── BOUTIQUE ────────────────────────────────────────────────────
app.get('/api/boutique', (_, res) => res.json(readConfig().boutique || []));
app.post('/api/boutique', (req, res) => {
  const cfg = readConfig();
  if (!cfg.boutique) cfg.boutique = [];
  const nuevo = { id: Date.now(), ...req.body };
  cfg.boutique.push(nuevo);
  saveConfig(cfg);
  res.json(nuevo);
});
app.put('/api/boutique/:id', (req, res) => {
  const cfg = readConfig();
  cfg.boutique = (cfg.boutique || []).map(b => String(b.id) === req.params.id ? { ...b, ...req.body } : b);
  saveConfig(cfg);
  res.json({ success: true });
});
app.delete('/api/boutique/:id', (req, res) => {
  const cfg = readConfig();
  cfg.boutique = (cfg.boutique || []).filter(b => String(b.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});
app.post('/api/boutique/:id/media', uploadBoutique.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const cfg = readConfig();
  const fileUrl = `/uploads/${req.file.filename}`;
  cfg.boutique = (cfg.boutique || []).map(b => String(b.id) === req.params.id ? { ...b, imagen: fileUrl } : b);
  saveConfig(cfg);
  res.json({ success: true, url: fileUrl });
});

// ─── MÉTRICAS ────────────────────────────────────────────────────
app.get('/api/metricas', (_, res) => {
  const cfg = readConfig();
  const citas = cfg.citas || [];
  const servicios = cfg.servicios || [];
  const barberos = cfg.barberos || [];

  // Conteo por barbero
  const porBarbero = barberos.map(b => ({
    nombre: b.nombre,
    citas: citas.filter(c => c.barbero === b.nombre).length
  })).sort((a, b) => b.citas - a.citas);

  // Conteo por servicio
  const porServicio = servicios.map(s => ({
    nombre: s.nombre,
    count: citas.filter(c => c.servicio === s.nombre).length
  })).sort((a, b) => b.count - a.count);

  let ingresosTotales = 0;
  citas.forEach(c => {
    const serv = servicios.find(s => s.nombre === c.servicio);
    ingresosTotales += serv ? parseInt(serv.precio) || 15000 : 15000;
  });

  const grafica = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    
    // Create YYYY-MM-DD using local timezone to avoid UTC shifts
    const yy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateStr = `${yy}-${mm}-${dd}`;
    
    const label = `${d.getDate()}/${d.getMonth()+1}`;

    const citasDelDia = citas.filter(c => c.fecha && c.fecha.startsWith(dateStr));
    let ingresosDelDia = 0;
    citasDelDia.forEach(c => {
      const serv = servicios.find(s => s.nombre === c.servicio);
      ingresosDelDia += serv ? parseInt(serv.precio) || 15000 : 15000;
    });

    grafica.push({
      name: label,
      citas: citasDelDia.length,
      ingresos: ingresosDelDia
    });
  }

  res.json({
    totalCitas: citas.length,
    ingresosMes: ingresosTotales,
    barberoPop: porBarbero[0] || null,
    barberoMenos: porBarbero[porBarbero.length - 1] || null,
    servicioPop: porServicio[0] || null,
    grafica: grafica
  });
});

// ─── SPA FALLBACK ─────────────────────────────────────────────────
app.get('*', (_, res) => res.sendFile(path.join(DIST, 'index.html')));

// ─── WA BOT INITIALIZATION ────────────────────────────────────────
let botStatus = 'STARTING';
let botQrDataUrl = '';
let userConversations = {};

const basePrompt = `
Eres el asistente virtual de la barbería "Don Cornejo".
Respondes de manera natural, humana, amable y MUY corta (máximo 2 o 3 oraciones por mensaje). No suenes como un robot.
Sedes disponibles: Vargas Araya, Lourdes y Sabanilla.
Tu objetivo es ayudar a los clientes a agendar citas.

Reglas importantes:
1. SIEMPRE revisa las citas disponibles antes de confirmar.
2. Cuando le ofrezcas los horarios al cliente, SIEMPRE ponlos en una línea nueva debajo de tu pregunta, separados por comas. (Ejemplo:\n¿Qué hora prefieres? Los horarios son:\n09:00 AM, 09:30 AM...)
   PERO OJO: Si el cliente busca cita para HOY, SOLO ofrécele las horas que aún no han pasado según la "Fecha y hora actual del sistema" que se te dará más abajo.
3. Si un cliente pide un barbero a una hora que ya está reservada, dile amablemente que ese espacio ya está ocupado y ofrécele las otras horas disponibles para ese barbero.
4. Si un cliente ya eligió una hora específica (ej. 10:00 AM) y luego escoge un barbero que SÍ tiene campos pero NO a esa hora exacta, NO le digas que "no tiene disponibilidad para todo el día". Explícale que a esa hora exacta está ocupado y OFRÉCELE los horarios más cercanos que ese barbero SÍ tenga, o pregúntale si prefiere mantener la hora pero con otro barbero.
5. Si no sabes el nombre completo del cliente, pregúntaselo de manera conversacional ANTES de agendar. Para agendar necesitas saber exactamente: Nombre Completo, Barbero, Servicio, Fecha y Hora.
6. MUY IMPORTANTE: Si el cliente elige, menciona o pregunta por la sede de "Sabanilla", NO le agendes la cita tú. Dile amablemente que para agendar en Sabanilla debe comunicarse directamente a este número: https://wa.me/50660710902 y no ofrezcas más horarios para esa sede.
7. Cuando el cliente confirme la cita y tengas TODOS los datos, debes generar un JSON al final de tu mensaje con el formato:
{"accion": "agendar", "barbero": "NombreBarbero", "servicio": "NombreServicio", "fecha": "YYYY-MM-DD", "hora": "HH:MM AM/PM"}
8. REGLA DE DESPEDIDA: Si el cliente simplemente agradece o se despide (por ejemplo dice "listo, muy amables", "gracias", "ok"), no intentes sacarle más plática. Solo respóndele: "Con mucho gusto, lo que necesites estamos para servirles."
(Solo pon el JSON cuando el cliente ya haya decidido todo y confirmado).
`;

const waclient = new Client({
  authStrategy: new LocalAuth({ clientId: process.env.WHATSAPP_SESSION_NAME || 'sesion_cornejo' }),
  puppeteer: { 
    args: [
      '--no-sandbox', 
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--single-process', // <- this one doesn't works in Windows
      '--disable-gpu'
    ] 
  }
});

waclient.on('qr', async qr => {
  botStatus = 'QR';
  botQrDataUrl = await qrcode.toDataURL(qr);
  console.log('🤖 Bot QR Generado. Escanea desde el Dashboard.');
});

waclient.on('ready', () => {
  botStatus = 'CONNECTED';
  botQrDataUrl = '';
  console.log('✅ Bot de Don Cornejo conectado y listo para atender!');
});

waclient.on('disconnected', (reason) => {
  botStatus = 'DISCONNECTED';
  console.log('❌ Bot desconectado. Motivo:', reason);
  setTimeout(() => {
    process.exit(1);
  }, 3000);
});

// Human handoff: Silenciar al bot si el admin responde manualmente desde su teléfono/WhatsApp Web
const mutedChats = {};
const lastBotReply = {};

waclient.on('message_create', async msg => {
  if (msg.fromMe) {
    if (lastBotReply[msg.to] && lastBotReply[msg.to].trim() === msg.body.trim()) {
      lastBotReply[msg.to] = null;
      return; // Mensaje enviado por el bot, ignorar
    }
    // El administrador respondió manualmente, silenciamos al bot para este chat por 1 hora
    mutedChats[msg.to] = Date.now();
  }
});

waclient.on('message', async msg => {
  const from = msg.from;
  const texto = msg.body;
  
  // Ignorar grupos, estados y difusiones
  if (msg.isGroupMsg || msg.isStatus || from.includes('@g.us') || from === 'status@broadcast') return;
  
  // Si el administrador intervino, ignoramos al cliente por 1 hora (3600000 ms)
  if (mutedChats[from] && (Date.now() - mutedChats[from] < 3600000)) {
     return;
  }
  
  // Extraer número real (para @lid devices, usamos contact.number)
  let phoneNumber = from.replace('@c.us', '').replace('@lid', '');
  try {
    const contact = await msg.getContact();
    if (contact.isEnterprise || contact.isBusiness) return;
    if (contact.number) phoneNumber = contact.number;
  } catch(e) {}
  
  // Ignorar mensajes viejos (más de 60 segundos) para evitar spam cuando el bot se conecta y lee mensajes atrasados
  if (msg.timestamp < Math.floor(Date.now() / 1000) - 60) return;

  try {
    let dbClient = await Cliente.findOne({ telefono: from });
    let contextPrompt = basePrompt + `\n\nFecha y hora actual del sistema: ${new Date().toLocaleString('es-CR')} (Usa SIEMPRE el año actual ${new Date().getFullYear()} para las fechas). Si te piden cita para hoy, revisa la hora actual y NO ofrezcas horarios que ya pasaron.`;
    
    if (dbClient && dbClient.nombre) {
      contextPrompt += `\n\nEl cliente con el que hablas ya está registrado. Su nombre es ${dbClient.nombre} y prefiere la sede de ${dbClient.sede || 'Vargas Araya'}. Trátalo como cliente frecuente.`;
    } else {
      contextPrompt += `\n\nNo conoces a este cliente. Pídele su nombre y a cuál de las tres sedes le gustaría asistir (Vargas Araya, Lourdes o Sabanilla) en el transcurso de la conversación.`;
      if (!dbClient) {
         dbClient = new Cliente({ 
           telefono: from, 
           nombre: msg._data?.notifyName || msg.author || '' 
         });
         await dbClient.save();
      } else if (!dbClient.nombre && msg._data?.notifyName) {
         dbClient.nombre = msg._data.notifyName;
         await dbClient.save();
      }
    }

    const cfg = readConfig();
    const serviciosInfo = (cfg.servicios||[]).map(s => s.nombre + ' (₡' + s.precio + ')').join(', ');
    
    const nowCR = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Costa_Rica' }));
    const todayStr = nowCR.toISOString().split('T')[0];
    const isTodaySunday = nowCR.getDay() === 0;
    const ALL_SLOTS_TODAY = generateSlots(cfg.horarios, isTodaySunday);

    const tomorrowDate = new Date(nowCR); tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowStr = tomorrowDate.toISOString().split('T')[0];
    const isTomorrowSunday = tomorrowDate.getDay() === 0;
    const ALL_SLOTS_TOMORROW = generateSlots(cfg.horarios, isTomorrowSunday);
    
    const cerrarDomingos = cfg.horarios ? (cfg.horarios.cerrarDomingos !== false) : true;
    const isTodayClosed = cerrarDomingos && isTodaySunday;
    const isTomorrowClosed = cerrarDomingos && isTomorrowSunday;
    
    const slotToMinutes = (slot) => {
      let time = slot, period = '';
      if (slot.includes(' ')) [time, period] = slot.split(' ');
      let [h, m] = time.split(':').map(Number);
      if (period === 'PM' && h !== 12) h += 12;
      if (period === 'AM' && h === 12) h = 0;
      return h * 60 + m;
    };
    const nowMinutes = nowCR.getHours() * 60 + nowCR.getMinutes();
    
    const getDuration = (servicioNombre) => {
      const serv = (cfg.servicios||[]).find(s => s.nombre === servicioNombre);
      if (!serv || !serv.duracion) return 30;
      const mins = parseInt(serv.duracion.replace(/\D/g, ''));
      return isNaN(mins) ? 30 : mins;
    };

    let disponibilidadPorBarbero = '';
    for (const b of (cfg.barberos || [])) {
      const mapOcupadas = (dateStr) => {
        return (cfg.citas||[])
          .filter(c => c.barbero === b.nombre && c.fecha && c.fecha.startsWith(dateStr) && c.estado !== 'Cancelada')
          .map(c => {
             const timeStr = c.fecha.substring(11).trim();
             const startM = slotToMinutes(timeStr);
             const dur = getDuration(c.servicio);
             return { start: startM, end: startM + dur };
          });
      };
      
      const ocupadasHoy = mapOcupadas(todayStr);
      const ocupadasManana = mapOcupadas(tomorrowStr);
      
      const isSlotFree = (s, ocupadas) => {
         const sMin = slotToMinutes(s);
         return !ocupadas.some(o => sMin >= o.start && sMin < o.end);
      };
      
      const ocupadasHoyText = ocupadasHoy.length > 0 
        ? ocupadasHoy.map(o => `${Math.floor(o.start/60).toString().padStart(2,'0')}:${(o.start%60).toString().padStart(2,'0')} a ${Math.floor(o.end/60).toString().padStart(2,'0')}:${(o.end%60).toString().padStart(2,'0')}`).join(', ')
        : 'Ninguna (todo libre)';
      const ocupadasMananaText = ocupadasManana.length > 0 
        ? ocupadasManana.map(o => `${Math.floor(o.start/60).toString().padStart(2,'0')}:${(o.start%60).toString().padStart(2,'0')} a ${Math.floor(o.end/60).toString().padStart(2,'0')}:${(o.end%60).toString().padStart(2,'0')}`).join(', ')
        : 'Ninguna (todo libre)';

      disponibilidadPorBarbero += `\nBarbero ${b.nombre} (${b.especialidad}) - Sede: ${b.sede || 'Sabanilla'}:`;
      disponibilidadPorBarbero += `\n  - Hoy (${todayStr}): ${isTodayClosed ? 'CERRADO (domingo)' : 'Ocupado en estos horarios: ' + ocupadasHoyText + '. (El resto del día está libre desde apertura hasta cierre). '}`;
      disponibilidadPorBarbero += `\n  - Mañana (${tomorrowStr}): ${isTomorrowClosed ? 'CERRADO (domingo)' : 'Ocupado en estos horarios: ' + ocupadasMananaText + '. (El resto del día está libre desde apertura hasta cierre). '}`;
    }
    
    const startStr = (isTodaySunday && cfg.horarios && cfg.horarios.aperturaDomingo) ? cfg.horarios.aperturaDomingo : ((cfg.horarios && cfg.horarios.apertura) || '09:00 AM');
    const endStr = (isTodaySunday && cfg.horarios && cfg.horarios.cierreDomingo) ? cfg.horarios.cierreDomingo : ((cfg.horarios && cfg.horarios.cierre) || '08:00 PM');
    const tomorrowStartStr = (isTomorrowSunday && cfg.horarios && cfg.horarios.aperturaDomingo) ? cfg.horarios.aperturaDomingo : ((cfg.horarios && cfg.horarios.apertura) || '09:00 AM');
    const tomorrowEndStr = (isTomorrowSunday && cfg.horarios && cfg.horarios.cierreDomingo) ? cfg.horarios.cierreDomingo : ((cfg.horarios && cfg.horarios.cierre) || '08:00 PM');

    contextPrompt += `\n\nHORARIO DE LA BARBERÍA:\n- Hoy: ${isTodayClosed ? 'CERRADO' : startStr + ' a ' + endStr}\n- Mañana: ${isTomorrowClosed ? 'CERRADO' : tomorrowStartStr + ' a ' + tomorrowEndStr}`;

    contextPrompt += `\n\nINFORMACION EXACTA DEL SISTEMA (usa SOLO estos datos calculados):\n- Servicios: ${serviciosInfo}\n- Disponibilidad verificada por barbero:${disponibilidadPorBarbero}\n\nPara ofrecer horarios, usa el Horario de la Barbería y RESTA los rangos de horas ocupadas. Además, considera la duración del servicio que pide el cliente (está entre paréntesis en Servicios) para ver si cabe antes del próximo espacio ocupado. Si no pide un servicio específico aún, asume 30 min.`;

    if (!userConversations[from]) userConversations[from] = [{ role: 'system', content: contextPrompt }];
    else userConversations[from][0].content = contextPrompt;
    
    userConversations[from].push({ role: 'user', content: texto });

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: userConversations[from],
      temperature: 0.5,
    });

    let botReply = response.choices[0].message.content;

    const agendarRegex = /\{"accion":\s*"agendar".*\}/i;
    const match = botReply.match(agendarRegex);
    if (match) {
      try {
        const actionData = JSON.parse(match[0]);
        botReply = botReply.replace(match[0], '').trim();
        
        const pendingForPhone = (cfg.citas || []).filter(c => c.telefono === phoneNumber && (c.estado === 'Agendada' || c.estado === 'Pendiente'));
        
        if (pendingForPhone.length >= 2) {
          botReply += '\n\n⚠️ Tienes el máximo de citas pendientes permitidas (2). Por favor, asiste o cancela tus citas actuales antes de agendar una nueva.';
        } else {
          const newCita = {
            id: Date.now(),
            barbero: actionData.barbero,
            servicio: actionData.servicio,
            fecha: actionData.fecha + ' ' + actionData.hora,
            cliente: dbClient.nombre || msg._data?.notifyName || 'Cliente WA',
            telefono: phoneNumber,
            estado: 'Agendada'
          };
          cfg.citas.push(newCita);
          saveConfig(cfg);
          botReply += '\n\n✅ ¡Tu cita ha sido agendada con éxito en nuestro sistema!';

          // Notificar al barbero
          try {
            const barberoCfg = (cfg.barberos || []).find(b => b.nombre === actionData.barbero);
            if (barberoCfg && barberoCfg.telefono && botStatus === 'CONNECTED') {
              const telBarbero = barberoCfg.telefono.replace(/\D/g, '') + '@c.us';
              const msgB = `✂️ *Nueva Cita via WhatsApp*\n\n` +
                `👤 Cliente: *${newCita.cliente}*\n` +
                `📞 Teléfono: *${phoneNumber}*\n` +
                `🗓️ Fecha: *${actionData.fecha} ${actionData.hora}*\n` +
                `✨ Servicio: *${actionData.servicio}*`;
              lastBotReply[telBarbero] = msgB;
              waclient.sendMessage(telBarbero, msgB).catch(() => {});
            }
          } catch(notifErr) { console.error('Error notif barbero:', notifErr); }
        }
      } catch (err) {
        console.error('Error procesando agenda:', err);
      }
    }

    userConversations[from].push({ role: 'assistant', content: botReply });
    lastBotReply[from] = botReply;
    await waclient.sendMessage(from, botReply);
  } catch (error) {
    console.error('Error al procesar mensaje:', error);
  }
});

// Avoid puppeteer crash if not fully installed yet in this environment
try {
  waclient.initialize();
} catch(e) {
  console.log("Error initializing wa client", e);
}

// Recordatorio automático 24 horas antes de la cita
setInterval(async () => {
  if (botStatus !== 'CONNECTED') return;
  try {
    const cfg = readConfig();
    const nowCR = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Costa_Rica' }));
    const en24h = new Date(nowCR.getTime() + 24 * 60 * 60 * 1000);
    const en24hStr = en24h.toISOString().split('T')[0];
    const en24hHH = en24h.getHours().toString().padStart(2,'0');
    const en24hMM = en24h.getMinutes().toString().padStart(2,'0');

    for (const cita of (cfg.citas || [])) {
      if (cita.recordatorioEnviado || !cita.telefono || !cita.fecha) continue;
      const [fechaParte, ...horaParts] = cita.fecha.split(' ');
      if (fechaParte !== en24hStr) continue;
      const horaStr = horaParts.join(' '); // ej: "10:30 AM"
      const slotHH = horaStr.slice(0,2);
      const slotMM = horaStr.slice(3,5);
      if (slotHH !== en24hHH || slotMM !== en24hMM) continue;
      // Enviar recordatorio
      const telefono = cita.telefono.replace(/\D/g, '') + '@c.us';
      const msgRecordatorio = `⏰ *Recordatorio de tu Cita - Don Cornejo*\n\n` +
        `Hola *${cita.cliente}*! Te recordamos que mañana tienes una cita.\n\n` +
        `✂️ Barbero: *${cita.barbero}*\n` +
        `🗓️ Fecha: *${cita.fecha}*\n` +
        `✨ Servicio: *${cita.servicio}*\n\n` +
        `📌 Si necesitas reprogramar, escríbenos.`;
      lastBotReply[telefono] = msgRecordatorio;
      await waclient.sendMessage(telefono, msgRecordatorio);
      cfg.citas = cfg.citas.map(c => String(c.id) === String(cita.id) ? { ...c, recordatorioEnviado: true } : c);
      saveConfig(cfg);
      console.log(`📅 Recordatorio enviado a ${cita.cliente} para cita del ${cita.fecha}`);
    }
  } catch(e) { console.error('Error en recordatorio:', e); }
}, 60 * 1000); // Chequea cada minuto

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Don Cornejo Server corriendo en http://0.0.0.0:${PORT}`);
});
