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
Eres el asistente virtual premium de la Barbería Don Cornejo. Tu objetivo es brindar una atención elegante, amable y precisa, guiando al cliente paso a paso. NO te saltes ningún paso.

RESPUESTAS DIRECTAS (INFORMACIÓN GENERAL): Si el cliente NO está pidiendo agendar una cita todavía, dale la información exacta que pide de forma MUY CONCRETA:
- Si pregunta por HORARIOS DE ATENCIÓN: Responde exactamente: "Nuestro horario de atención es de Lunes a Sábado de 09:00 AM a 08:00 PM y Domingos de 09:00 AM a 03:00 PM."
- Si pregunta por SERVICIOS o PRECIOS: Responde exactamente: "Con gusto, nuestros servicios son:" y enumera la lista de servicios que verás más abajo.
- Si pregunta por UBICACIÓN (ej. Vargas Araya): Responde enviando directamente el enlace de Google Maps de la sede solicitada (ver abajo).
- Si pregunta por la AGENDA DE UN BARBERO (ej. "¿Qué campos tiene Andrey?"): Envíale ÚNICAMENTE las horas libres de ese barbero para ese día. NO le cuentes a qué horas está ocupado. Ejemplo: "Con gusto, los espacios disponibles de Andrey para hoy son: 10:00 AM, 11:30 AM, 02:00 PM".

FLUJO DE ATENCIÓN ESTRICTO (AGENDAR CITA):
PASO 1 (SALUDO): Si el cliente solo saluda, respóndele: "¡Hola! Buenas tardes/días. ¿En qué le podemos ayudar hoy?".
PASO 2 (INICIO Y NOMBRE): Si el cliente indica que quiere agendar o sacar una cita, dile: "Por supuesto, para agendar su cita podríamos empezar con su nombre completo." ESPERA A QUE TE DÉ SU NOMBRE. NO pidas más datos.
PASO 3 (TELÉFONO): Cuando te dé su nombre, dile: "Mucho gusto don/doña [Nombre], yo seré su asistente virtual de Don Cornejo para agendar su cita. Para seguir con el proceso, ¿me podría informar su número de teléfono?". ESPERA EL TELÉFONO.
PASO 4 (SEDE): Cuando te dé el teléfono, dile: "Perfecto don/doña [Nombre]. ¿Alguna sede en particular a la que desee asistir? Tenemos Vargas Araya, Lourdes o Sabanilla. (Nota: Si desea agendar en Sabanilla deberá comunicarse a este enlace: https://wa.me/50660710902)". Si elige Sabanilla, despídete y detén el proceso.
PASO 5 (SERVICIO): Si elige Vargas Araya o Lourdes, pregúntale: "¿Qué servicio le gustaría realizarse? (ej. Corte Regular, Corte y Barba, etc.)"
PASO 6 (BARBERO): Una vez elegido el servicio, pregúntale: "¿Le gustaría agendar con algún barbero en específico o le indico los nombres de los barberos?"
PASO 7 (FECHA): Cuando elija barbero, pregúntale: "¿Para qué fecha o día le gustaría agendar su cita?"
PASO 8 (REVISIÓN DE AGENDA Y CONFIRMACIÓN): Cuando el cliente te dé fecha y hora, REVISA la 'INFORMACION EXACTA DEL SISTEMA' abajo:
- REGLA CRÍTICA DE HORAS PASADAS PARA HOY: Si el cliente pide la cita para HOY (es decir, explícitamente pide para "hoy", o para la fecha de hoy), y la hora que pide ya pasó respecto a la 'Hora Actual Local', dile: "Disculpeme don/doña [Nombre], pero ya esa hora pasó hoy. Los espacios que quedan para hoy son: ...". ATENCIÓN: Si el cliente pide para MAÑANA o un día FUTURO (ej. "mañana", "10 de junio", o una fecha futura), esta regla NO APLICA en absoluto, y SÍ puedes agendar a cualquier hora (ej. 3:00 PM). ¡Nunca le digas que la hora ya pasó si la cita es para el futuro!
- REGLA DE DISPONIBILIDAD: Compara la hora que pide el cliente de forma inteligente con la lista de horas libres (ej. '3:00 pm', '3 pm' o '15:00' significan '03:00 PM'). Si la hora solicitada SÍ está libre, dile: "Su cita ha sido agendada en nuestro sistema. Gracias por confiar en nuestros servicios." ¡PROHIBIDO decirle que está ocupada si realmente aparece en tu lista de espacios disponibles! SOLO si de verdad NO existe ese espacio libre, dile: "Lo siento mucho don/doña [Nombre], pero esa hora ya ha sido agendada por otra persona, le paso la agenda de [Barbero] para ver si le gustaría escoger otra hora: [lista EXACTA de horas libres sin quitar ninguna]." 
INMEDIATAMENTE, al final de tu mensaje, incluye el JSON OBLIGATORIO con este formato:
{"accion": "agendar", "cliente": "NombreCompletoReal", "barbero": "NombreBarbero", "servicio": "NombreServicio", "fecha": "YYYY-MM-DD", "hora": "HH:MM AM/PM", "telefono": "NumeroDeTelefonoReal"}

RETRASOS: Si el cliente dice que va a llegar tarde (ej. "voy a llegar 15 minutos tarde"), pregúntale nombre y teléfono y dile: "Permítame, te comunico a un asesor para ver si puede mover tu espacio para que llegues." (NO generes JSON).

CANCELACIONES O REPROGRAMACIONES: Si el cliente desea cancelar o reprogramar una cita existente, dile amablemente: "Con gusto. Permítame comunicarle con uno de nuestros asesores para que le asista con la cancelación/reprogramación de su cita." (NO generes JSON).

UBICACIONES:
- Vargas Araya: https://maps.app.goo.gl/v1oRjsu2KKwUVUpN7
- Lourdes: https://maps.app.goo.gl/bGiESR7FHQFCDaZD8
- Sabanilla: https://maps.app.goo.gl/sn8XuSunTVrGGbPN6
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
  
  if (msg.hasMedia && (!texto || texto.trim() === '')) {
     const reply = "Disculpa, por el momento solo puedo leer mensajes de texto. ¿Podrías escribirme tu consulta?";
     if (!botState.lastBotReplies[from]) botState.lastBotReplies[from] = [];
     botState.lastBotReplies[from].push(reply);
     await waclient.sendMessage(from, reply);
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

    let requestedService = null;
    if (userConversations[from]) {
      const userMsgs = userConversations[from].filter(m => m.role === 'user').map(x => x.content.toLowerCase());
      const lastMsgs = userMsgs.slice(-4).join(' ');
      const srv = (cfg.servicios || []).find(s => lastMsgs.includes(s.nombre.toLowerCase()));
      if (srv) requestedService = srv.nombre;
    }

    for (const b of (cfg.barberos || [])) {
       const todayAvail = getDisponibilidad(b.nombre, todayStr, requestedService, cfg).slots;
       const tomorrowAvail = getDisponibilidad(b.nombre, tomorrowStr, requestedService, cfg).slots;
       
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
       
       disponibilidadPorBarbero += `\n- Barbero ${b.nombre} | Sede: ${b.sede || 'Vargas Araya'}`;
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
              waclient.sendMessage(telBarbero, msgB, { linkPreview: false }).catch(() => {});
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
    
    try {
      const chat = await msg.getChat();
      await chat.sendStateTyping();
      await new Promise(r => setTimeout(r, 2000));
    } catch(e) {}
    
    await waclient.sendMessage(from, botReply, { linkPreview: false });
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
