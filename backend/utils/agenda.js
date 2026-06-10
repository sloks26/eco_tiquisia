const { readConfig } = require('../config/configManager');

const slotToMinutes = (slot) => {
  let time = slot, period = '';
  if (slot.includes(' ')) [time, period] = slot.split(' ');
  let [h, m] = time.split(':').map(Number);
  if (period === 'PM' && h !== 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return h * 60 + m;
};

const formatTime = (m) => {
  const hh = Math.floor(m / 60);
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 || 12;
  return `${h12.toString().padStart(2, '0')}:${(m % 60).toString().padStart(2, '0')} ${ampm}`;
};

const parseDuracion = (duracionStr) => {
  if (!duracionStr) return 30;
  const match = String(duracionStr).match(/(\d+)/);
  return match ? parseInt(match[1]) : 30;
};

const getDisponibilidad = (barbero, fecha, servicioNombre, cfg) => {
  if (!cfg) cfg = readConfig();
  
  const isReqSunday = fecha ? new Date(fecha + 'T00:00:00').getDay() === 0 : false;
  
  let startStr = (isReqSunday && cfg.horarios && cfg.horarios.aperturaDomingo) ? cfg.horarios.aperturaDomingo : ((cfg.horarios && cfg.horarios.apertura) || '09:00 AM');
  let endStr = (isReqSunday && cfg.horarios && cfg.horarios.cierreDomingo) ? cfg.horarios.cierreDomingo : ((cfg.horarios && cfg.horarios.cierre) || '08:00 PM');
  
  const startMin = slotToMinutes(startStr);
  const endMin = slotToMinutes(endStr);
  
  // Find duration of requested service
  let requestedDuration = 30;
  if (servicioNombre) {
    const s = (cfg.servicios || []).find(x => x.nombre.toLowerCase() === servicioNombre.toLowerCase());
    if (s && s.duracion) requestedDuration = parseDuracion(s.duracion);
  }

  // Get occupied intervals for the barber on that day
  const ocupadasCitas = (cfg.citas || []).filter(c => c.barbero.toLowerCase() === barbero.toLowerCase() && c.fecha && c.fecha.startsWith(fecha) && c.estado !== 'Cancelada');
  const occupiedIntervals = ocupadasCitas.map(c => {
    const sTime = slotToMinutes(c.fecha.split(' ')[1] + ' ' + c.fecha.split(' ')[2]); 
    const s = (cfg.servicios || []).find(x => x.nombre.toLowerCase() === c.servicio.toLowerCase());
    const dur = s ? parseDuracion(s.duracion) : 30;
    return { start: sTime, end: sTime + dur, isCita: true, original: c.fecha.split(' ')[1] + ' ' + c.fecha.split(' ')[2] };
  });

  // Include current time constraint if the date is today
  const tzOpts = { timeZone: 'America/Costa_Rica' };
  const todayFormatter = new Intl.DateTimeFormat('en-CA', { ...tzOpts, year: 'numeric', month: '2-digit', day: '2-digit' });
  const todayStr = todayFormatter.format(new Date());
  
  let currentMinConstraint = 0;
  if (fecha === todayStr) {
    const timeFormatter = new Intl.DateTimeFormat('en-GB', { ...tzOpts, hour: '2-digit', minute: '2-digit', hour12: false });
    const [hh, mm] = timeFormatter.format(new Date()).split(':').map(Number);
    currentMinConstraint = hh * 60 + mm + 30; // Must be at least 30 mins from now
  }

  // Candidate slots: strict 30 min grid + end times of existing appointments
  let candidateStarts = new Set();
  for (let m = startMin; m <= endMin - requestedDuration; m += 30) {
    candidateStarts.add(m);
  }
  occupiedIntervals.forEach(iv => {
    if (iv.end >= startMin && iv.end <= endMin - requestedDuration) {
      candidateStarts.add(iv.end);
    }
  });

  // Filter candidates
  const validSlots = Array.from(candidateStarts).sort((a,b) => a-b).filter(m => {
    if (m < currentMinConstraint) return false;
    // Check overlap with any occupied interval
    const overlap = occupiedIntervals.some(iv => {
      // Overlap condition: max(m, iv.start) < min(m + requestedDuration, iv.end)
      return Math.max(m, iv.start) < Math.min(m + requestedDuration, iv.end);
    });
    return !overlap;
  });

  return {
    slots: validSlots.map(formatTime),
    ocupadas: occupiedIntervals.map(iv => iv.original)
  };
};

module.exports = {
  getDisponibilidad,
  slotToMinutes,
  formatTime,
  parseDuracion
};
