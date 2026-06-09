const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const { OpenAI } = require('openai');
const { Cliente } = require('../config/db');
const { readConfig, saveConfig } = require('../config/configManager');

const botState = {
  status: 'STARTING',
  qrDataUrl: '',
  client: null,
  lastBotReplies: {},
  mutedChats: {},
  isProcessing: {}
};

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const basePrompt = `
Eres el asistente virtual de la barbería "Don Cornejo".
Respondes de manera natural, humana, amable y MUY corta (máximo 2 o 3 oraciones por mensaje). No suenes como un robot.
Sedes de la barbería: Vargas Araya, Lourdes y Sabanilla.
Tu objetivo principal es ayudar a los clientes a agendar citas.

Reglas importantes:
1. SIEMPRE revisa las citas disponibles antes de confirmar.
2. Cuando le ofrezcas los horarios al cliente, SIEMPRE ponlos en una línea nueva debajo de tu pregunta, separados por comas. (Ejemplo:
¿Qué hora prefieres? Los horarios son:
09:00 AM, 09:30 AM...)
   PERO OJO: Si el cliente busca cita para HOY, SOLO ofrécele las horas que aún no han pasado según la "Fecha y hora actual del sistema" que se te dará más abajo.
3. Si un cliente pide un barbero a una hora que ya está reservada, dile amablemente que ese espacio ya está ocupado y ofrécele las otras horas disponibles para ese barbero.
4. Si un cliente ya eligió una hora específica (ej. 10:00 AM) y luego escoge un barbero que SÍ tiene campos pero NO a esa hora exacta, NO le digas que "no tiene disponibilidad para todo el día". Explícale que a esa hora exacta está ocupado y OFRÉCELE los horarios más cercanos que ese barbero SÍ tenga, o pregúntale si prefiere mantener la hora pero con otro barbero.
5. OBLIGATORIO: NUNCA asumas el nombre ni el teléfono del cliente. Para agendar necesitas saber exactamente el NOMBRE COMPLETO REAL del cliente y su NÚMERO DE TELÉFONO REAL. Pregúntaselos explícitamente y espera a que te los dé.
6. MUY IMPORTANTE SOBRE SEDES: 
   - Puedes agendar citas NORMALMENTE para las sedes de "Vargas Araya" y "Lourdes". Si el cliente quiere agendar en Lourdes, muéstrale los barberos y citas disponibles igual que lo harías en Vargas Araya, y permítele agendar sin problemas.
   - PERO si el cliente quiere agendar en la sede de "Sabanilla", NO le agendes la cita tú. Dile amablemente que para agendar en Sabanilla debe comunicarse directamente a este enlace de WhatsApp: https://wa.me/50660710902 y NO ofrezcas más horarios para esa sede.
7. UBICACIONES DE LAS SEDES (Envía el enlace correspondiente SOLO si el cliente pregunta por la ubicación o dirección de alguna sede):
   - Sede Vargas Araya: https://maps.app.goo.gl/v1oRjsu2KKwUVUpN7
   - Sede Lourdes: https://maps.app.goo.gl/bGiESR7FHQFCDaZD8
   - Sede Sabanilla: https://maps.app.goo.gl/sn8XuSunTVrGGbPN6
8. Cuando el cliente confirme la cita y te haya dado su nombre real y número telefónico, debes generar un JSON al final de tu mensaje con el formato exacto. EL NOMBRE NO PUEDE TENER EMOJIS.
{"accion": "agendar", "cliente": "NombreCompletoReal", "barbero": "NombreBarbero", "servicio": "NombreServicio", "fecha": "YYYY-MM-DD", "hora": "HH:MM AM/PM", "telefono": "NumeroDeTelefonoReal"}
9. REGLA DE DESPEDIDA: Si el cliente simplemente agradece o se despide, solo respóndele: "Con mucho gusto, lo que necesites estamos para servirles."
(Solo pon el JSON cuando el cliente ya haya decidido todo y confirmado sus datos reales).
10. RETRASOS (MUY IMPORTANTE): Si un cliente te escribe diciendo que va a llegar tarde a su cita (ej. "voy a llegar 15 minutos tarde", "llego en 10 min"), DEBES preguntarle su nombre y teléfono (si no lo tienes) y el tiempo exacto de retraso. Una vez te lo diga, responde EXACTAMENTE: "Permítame, te comunico a un asesor para ver si puede mover tu espacio para que llegues." y NO generes ningún JSON. Solo da esa respuesta.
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
      '--single-process',
      '--disable-gpu'
    ] 
  }
});

botState.client = waclient;

waclient.on('qr', async qr => {
  botState.status = 'QR';
  botState.qrDataUrl = await qrcode.toDataURL(qr);
  console.log('🤖 Bot QR Generado. Escanea desde el Dashboard.');
});

waclient.on('ready', () => {
  botState.status = 'CONNECTED';
  botState.qrDataUrl = '';
  console.log('✅ Bot de Don Cornejo conectado y listo para atender!');
});

waclient.on('disconnected', (reason) => {
  botState.status = 'DISCONNECTED';
  console.log('❌ Bot desconectado. Motivo:', reason);
  setTimeout(() => {
    process.exit(1);
  }, 3000);
});

let userConversations = {};

waclient.on('message_create', async msg => {
  if (msg.fromMe) {
    if (botState.lastBotReplies[msg.to]) {
      const idx = botState.lastBotReplies[msg.to].indexOf(msg.body.trim());
      if (idx !== -1) {
        botState.lastBotReplies[msg.to].splice(idx, 1);
        return; // Mensaje enviado por el bot, ignorar
      }
    }
    // El administrador respondió manualmente, silenciamos al bot para este chat por 1 hora
    botState.mutedChats[msg.to] = Date.now();
  }
});

waclient.on('message', async msg => {
  const from = msg.from;
  const texto = msg.body;
  
  if (msg.isGroupMsg || msg.isStatus || from.includes('@g.us') || from === 'status@broadcast') return;
  
  if (botState.mutedChats[from] && (Date.now() - botState.mutedChats[from] < 3600000)) {
     return;
  }
  
  if (botState.isProcessing[from]) return;
  botState.isProcessing[from] = true;
  
  let phoneNumber = from.replace('@c.us', '').replace('@lid', '');
  try {
    const contact = await msg.getContact();
    if (contact.isEnterprise || contact.isBusiness) return;
    if (contact.number) phoneNumber = contact.number;
  } catch(e) {}
  
  if (msg.timestamp < Math.floor(Date.now() / 1000) - 60) return;

  try {
    let dbClient = await Cliente.findOne({ telefono: from });
    let contextPrompt = basePrompt + `\
\
Fecha y hora actual del sistema: ${new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' })} (Usa SIEMPRE el año actual ${new Date().getFullYear()} para las fechas). Si te piden cita para hoy, revisa la hora actual y NO ofrezcas horarios que ya pasaron.`;
    
    if (dbClient && dbClient.nombre) {
      contextPrompt += `\
\
El cliente con el que hablas ya está registrado. Su nombre es ${dbClient.nombre} y prefiere la sede de ${dbClient.sede || 'Vargas Araya'}. Trátalo como cliente frecuente.`;
    } else {
      contextPrompt += `\
\
No conoces a este cliente. Pídele su nombre y a cuál de las tres sedes le gustaría asistir (Vargas Araya, Lourdes o Sabanilla) en el transcurso de la conversación.`;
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
    const serviciosInfo = (cfg.servicios||[]).map(s => s.nombre + ' (₡' + s.precio + ', Duración: ' + (s.duracion || '30 min') + ')').join(', ');
    
    const tzOpts = { timeZone: 'America/Costa_Rica' };
    const todayFormatter = new Intl.DateTimeFormat('en-CA', { ...tzOpts, year: 'numeric', month: '2-digit', day: '2-digit' });
    const todayStr = todayFormatter.format(new Date());
    const isTodaySunday = new Date().toLocaleString('en-US', { ...tzOpts, weekday: 'short' }).startsWith('Sun');
    
    const slotToMinutes = (slot) => {
      let time = slot, period = '';
      if (slot.includes(' ')) [time, period] = slot.split(' ');
      let [h, m] = time.split(':').map(Number);
      if (period === 'PM' && h !== 12) h += 12;
      if (period === 'AM' && h === 12) h = 0;
      return h * 60 + m;
    };
    
    const timeFormatter = new Intl.DateTimeFormat('en-GB', { ...tzOpts, hour: '2-digit', minute: '2-digit', hour12: false });
    const [currH, currM] = timeFormatter.format(new Date()).split(':').map(Number);
    const nowMinutes = currH * 60 + currM;
    
    const formatTime = (m) => {
       const hh = Math.floor(m/60);
       const ampm = hh >= 12 ? 'PM' : 'AM';
       const h12 = hh % 12 || 12;
       return `${h12.toString().padStart(2,'0')}:${(m%60).toString().padStart(2,'0')} ${ampm}`;
    };
    const currentTimeStr = formatTime(nowMinutes);
    
    const getDuration = (servicioNombre) => {
      const serv = (cfg.servicios||[]).find(s => s.nombre === servicioNombre);
      if (!serv || !serv.duracion) return 30;
      const mins = parseInt(serv.duracion.replace(/\D/g, ''));
      return isNaN(mins) ? 30 : mins;
    };

    const { getDisponibilidad } = require('../utils/agenda');
    const futureCitas = (cfg.citas || []).filter(c => c.fecha && c.fecha >= todayStr && c.estado !== 'Cancelada');

    let disponibilidadPorBarbero = '';
    
    // Calculate tomorrow's date string
    const dateCR = new Date();
    dateCR.setHours(dateCR.getHours() - 6); // Approximation for UTC to CR if droplet is UTC, but better use Intl
    const tmrw = new Date();
    tmrw.setDate(tmrw.getDate() + 1);
    const tomorrowStr = new Intl.DateTimeFormat('en-CA', { ...tzOpts, year: 'numeric', month: '2-digit', day: '2-digit' }).format(tmrw);

    for (const b of (cfg.barberos || [])) {
       const todayAvail = getDisponibilidad(b.nombre, todayStr, null, cfg).slots;
       const tomorrowAvail = getDisponibilidad(b.nombre, tomorrowStr, null, cfg).slots;
       
       const bCitas = futureCitas.filter(c => c.barbero === b.nombre && c.fecha > tomorrowStr);
       const ocupadasPorFecha = {};
       bCitas.forEach(c => {
          const dateStr = c.fecha.split(' ')[0];
          const timeStr = c.fecha.substring(11).trim();
          const startM = slotToMinutes(timeStr);
          const dur = getDuration(c.servicio);
          const endM = startM + dur;
          
          if (!ocupadasPorFecha[dateStr]) ocupadasPorFecha[dateStr] = [];
          ocupadasPorFecha[dateStr].push(`${formatTime(startM)} a ${formatTime(endM)}`);
       });
       
       let ocupadasFuturas = '';
       for (const [date, ranges] of Object.entries(ocupadasPorFecha)) {
          ocupadasFuturas += `[${date}: ${ranges.join(', ')}] `;
       }
       if (!ocupadasFuturas) ocupadasFuturas = 'Ninguna';
       
       disponibilidadPorBarbero += `\n- Barbero ${b.nombre} (${b.especialidad}) | Sede: ${b.sede || 'Vargas Araya'}`;
       disponibilidadPorBarbero += `\n   > HOY (${todayStr}): ${todayAvail.length ? todayAvail.join(', ') : 'SIN ESPACIO / CERRADO'}`;
       disponibilidadPorBarbero += `\n   > MAÑANA (${tomorrowStr}): ${tomorrowAvail.length ? tomorrowAvail.join(', ') : 'SIN ESPACIO / CERRADO'}`;
       disponibilidadPorBarbero += `\n   > Citas ocupadas después de mañana: ${ocupadasFuturas}\n`;
    }

    const startReg = (cfg.horarios && cfg.horarios.apertura) || '09:00 AM';
    const endReg = (cfg.horarios && cfg.horarios.cierre) || '08:00 PM';
    const startDom = (cfg.horarios && cfg.horarios.aperturaDomingo) || startReg;
    const endDom = (cfg.horarios && cfg.horarios.cierreDomingo) || endReg;
    const cerrarDomingos = cfg.horarios ? (cfg.horarios.cerrarDomingos !== false) : true;

    contextPrompt += `\n\nHORARIO GENERAL DE LA BARBERÍA:\n- Lunes a Sábado: ${startReg} a ${endReg}\n- Domingos: ${cerrarDomingos ? 'CERRADO' : startDom + ' a ' + endDom}`;

    contextPrompt += `\n\nINFORMACION EXACTA DEL SISTEMA:\n- Fecha de Hoy: ${todayStr} (${isTodaySunday ? 'Domingo' : 'Día de semana'})\n- Hora Actual Local: ${currentTimeStr}\n- Servicios: ${serviciosInfo}\n- Disponibilidad Actual por Barbero:\n${disponibilidadPorBarbero}\n\nREGLA ESTRICTA DE HORARIOS: Si el cliente quiere cita para HOY o MAÑANA, lee DIRECTAMENTE de la lista de horarios en "HOY" o "MAÑANA" que te acabo de dar. NO ofrezcas ningún otro horario. NO inventes horarios. Si la lista dice 'SIN ESPACIO / CERRADO', diles que no hay disponibilidad ese día. Para fechas futuras, toma el Horario General y restale las "Citas ocupadas después de mañana".`;

    if (!userConversations[from]) userConversations[from] = [{ role: 'system', content: contextPrompt }];
    else userConversations[from][0].content = contextPrompt;
    
    userConversations[from].push({ role: 'user', content: texto });

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: userConversations[from],
      temperature: 0.5,
    });

    let botReply = response.choices[0].message.content;

    const agendarRegex = /\{[\s\n]*"accion"[\s\n]*:[\s\n]*"agendar"[\s\S]*\}/i;
    const match = botReply.match(agendarRegex);
    if (match) {
      try {
        const actionData = JSON.parse(match[0]);
        botReply = botReply.replace(match[0], '').trim();
        
        // Validate with getDisponibilidad
        const { getDisponibilidad } = require('../utils/agenda');
        const { slots } = getDisponibilidad(actionData.barbero, actionData.fecha, actionData.servicio, cfg);
        
        if (!slots.includes(actionData.hora)) {
          const fallbackMsg = `Disculpa, el espacio de las ${actionData.hora} ya no está disponible o no tiene suficiente tiempo libre para el servicio. Los horarios disponibles son: ${slots.slice(0, 8).join(', ')}. ¿Cuál prefieres?`;
          botReply = fallbackMsg;
          userConversations[from].push({ role: "assistant", content: botReply });
          // No agendamos nada
        } else {
          const pendingForPhone = (cfg.citas || []).filter(c => c.telefono === (actionData.telefono || phoneNumber) && (c.estado === 'Agendada' || c.estado === 'Pendiente'));
          
          if (pendingForPhone.length >= 2) {
            botReply += '\n\n⚠️ Tienes el máximo de citas pendientes permitidas (2). Por favor, asiste o cancela tus citas actuales antes de agendar una nueva.';
          } else {
            const newCita = {
            id: Date.now(),
            barbero: actionData.barbero,
            servicio: actionData.servicio,
            fecha: actionData.fecha + ' ' + actionData.hora,
            cliente: actionData.cliente && actionData.cliente.length > 2 ? actionData.cliente : 'Cliente Anónimo',
            telefono: actionData.telefono || phoneNumber,
            estado: 'Agendada'
          };
          cfg.citas.push(newCita);
          saveConfig(cfg);
          botReply += '\
\
✅ ¡Tu cita ha sido agendada con éxito en nuestro sistema!';

          // Notificar al barbero
          try {
            const barberoCfg = (cfg.barberos || []).find(b => b.nombre === actionData.barbero);
            if (barberoCfg && barberoCfg.telefono && botState.status === 'CONNECTED') {
              const telBarbero = barberoCfg.telefono.replace(/\D/g, '') + '@c.us';
              const msgB = `✂️ *Nueva Cita via WhatsApp*\
\
` +
                `👤 Cliente: *${newCita.cliente}*\
` +
                `📞 Teléfono: *${phoneNumber}*\
` +
                `🗓️ Fecha: *${actionData.fecha} ${actionData.hora}*\
` +
                `✨ Servicio: *${actionData.servicio}*`;
              if (!botState.lastBotReplies[telBarbero]) botState.lastBotReplies[telBarbero] = [];
              botState.lastBotReplies[telBarbero].push(msgB.trim());
              waclient.sendMessage(telBarbero, msgB).catch(() => {});
            }
          } catch(notifErr) { console.error('Error notif barbero:', notifErr); }
        }
        }
      } catch (err) {
        console.error('Error procesando agenda:', err);
      }
    }

    userConversations[from].push({ role: 'assistant', content: botReply });
    if (!botState.lastBotReplies[from]) botState.lastBotReplies[from] = [];
    botState.lastBotReplies[from].push(botReply.trim());
    await waclient.sendMessage(from, botReply);
  } catch (error) {
    console.error('Error al procesar mensaje:', error);
  } finally {
    botState.isProcessing[from] = false;
  }
});

const initBot = () => {
  try {
    waclient.initialize();
  } catch(e) {
    console.log("Error initializing wa client", e);
  }

  // Recordatorio automático 24 horas antes de la cita
  setInterval(async () => {
    if (botState.status !== 'CONNECTED') return;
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
        const horaStr = horaParts.join(' '); 
        const slotHH = horaStr.slice(0,2);
        const slotMM = horaStr.slice(3,5);
        if (slotHH !== en24hHH || slotMM !== en24hMM) continue;
        
        const telefono = cita.telefono.replace(/\D/g, '') + '@c.us';
        const msgRecordatorio = `⏰ *Recordatorio de tu Cita - Don Cornejo*\
\
` +
          `Hola *${cita.cliente}*! Te recordamos que mañana tienes una cita.\
\
` +
          `✂️ Barbero: *${cita.barbero}*\
` +
          `🗓️ Fecha: *${cita.fecha}*\
` +
          `✨ Servicio: *${cita.servicio}*\
\
` +
          `📌 Si necesitas reprogramar, escríbenos.`;
        botState.lastBotReplies[telefono] = msgRecordatorio;
        await waclient.sendMessage(telefono, msgRecordatorio);
        cfg.citas = cfg.citas.map(c => String(c.id) === String(cita.id) ? { ...c, recordatorioEnviado: true } : c);
        saveConfig(cfg);
        console.log(`📅 Recordatorio enviado a ${cita.cliente} para cita del ${cita.fecha}`);
      }
    } catch(e) { console.error('Error en recordatorio:', e); }
  }, 60 * 1000);
};

module.exports = { botState, initBot };
