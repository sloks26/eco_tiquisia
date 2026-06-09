const express = require('express');
const path = require('path');
const { readConfig, saveConfig } = require('../config/configManager');
const { upload, uploadAdminBg, uploadBarbero, uploadServicio, uploadBoutique } = require('../config/multerConfig');
const { botState } = require('../bot/whatsappBot');

const router = express.Router();

router.get('/config', (_, res) => res.json(readConfig()));

router.post('/config/textos', (req, res) => {
  const cfg = readConfig();
  cfg.textos = { ...(cfg.textos || {}), ...req.body };
  saveConfig(cfg);
  res.json({ success: true, textos: cfg.textos });
});

router.post('/hero', upload.single('hero'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  const cfg = readConfig();
  cfg.hero_file = `/uploads/${req.file.filename}`;
  saveConfig(cfg);
  res.json({ success: true, fileUrl: cfg.hero_file });
});

router.post('/admin_bg', uploadAdminBg.single('admin_bg'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  const cfg = readConfig();
  cfg.admin_bg_file = `/uploads/${req.file.filename}`;
  saveConfig(cfg);
  res.json({ success: true, fileUrl: cfg.admin_bg_file });
});

router.put('/config/settings', (req, res) => {
  const cfg = readConfig();
  if (req.body.nombre) cfg.nombre_negocio = req.body.nombre;
  if (req.body.horarios) cfg.horarios = req.body.horarios;
  saveConfig(cfg);
  res.json({ success: true });
});

router.put('/config/password', (req, res) => {
  const { usuario, nueva } = req.body;
  const cfg = readConfig();
  if (!cfg.passwords) cfg.passwords = {};
  cfg.passwords[usuario.toLowerCase()] = nueva;
  saveConfig(cfg);
  res.json({ success: true });
});

router.post('/login', (req, res) => {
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

router.get('/bot/status', (_, res) => {
  res.json({ status: botState.status, qr: botState.qrDataUrl });
});

router.get('/citas', (_, res) => res.json(readConfig().citas));

const webRateLimits = {};

router.post('/citas', (req, res) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  if (!webRateLimits[ip]) webRateLimits[ip] = [];
  webRateLimits[ip] = webRateLimits[ip].filter(t => now - t < 3600000); 
  
  if (webRateLimits[ip].length >= 5) {
    return res.status(429).json({ error: 'Has alcanzado el límite de peticiones (máx 5 por hora). Intenta más tarde.' });
  }
  
  const cfg = readConfig();
  
  const pendingByPhone = (cfg.citas || []).filter(c => c.telefono === req.body.telefono && (c.estado === 'Agendada' || c.estado === 'Pendiente'));
  if (pendingByPhone.length >= 2) {
    return res.status(403).json({ error: 'Este número ya tiene el máximo de citas pendientes (2). Comuníquese al WhatsApp.' });
  }

  webRateLimits[ip].push(now);

  const nueva = { id: Date.now(), ...req.body };
  cfg.citas.push(nueva);
  saveConfig(cfg);
  res.json(nueva);
  
  try {
    const barbero = (cfg.barberos || []).find(b => b.nombre === nueva.barbero);
    if (barbero && barbero.telefono && botState.client && botState.status === 'CONNECTED') {
      const telBarbero = barbero.telefono.replace(/\D/g, '') + '@c.us';
      const msgBarbero = `✂️ *Nueva Cita Agendada*\n\n` +
        `👤 Cliente: *${nueva.cliente}*\n` +
        `📞 Teléfono: *${nueva.telefono}*\n` +
        `🗓️ Fecha: *${nueva.fecha}*\n` +
        `✨ Servicio: *${nueva.servicio}*\n\n` +
        `📌 Recuerda confirmar la cita en el dashboard.`;
      botState.lastBotReplies[telBarbero] = botState.lastBotReplies[telBarbero] || [];
      botState.lastBotReplies[telBarbero].push(msgBarbero.trim());
      botState.client.sendMessage(telBarbero, msgBarbero).catch(e => console.error('Error notif barbero:', e));
    }
  } catch(e) { console.error('Error en notificación barbero:', e); }
});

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

router.get('/disponibilidad', (req, res) => {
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

  const tzOpts = { timeZone: 'America/Costa_Rica' };
  const todayFormatter = new Intl.DateTimeFormat('en-CA', { ...tzOpts, year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayStr = todayFormatter.format(new Date());
  
  const timeFormatter = new Intl.DateTimeFormat('en-GB', { ...tzOpts, hour: '2-digit', minute: '2-digit', hour12: false });
  const [hh, mm] = timeFormatter.format(new Date()).split(':').map(Number);
  const nowMinutes = hh * 60 + mm;
  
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


router.delete('/citas/:id', (req, res) => {
  const cfg = readConfig();
  const before = cfg.citas.length;
  cfg.citas = cfg.citas.filter(c => String(c.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true, deleted: before - cfg.citas.length });
});

router.get('/servicios', (_, res) => res.json(readConfig().servicios));

router.post('/servicios', (req, res) => {
  const cfg = readConfig();
  const nuevo = { id: Date.now(), ...req.body };
  cfg.servicios.push(nuevo);
  saveConfig(cfg);
  res.json(nuevo);
});

router.put('/servicios/:id', (req, res) => {
  const cfg = readConfig();
  cfg.servicios = cfg.servicios.map(s => String(s.id) === req.params.id ? { ...s, ...req.body } : s);
  saveConfig(cfg);
  res.json({ success: true });
});

router.delete('/servicios/:id', (req, res) => {
  const cfg = readConfig();
  cfg.servicios = cfg.servicios.filter(s => String(s.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});

router.post('/servicios/:id/media', uploadServicio.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  const cfg = readConfig();
  const fileUrl = `/uploads/${req.file.filename}`;
  cfg.servicios = cfg.servicios.map(s => String(s.id) === req.params.id ? { ...s, imagen: fileUrl } : s);
  saveConfig(cfg);
  res.json({ success: true, url: fileUrl });
});

router.get('/barberos', (_, res) => res.json(readConfig().barberos));

router.post('/barberos', (req, res) => {
  const cfg = readConfig();
  const nuevo = { id: Date.now(), ...req.body };
  cfg.barberos.push(nuevo);
  saveConfig(cfg);
  res.json(nuevo);
});

router.put('/barberos/:id', (req, res) => {
  const cfg = readConfig();
  cfg.barberos = cfg.barberos.map(b => String(b.id) === req.params.id ? { ...b, ...req.body } : b);
  saveConfig(cfg);
  res.json({ success: true });
});

router.delete('/barberos/:id', (req, res) => {
  const cfg = readConfig();
  cfg.barberos = cfg.barberos.filter(b => String(b.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});

router.post('/barberos/:id/media', uploadBarbero.single('media'), (req, res) => {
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

router.get('/resenas', (_, res) => res.json(readConfig().resenas || []));

router.post('/resenas', (req, res) => {
  const cfg = readConfig();
  if (!cfg.resenas) cfg.resenas = [];
  const nueva = { id: Date.now(), fecha: new Date().toISOString(), estado: 'Pendiente', ...req.body };
  cfg.resenas.push(nueva);
  saveConfig(cfg);
  res.json(nueva);
});

router.put('/resenas/:id', (req, res) => {
  const cfg = readConfig();
  cfg.resenas = (cfg.resenas || []).map(r => String(r.id) === req.params.id ? { ...r, ...req.body } : r);
  saveConfig(cfg);
  res.json({ success: true });
});

router.delete('/resenas/:id', (req, res) => {
  const cfg = readConfig();
  cfg.resenas = (cfg.resenas || []).filter(r => String(r.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});

router.get('/boutique', (_, res) => res.json(readConfig().boutique || []));
router.post('/boutique', (req, res) => {
  const cfg = readConfig();
  if (!cfg.boutique) cfg.boutique = [];
  const nuevo = { id: Date.now(), ...req.body };
  cfg.boutique.push(nuevo);
  saveConfig(cfg);
  res.json(nuevo);
});
router.put('/boutique/:id', (req, res) => {
  const cfg = readConfig();
  cfg.boutique = (cfg.boutique || []).map(b => String(b.id) === req.params.id ? { ...b, ...req.body } : b);
  saveConfig(cfg);
  res.json({ success: true });
});
router.delete('/boutique/:id', (req, res) => {
  const cfg = readConfig();
  cfg.boutique = (cfg.boutique || []).filter(b => String(b.id) !== req.params.id);
  saveConfig(cfg);
  res.json({ success: true });
});
router.post('/boutique/:id/media', uploadBoutique.single('media'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const cfg = readConfig();
  const fileUrl = `/uploads/${req.file.filename}`;
  cfg.boutique = (cfg.boutique || []).map(b => String(b.id) === req.params.id ? { ...b, imagen: fileUrl } : b);
  saveConfig(cfg);
  res.json({ success: true, url: fileUrl });
});

router.get('/metricas', (_, res) => {
  const cfg = readConfig();
  const citas = cfg.citas || [];
  const servicios = cfg.servicios || [];
  const barberos = cfg.barberos || [];

  const porBarbero = barberos.map(b => ({
    nombre: b.nombre,
    citas: citas.filter(c => c.barbero === b.nombre).length
  })).sort((a, b) => b.citas - a.citas);

  const porServicio = servicios.map(s => ({
    nombre: s.nombre,
    count: citas.filter(c => c.servicio === s.nombre).length
  })).sort((a, b) => b.count - a.count);

  const tzOpts = { timeZone: 'America/Costa_Rica' };
  const todayFormatter = new Intl.DateTimeFormat('en-CA', { ...tzOpts, year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayStr = todayFormatter.format(new Date());
  const currentMonthStr = todayStr.substring(0, 7);
  
  // startOfWeek fallback logic, simplified
  const nowCR = new Date(); // Only used for day of week offsets now
  const day = nowCR.getDay() || 7;
  const startOfWeek = new Date(nowCR);
  startOfWeek.setDate(nowCR.getDate() - day + 1);
  const startOfWeekStr = startOfWeek.toISOString().split('T')[0];
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  const endOfWeekStr = endOfWeek.toISOString().split('T')[0];

  let ingresosHoy = 0, ingresosSemana = 0, ingresosMes = 0, ingresosTotales = 0;
  let citasHoy = 0, citasSemana = 0, citasMes = 0;

  citas.forEach(c => {
    const serv = servicios.find(s => s.nombre === c.servicio);
    const precio = serv ? parseInt(serv.precio) || 15000 : 15000;
    ingresosTotales += precio;

    if (!c.fecha) return;
    const citaDate = c.fecha.split(' ')[0];

    if (citaDate === todayStr) {
      ingresosHoy += precio;
      citasHoy++;
    }
    if (citaDate >= startOfWeekStr && citaDate <= endOfWeekStr) {
      ingresosSemana += precio;
      citasSemana++;
    }
    if (citaDate.startsWith(currentMonthStr)) {
      ingresosMes += precio;
      citasMes++;
    }
  });

  const grafica = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    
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
    citasHoy,
    citasSemana,
    citasMes,
    ingresosHoy,
    ingresosSemana,
    ingresosMes,
    ingresosTotales,
    barberoPop: porBarbero[0] || null,
    barberoMenos: porBarbero[porBarbero.length - 1] || null,
    servicioPop: porServicio[0] || null,
    grafica: grafica
  });
});

module.exports = router;
