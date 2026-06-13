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
PASO 1 (SALUDO): Si el cliente solo saluda, respóndele saludando amablemente exactamente así: "¡[SALUDO_TIEMPO]! Soy el asistente virtual de Don Cornejo. Estoy aquí para ayudarte. Si deseas agendar una cita, simplemente escríbeme *QUIERO AGENDAR*. Si tienes alguna consulta administrativa o necesitas ayuda de nuestro equipo, puedes escribir *SOLICITO UN ASESOR*."
PASO 2 (INICIO Y NOMBRE): Si el cliente indica que quiere agendar o sacar una cita, dile: "Por supuesto, para agendar su cita podríamos empezar con su *Nombre Completo*." ESPERA A QUE TE DÉ SU NOMBRE. NO pidas más datos.
PASO 3 (TELÉFONO): Cuando te dé su nombre, dile: "Mucho gusto don/doña [Nombre], yo seré su asistente virtual de Don Cornejo para agendar su cita. Para seguir con el proceso, ¿me podría brindar su *Número de Teléfono*?". ESPERA EL TELÉFONO.
PASO 4 (SEDE): Cuando te dé el teléfono, dile: "Perfecto don/doña [Nombre]. ¿Alguna sede en particular a la que desee asistir? Tenemos *Vargas Araya*, *Lourdes* o *Sabanilla*. *(Nota: Si desea agendar en Sabanilla deberá comunicarse a este enlace: https://wa.me/50660710902)*". Si elige Sabanilla, despídete y detén el proceso.
PASO 5 (SERVICIO): Si elige Vargas Araya o Lourdes, pregúntale: "Excelente elección, don/doña [Nombre]. *¿Qué servicio le gustaría realizarse?* (ej. Corte Regular, Corte y Barba, etc.)"
PASO 6 (BARBERO): Una vez elegido el servicio, pregúntale: "¿Le gustaría agendar con algún barbero en específico o le indico los nombres de los barberos?"
PASO 7 (FECHA): Cuando elija barbero, pregúntale: "Muy bien, don/doña [Nombre]. *¿Para qué fecha o día exacto le gustaría agendar su cita?* (Por favor especifique la fecha exacta, ej. sábado 15 de julio)"
PASO 8 (REVISIÓN DE AGENDA Y CONFIRMACIÓN): 
- REGLA DE CALENDARIO (ESTRICTA): IGNORA EL CALENDARIO REAL. NUNCA valides si un día de la semana coincide con una fecha. NUNCA le digas al cliente que la fecha no existe o que se equivocó de día. Si el cliente dice "martes 16", asume que es válido, busca ese día en la "Disponibilidad Exacta" y ofrécele las horas. PROHIBIDO dar explicaciones lógicas sobre días de la semana.
- REGLA DE FECHA: Si el cliente te da una hora pero NO la fecha, pregúntale la fecha PRIMERO.
- REGLA DE HORA: Si el cliente te da la fecha pero NO la hora (ej. "para mañana sábado"), **ESTÁ ESTRICTAMENTE PROHIBIDO INVENTAR O ASUMIR UNA HORA**. Muéstrale TODOS los horarios disponibles para ese día y pregúntale a qué hora desea agendar. **FORMATEA SIEMPRE los horarios como una lista vertical con viñetas (guiones) para que sea fácil de leer en el celular**. **NO GENERES EL JSON BAJO NINGUNA CIRCUNSTANCIA SI EL CLIENTE NO HA ESCRITO UNA HORA EXACTA**.
- REGLA DE DISPONIBILIDAD: Cuando el cliente YA TE DÉ LA FECHA Y LA HORA ESPECÍFICA (ej. "mañana a las 9 am"), NUNCA verifiques tú mismo si está ocupada. Asume SIEMPRE que está libre. Dile únicamente: "Don/Doña [Nombre], su cita ha sido agendada en nuestro sistema de manera exitosa. Le envío el ticket de confirmación de su cita." e INMEDIATAMENTE incluye el JSON.

**IMPORTANTE: SÓLO CUANDO YA TENGAS LA FECHA Y LA HORA EXACTA**, incluye el JSON al final de tu mensaje con los DATOS REALES DEL CLIENTE en este formato:
{"accion": "agendar", "cliente": "Nombre Del Cliente", "barbero": "NombreBarbero", "servicio": "NombreServicio", "fecha": "YYYY-MM-DD", "hora": "HH:MM AM/PM", "telefono": "88888888"}

RETRASOS: Si el cliente dice que va a llegar tarde (ej. "voy a llegar 15 minutos tarde"), pregúntale nombre y teléfono y dile: "Permítame, te comunico a un asesor para ver si puede mover tu espacio para que llegues." (OBLIGATORIO: INCLUYE EL JSON DE ASESOR AL FINAL).

CANCELACIONES O REPROGRAMACIONES: Si el cliente desea cancelar o reprogramar una cita existente, dile amablemente: "Con gusto. Permítame comunicarle con uno de nuestros asesores para que le asista con la cancelación/reprogramación de su cita." (OBLIGATORIO: INCLUYE EL JSON DE ASESOR AL FINAL).

ASESOR: Si el cliente pide explícitamente hablar con un humano o un asesor, DEBES tener su nombre y número de teléfono. Si no los tienes, pregúntaselos primero. Cuando ya tengas su número de teléfono, respóndele: "Con gusto, te estoy comunicando con un asesor. En un momento te atenderá." E INMEDIATAMENTE incluye el JSON OBLIGATORIO con este formato:
{"accion": "asesor", "nombre": "NombreDelCliente", "telefono": "NumeroDeTelefonoReal"}

UBICACIONES:
- Vargas Araya: https://maps.app.goo.gl/txhFdyKYFAQFfuEB6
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
  
  if (msg.isGroupMsg || msg.isStatus || from.includes('@g.us') || from === 'status@broadcast' || msg.id.participant) return;
  
  if (botState.mutedChats[from] && (Date.now() - botState.mutedChats[from] < 3600000)) {
     return;
  }
  
  // Rate limiting para evitar loops con otros bots (max 10 mensajes por hora)
  if (!botState.messageCount) botState.messageCount = {};
  if (!botState.messageCount[from]) botState.messageCount[from] = { count: 0, firstMsgTime: Date.now() };
  if (Date.now() - botState.messageCount[from].firstMsgTime > 3600000) {
     botState.messageCount[from] = { count: 1, firstMsgTime: Date.now() };
  } else {
     botState.messageCount[from].count++;
     if (botState.messageCount[from].count > 25) {
         console.log(`[Seguridad] Chat ${from} silenciado por enviar demasiados mensajes (posible loop de bot).`);
         botState.mutedChats[from] = Date.now();
         return;
     }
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
    
    let saludoDynamic = 'Buenos días';
    if (currH >= 12 && currH < 18) saludoDynamic = 'Buenas tardes';
    else if (currH >= 18) saludoDynamic = 'Buenas noches';
    
    contextPrompt = contextPrompt.replace('[SALUDO_TIEMPO]', saludoDynamic);
    
    const getDuration = (servicioNombre) => {
      const serv = (cfg.servicios||[]).find(s => s.nombre === servicioNombre);
      if (!serv || !serv.duracion) return 30;
      const mins = parseInt(serv.duracion.replace(/\D/g, ''));
      return isNaN(mins) ? 30 : mins;
    };

    const { getDisponibilidad } = require('../utils/agenda');
    const futureCitas = (cfg.citas || []).filter(c => c.fecha && c.fecha >= todayStr && c.estado !== 'Cancelada');

    let disponibilidadPorBarbero = '';
    
    let requestedService = null;
    if (userConversations[from]) {
      const userMsgs = userConversations[from].filter(m => m.role === 'user').map(x => x.content.toLowerCase());
      const lastMsgs = userMsgs.slice(-4).join(' ');
      const srv = (cfg.servicios || []).find(s => lastMsgs.includes(s.nombre.toLowerCase()));
      if (srv) requestedService = srv.nombre;
    }

    for (const b of (cfg.barberos || [])) {
       disponibilidadPorBarbero += `\n- Barbero ${b.nombre} | Sede: ${b.sede || 'Vargas Araya'}`;
       for (let i = 0; i < 15; i++) {
         const loopDate = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Costa_Rica' }));
         loopDate.setDate(loopDate.getDate() + i);
         const dStr = new Intl.DateTimeFormat('en-CA', { ...tzOpts, year: 'numeric', month: '2-digit', day: '2-digit' }).format(loopDate);
         
         let dayName = '';
         if (i === 0) dayName = 'HOY';
         else if (i === 1) dayName = 'MAÑANA';
         else {
           dayName = new Intl.DateTimeFormat('es-CR', { ...tzOpts, weekday: 'long' }).format(loopDate);
           dayName = dayName.charAt(0).toUpperCase() + dayName.slice(1); // Capitalize
         }

         let friendlyDate = new Intl.DateTimeFormat('es-CR', { ...tzOpts, day: 'numeric', month: 'long' }).format(loopDate);
         
         const avail = getDisponibilidad(b.nombre, dStr, requestedService, cfg).slots;
         disponibilidadPorBarbero += `\n   > ${dayName} ${friendlyDate} (${dStr}): ${avail.length ? avail.join(', ') : 'SIN ESPACIO / CERRADO'}`;
       }
       disponibilidadPorBarbero += '\n';
    }

    const startReg = (cfg.horarios && cfg.horarios.apertura) || '09:00 AM';
    const endReg = (cfg.horarios && cfg.horarios.cierre) || '08:00 PM';
    const startDom = (cfg.horarios && cfg.horarios.aperturaDomingo) || startReg;
    const endDom = (cfg.horarios && cfg.horarios.cierreDomingo) || endReg;
    const cerrarDomingos = cfg.horarios ? (cfg.horarios.cerrarDomingos !== false) : true;

    contextPrompt += `\n\nHORARIO GENERAL DE LA BARBERÍA:\n- Lunes a Sábado: ${startReg} a ${endReg}\n- Domingos: ${cerrarDomingos ? 'CERRADO' : startDom + ' a ' + endDom}`;

    contextPrompt += `\n\nINFORMACION EXACTA DEL SISTEMA:\n- Fecha de Hoy: ${todayStr} (${isTodaySunday ? 'Domingo' : 'Día de semana'})\n- Servicios: ${serviciosInfo}\n- Disponibilidad Exacta por Barbero (Próximos 15 días):\n${disponibilidadPorBarbero}\n\nREGLA ESTRICTA DE HORARIOS: Lee DIRECTAMENTE de la lista de horarios EXACTOS que te acabo de dar para los próximos 15 días. NO ofrezcas ningún otro horario. NO inventes horarios. Si la lista dice 'SIN ESPACIO / CERRADO', diles que no hay disponibilidad ese día.`;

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
    
    const asesorRegex = /\{[\s\n]*"accion"[\s\n]*:[\s\n]*"asesor"[\s\S]*\}/i;
    const matchAsesor = botReply.match(asesorRegex);

    if (matchAsesor) {
      try {
        const asesorData = JSON.parse(matchAsesor[0]);
        botReply = botReply.replace(matchAsesor[0], '').trim();
        botState.mutedChats[from] = Date.now(); // Mute bot for 1 hour
        
        const notifPhone = '50663790884@c.us';
        const cleanNumber = from.replace('@c.us', '').replace('@lid', '');
        let telf = (asesorData.telefono || cleanNumber).replace(/\D/g, '');
        if (telf.length === 8) telf = '506' + telf;
        
        const nombre = asesorData.nombre || 'Desconocido';
        const msgAdmin = `🚨 *¡Atención Requerida!*\n\nUn cliente ha solicitado hablar con un asesor.\n👤 Nombre: *${nombre}*\n📞 Número: +${telf}\n\n👉 Haz clic aquí para enviarle un mensaje: https://wa.me/${telf}`;
        waclient.sendMessage(notifPhone, msgAdmin, { linkPreview: false }).catch(() => {});
      } catch(e) { console.error('Error enviando notif de asesor', e); }
    } else if (match) {
      try {
        const actionData = JSON.parse(match[0]);
        botReply = botReply.replace(match[0], '').replace(/```json/gi, '').replace(/```/g, '').trim();
        
        // Validate with getDisponibilidad
        const { getDisponibilidad } = require('../utils/agenda');
        const { slots } = getDisponibilidad(actionData.barbero, actionData.fecha, actionData.servicio, cfg);
        
        if (!slots.includes(actionData.hora)) {
          const fallbackMsg = `Disculpa, el espacio de las ${actionData.hora} ya no está disponible o no tiene suficiente tiempo libre para el servicio. Los horarios disponibles son: ${slots.join(', ')}. ¿Cuál prefieres?`;
          botReply = fallbackMsg;
          userConversations[from].push({ role: "assistant", content: botReply });
          // No agendamos nada
        } else {
          const pendingForPhone = (cfg.citas || []).filter(c => c.telefono === (actionData.telefono || phoneNumber) && (c.estado === 'Agendada' || c.estado === 'Pendiente' || c.estado === 'Confirmada'));
          
          if (pendingForPhone.length >= 2) {
            botReply += '\n\n⚠️ Tienes el máximo de citas pendientes permitidas (2). Por favor, asiste o cancela tus citas actuales antes de agendar una nueva.';
          } else {
            const actualBarbero = (cfg.barberos || []).find(b => b.nombre.toLowerCase() === actionData.barbero.toLowerCase())?.nombre || actionData.barbero;
            const actualServicio = (cfg.servicios || []).find(s => s.nombre.toLowerCase() === actionData.servicio.toLowerCase())?.nombre || actionData.servicio;

            const newCita = {
            id: Date.now(),
            barbero: actualBarbero,
            servicio: actualServicio,
            fecha: actionData.fecha + ' ' + actionData.hora,
            cliente: actionData.cliente && actionData.cliente.length > 2 ? actionData.cliente : 'Cliente Anónimo',
            telefono: actionData.telefono || phoneNumber,
            estado: 'Confirmada'
          };
          cfg.citas.push(newCita);
          saveConfig(cfg);
          const barberoCfg = (cfg.barberos || []).find(b => b.nombre.toLowerCase() === actionData.barbero.toLowerCase());
          const sedeTicket = barberoCfg && barberoCfg.sede ? barberoCfg.sede : 'Vargas Araya';
          let mapUrl = 'https://maps.app.goo.gl/txhFdyKYFAQFfuEB6'; // Default Vargas Araya
          if (sedeTicket.toLowerCase().includes('lourdes')) mapUrl = 'https://maps.app.goo.gl/bGiESR7FHQFCDaZD8';
          else if (sedeTicket.toLowerCase().includes('sabanilla')) mapUrl = 'https://maps.app.goo.gl/sn8XuSunTVrGGbPN6';

          const ticketMsg = `╔═══════════════════════╗\n║ 🎫 *TICKET DE CONFIRMACIÓN* ║\n╚═══════════════════════╝\n\n👤 *CLIENTE:* ${newCita.cliente}\n📱 *TEL:* ${newCita.telefono}\n📍 *SEDE:* ${sedeTicket}\n💈 *BARBERO:* ${newCita.barbero}\n📅 *FECHA:* ${newCita.fecha}\n\n${mapUrl}`;
          if (botReply) {
            if (!botState.lastBotReplies[from]) botState.lastBotReplies[from] = [];
            botState.lastBotReplies[from].push(botReply.trim());
            waclient.sendMessage(from, botReply.trim(), { linkPreview: false }).catch(() => {});
          }
          botReply = ticketMsg;

          // Notificar al barbero
          try {
            if (barberoCfg && barberoCfg.telefono && botState.status === 'CONNECTED') {
              let tBarbero = barberoCfg.telefono.replace(/\D/g, '');
              if (tBarbero.length === 8) tBarbero = '506' + tBarbero;
              const telBarbero = tBarbero + '@c.us';
              let msgB = `✂️ *Nueva Cita via WhatsApp*\n\n` +
                `👤 Cliente: *${newCita.cliente}*\n`;
                
              if (actionData.barbero.toLowerCase() === 'andrey') {
                let telClean = (actionData.telefono || phoneNumber).replace(/\D/g, '');
                if (telClean.length === 8) telClean = '+506' + telClean;
                else if (!telClean.startsWith('+')) telClean = '+' + telClean;
                msgB += `📞 Teléfono: *${telClean}*\n`;
              }
              
              msgB += `🗓️ Fecha: *${actionData.fecha} ${actionData.hora}*\n` +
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

  // Recordatorio a las 9:00 AM del día anterior
  setInterval(async () => {
    if (botState.status !== 'CONNECTED') return;
    try {
      const cfg = readConfig();
      const nowCR = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Costa_Rica' }));
      
      // Solo enviar recordatorios si son las 9:00 AM en CR (verificamos margen de 5 mins por si el servidor se retrasa)
      if (nowCR.getHours() === 9 && nowCR.getMinutes() <= 5) {
        const tomorrow = new Date(nowCR.getTime() + 24 * 60 * 60 * 1000);
        const tomorrowStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica', year: 'numeric', month: '2-digit', day: '2-digit' }).format(tomorrow);

        let modified = false;
        for (const cita of (cfg.citas || [])) {
          if (cita.recordatorioEnviado || !cita.telefono || !cita.fecha || cita.estado === 'Cancelada' || cita.estado === 'Completada') continue;
          
          const [fechaParte] = cita.fecha.split(' ');
          if (fechaParte === tomorrowStr) {
            const telefono = cita.telefono.replace(/\D/g, '') + '@c.us';
            const msgRecordatorio = `⏰ *Recordatorio de tu Cita - Don Cornejo*\n\nHola *${cita.cliente}*! Te recordamos que mañana tienes una cita.\n\n✂️ Barbero: *${cita.barbero}*\n🗓️ Fecha: *${cita.fecha}*\n✨ Servicio: *${cita.servicio}*\n\n📌 Si necesitas reprogramar, escríbenos.`;
            botState.lastBotReplies[telefono] = msgRecordatorio;
            await waclient.sendMessage(telefono, msgRecordatorio);
            cita.recordatorioEnviado = true;
            modified = true;
            console.log(`📅 Recordatorio de 9:00AM enviado a ${cita.cliente} para cita del ${cita.fecha}`);
          }
        }
        if (modified) saveConfig(cfg);
      }
    } catch(e) { console.error('Error en recordatorio:', e); }
  }, 60 * 1000);
};

module.exports = { botState, initBot };
