import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Check, MessageCircle } from 'lucide-react';

const API = '';

// Horarios disponibles por barbero (simulados)
const HORARIOS = ['09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','12:30 PM','01:00 PM','01:30 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','04:30 PM','05:00 PM','05:30 PM','06:00 PM','06:30 PM','07:00 PM','07:30 PM','08:00 PM'];

export default function ClientView() {
  const navigate = useNavigate();
  const [heroMedia, setHeroMedia] = useState('/uploads/hero.mp4'); // Initial state matches video to avoid flashing
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [barberos, setBarberos] = useState([
    { id: 1, nombre: 'Alejandro', especialidad: 'Master Barber', imagen: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&q=80' },
    { id: 2, nombre: 'Carlos', especialidad: 'Especialista en Fades', imagen: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?w=600&q=80' },
    { id: 3, nombre: 'Miguel', especialidad: 'Asesoría de Imagen', imagen: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=600&q=80' }
  ]);
  const [servicios, setServicios] = useState([
    { id: 1, nombre: 'Corte Clásico Premium', precio: '15000' },
    { id: 2, nombre: 'Corte + Ritual de Barba', precio: '22000' },
    { id: 3, nombre: 'Afeitado con Navaja', precio: '12000' }
  ]);

  // Expandir servicios y boutique
  const [verTodosServicios, setVerTodosServicios] = useState(false);
  const [verTodaBoutique, setVerTodaBoutique] = useState(false);

  // Floating WA Menu
  const [showWAMenu, setShowWAMenu] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState(1);
  const [cita, setCita] = useState({ barbero: '', servicio: '', fecha: '', hora: '', nombre: '', telefono: '' });
  const [success, setSuccess] = useState(false);
  const [preselService, setPreselService] = useState('');

  // Modal de reseña
  const [showResenaModal, setShowResenaModal] = useState(false);
  const [nuevaResena, setNuevaResena] = useState({ n: '', t: '', s: 5 });
  const [resenaSuccess, setResenaSuccess] = useState(false);
  const [resenas, setResenas] = useState([]);
  const [boutique, setBoutique] = useState([]);
  const [textos, setTextos] = useState({
    heroTitulo: 'La excelencia no es un acto,\nes un hábito.',
    heroTexto: 'Eleva tu estilo con nuestros servicios profesionales. No es solo un corte, es una experiencia diseñada para resaltar tu mejor versión.',
    nosotrosTitulo: 'Más que una barbería, un club de caballeros.',
    nosotrosTexto: 'En Don Cornejo, cada detalle está pensado para ofrecerte la máxima calidad, desde el momento en que cruzas la puerta hasta que te miras al espejo con tu nuevo look.'
  });
  const [cerrarDomingos, setCerrarDomingos] = useState(true);

  useEffect(() => {
    // Cargar configuración del servidor para hero, barberos, etc.
    fetch(`${API}/api/config`).then(r => r.json()).then(data => {
      setHeroMedia(data.hero_file || null);
      if (data.textos) setTextos(p => ({ ...p, ...data.textos }));
      if (data.boutique) setBoutique(data.boutique);
      if (data.horarios) setCerrarDomingos(data.horarios.cerrarDomingos !== false);
    }).catch(() => setHeroMedia(null));
    fetch(`${API}/api/barberos`).then(r => r.json()).then(data => { 
      if(data?.length) {
        const sedeOrder = { 'Vargas Araya': 1, 'Lourdes': 2, 'Sabanilla': 3 };
        const sortedData = data.sort((a,b) => {
          const oA = sedeOrder[a.sede] || 99;
          const oB = sedeOrder[b.sede] || 99;
          if (oA !== oB) return oA - oB;
          return a.nombre.localeCompare(b.nombre);
        });
        setBarberos(sortedData.map(b => ({ ...b, imagen: b.imagen ? (b.imagen.startsWith('/uploads') ? window.location.origin + b.imagen : b.imagen) : 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&q=80' }))); 
      }
    }).catch(() => {});
    fetch(`${API}/api/servicios`).then(r => r.json()).then(data => { if(data?.length) setServicios(data); }).catch(() => {});
    fetch(`${API}/api/resenas`).then(r => r.json()).then(data => { if(data?.length) setResenas(data.filter(r => r.estado === 'Aprobada')); }).catch(() => {});
  }, []);

  const openModal = (servicio = '') => {
    setPreselService(servicio);
    setCita({ barbero: '', servicio, fecha: '', hora: '', nombre: '', telefono: '' });
    setStep(1); setSuccess(false); setShowModal(true);
    setHorasDisponibles(null);
    setCalendarMonth(new Date());
  };

  const [horasDisponibles, setHorasDisponibles] = useState(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [diasOcupados, setDiasOcupados] = useState({});

  // Cuando cambia barbero o mes, pre-cargar qué días tienen disponibilidad
  useEffect(() => {
    if (!cita.barbero || step !== 2) return;
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const today = new Date(); today.setHours(0,0,0,0);
    const checks = {};
    const promises = [];
    for (let d = 1; d <= 31; d++) {
      const date = new Date(year, month, d);
      if (date.getMonth() !== month) break;
      if (date < today) { checks[`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`] = 'pasado'; continue; }
      if (cerrarDomingos && date.getDay() === 0) { checks[`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`] = 'cerrado'; continue; }
      const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      promises.push(
        fetch(`${API}/api/disponibilidad?barbero=${encodeURIComponent(cita.barbero)}&fecha=${dateStr}&servicio=${encodeURIComponent(cita.servicio)}`)
          .then(r => r.json()).then(data => { checks[dateStr] = data.slots.length === 0 ? 'lleno' : 'disponible'; }).catch(() => {})
      );
    }
    Promise.all(promises).then(() => setDiasOcupados({ ...checks }));
  }, [cita.barbero, cita.servicio, calendarMonth, step, cerrarDomingos]);

  // Cuando cambia la fecha seleccionada, cargar horas disponibles
  useEffect(() => {
    if (!cita.fecha || !cita.barbero) return;
    setHorasDisponibles(null);
    fetch(`${API}/api/disponibilidad?barbero=${encodeURIComponent(cita.barbero)}&fecha=${cita.fecha}&servicio=${encodeURIComponent(cita.servicio)}`)
      .then(r => r.json()).then(data => setHorasDisponibles(data.slots || [])).catch(() => setHorasDisponibles([]));
  }, [cita.fecha, cita.barbero]);

  const confirmarCita = async () => {
    const payload = { ...cita, estado: 'Confirmada', fecha: `${cita.fecha} ${cita.hora}`, cliente: cita.nombre };
    await fetch(`${API}/api/citas`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => {});
    setSuccess(true);
  };


  const enviarResena = async () => {
    await fetch(`${API}/api/resenas`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nuevaResena) }).catch(() => {});
    setResenaSuccess(true);
    setTimeout(() => { setShowResenaModal(false); setResenaSuccess(false); setNuevaResena({n:'', t:'', s:5}); }, 3000);
  };


  return (
    <div style={{ background: 'transparent' }}>

      {/* Modal de Reseña */}
      {showResenaModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: '#111', border: '1px solid var(--border)', borderRadius: '8px', width: '100%', maxWidth: '400px', padding: '40px', position: 'relative' }}>
            <button onClick={() => setShowResenaModal(false)} style={{ position: 'absolute', top: '20px', right: '20px', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}><X size={24}/></button>
            {resenaSuccess ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <Check size={40} color="#00e676" style={{ margin: '0 auto 16px' }} />
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: '#fff' }}>¡Gracias por tu reseña!</h3>
                <p style={{ color: 'var(--text-muted)' }}>Será visible una vez aprobada.</p>
              </div>
            ) : (
              <>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '8px' }}>Tu Experiencia</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '24px' }}>Nos ayuda a mejorar cada día.</p>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', justifyContent: 'center' }}>
                  {[1,2,3,4,5].map(star => (
                    <span key={star} onClick={() => setNuevaResena(p => ({...p, s: star}))} style={{ cursor: 'pointer', fontSize: '2rem', color: star <= nuevaResena.s ? 'var(--gold)' : 'var(--border)' }}>★</span>
                  ))}
                </div>
                <input type="text" placeholder="Tu nombre" value={nuevaResena.n} onChange={e => setNuevaResena(p => ({...p, n: e.target.value}))} className="form-input" style={{ marginBottom: '16px' }} />
                <textarea placeholder="¿Qué te pareció el servicio?" value={nuevaResena.t} onChange={e => setNuevaResena(p => ({...p, t: e.target.value}))} className="form-input" style={{ marginBottom: '24px', minHeight: '100px', resize: 'vertical' }} />
                <button onClick={() => { if(nuevaResena.n && nuevaResena.t) enviarResena(); }} className="btn btn-gold" style={{ width: '100%', padding: '14px', opacity: (!nuevaResena.n || !nuevaResena.t) ? 0.5 : 1 }}>Enviar Reseña</button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modal de Agendar Cita */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="custom-scrollbar" style={{ background: '#111', border: '1px solid var(--border)', borderRadius: '8px', width: '100%', maxWidth: '560px', padding: '40px', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
            <button onClick={() => setShowModal(false)} style={{ position: 'absolute', top: '20px', right: '20px', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', zIndex: 10 }}><X size={24}/></button>

            {success ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'rgba(0,230,118,0.1)', border: '2px solid #00e676', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
                  <Check size={40} color="#00e676" />
                </div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: '#fff', marginBottom: '12px' }}>¡Cita Confirmada!</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>Barbero: <strong style={{ color: '#fff' }}>{cita.barbero}</strong></p>
                <p style={{ color: 'var(--text-muted)', marginBottom: '8px' }}>Servicio: <strong style={{ color: 'var(--gold)' }}>{cita.servicio}</strong></p>
                <p style={{ color: 'var(--text-muted)', marginBottom: '32px' }}>Fecha y Hora: <strong style={{ color: '#fff' }}>{cita.fecha} {cita.hora}</strong></p>
                <button onClick={() => setShowModal(false)} className="btn btn-gold" style={{ width: '100%', padding: '14px' }}>Cerrar</button>
              </div>
            ) : (
              <>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '8px' }}>Agendar Cita</h2>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '32px' }}>
                  {[1,2,3].map(s => <div key={s} style={{ flex: 1, height: '3px', background: step >= s ? 'var(--gold)' : 'var(--border)', borderRadius: '2px', transition: 'background 0.3s' }} />)}
                </div>

                {step === 1 && (
                  <div>
                    <p style={{ color: 'var(--gold)', fontSize: '0.7rem', letterSpacing: '0.15em', marginBottom: '16px' }}>PASO 1 — ELIGE TU BARBERO</p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '24px' }}>
                      {barberos.map(b => (
                        <div key={b.id} onClick={() => setCita(p => ({...p, barbero: b.nombre}))} style={{ border: `2px solid ${cita.barbero === b.nombre ? 'var(--gold)' : 'var(--border)'}`, borderRadius: '6px', overflow: 'hidden', cursor: 'pointer', transition: 'border 0.2s', background: cita.barbero === b.nombre ? 'rgba(188,175,158,0.08)' : 'transparent' }}>
                          <img src={(b.imagen && b.imagen.startsWith('/uploads')) ? window.location.origin + b.imagen : (b.imagen || 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=300&q=80')} alt={b.nombre} style={{ width: '100%', height: '100px', objectFit: 'cover' }} />
                          <div style={{ padding: '10px', textAlign: 'center' }}>
                            <p style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 600 }}>{b.nombre}</p>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{b.especialidad}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p style={{ color: 'var(--gold)', fontSize: '0.7rem', letterSpacing: '0.15em', marginBottom: '12px' }}>SERVICIO</p>
                    <select value={cita.servicio} onChange={e => setCita(p => ({...p, servicio: e.target.value}))} className="form-input" style={{ marginBottom: '24px' }}>
                      <option value="">-- Selecciona un servicio --</option>
                      {servicios.map(s => <option key={s.id} value={s.nombre}>{s.nombre} — ₡{parseInt(s.precio).toLocaleString()}</option>)}
                    </select>
                    <button onClick={() => { if(cita.barbero && cita.servicio) setStep(2); }} className="btn btn-gold" style={{ width: '100%', padding: '14px', opacity: (!cita.barbero || !cita.servicio) ? 0.5 : 1 }}>Continuar →</button>
                  </div>
                )}

                {step === 2 && (() => {
                  const year = calendarMonth.getFullYear();
                  const month = calendarMonth.getMonth();
                  const firstDay = new Date(year, month, 1).getDay();
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  const monthNames = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
                  const today = new Date(); today.setHours(0,0,0,0);
                  const cells = [];
                  for (let i = 0; i < firstDay; i++) cells.push(null);
                  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
                  return (
                    <div>
                      <p style={{ color: 'var(--gold)', fontSize: '0.7rem', letterSpacing: '0.15em', marginBottom: '16px' }}>PASO 2 — FECHA Y HORARIO DISPONIBLE</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '16px' }}>Barbero: <strong style={{ color: '#fff' }}>{cita.barbero}</strong> · {cita.servicio}</p>
                      {/* Premium Calendar */}
                      <div style={{ background: '#0d0d0d', border: '1px solid var(--border)', borderRadius: '8px', padding: '16px', marginBottom: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <button onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth()-1,1))} style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--gold)', cursor: 'pointer', padding: '4px 10px', borderRadius: '4px' }}>‹</button>
                          <span style={{ color: '#fff', fontFamily: 'var(--font-serif)', fontSize: '1.1rem' }}>{monthNames[month]} {year}</span>
                          <button onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth()+1,1))} style={{ background: 'transparent', border: '1px solid var(--border)', color: 'var(--gold)', cursor: 'pointer', padding: '4px 10px', borderRadius: '4px' }}>›</button>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: '4px', textAlign: 'center' }}>
                          {['D','L','M','X','J','V','S'].map(d => <div key={d} style={{ color: 'var(--text-muted)', fontSize: '0.65rem', padding: '4px', fontWeight: 600 }}>{d}</div>)}
                          {cells.map((d, i) => {
                            if (!d) return <div key={`e${i}`}/>;
                            const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                            const dateObj = new Date(year, month, d);
                            const estado = diasOcupados[dateStr];
                            const isSelected = cita.fecha === dateStr;
                            const isPast = dateObj < today;
                            const isSunday = cerrarDomingos && dateObj.getDay() === 0;
                            const isFull = estado === 'lleno';
                            const isDisabled = isPast || isSunday || isFull;
                            return (
                              <div key={d} onClick={() => { if (!isDisabled) { setHorasDisponibles(null); setCita(p => ({...p, fecha: dateStr, hora: ''})); } }} style={{
                                padding: '8px 4px', borderRadius: '4px', cursor: isDisabled ? 'not-allowed' : 'pointer',
                                background: isSelected ? 'var(--gold)' : 'transparent',
                                color: isSelected ? '#000' : isPast || isSunday ? '#333' : isFull ? '#553' : '#fff',
                                border: `1px solid ${isSelected ? 'var(--gold)' : estado === 'disponible' ? 'rgba(188,175,158,0.3)' : 'transparent'}`,
                                fontWeight: isSelected ? 700 : 400,
                                fontSize: '0.85rem',
                                position: 'relative',
                                transition: 'all 0.15s',
                                opacity: isDisabled ? 0.35 : 1,
                              }} title={isSunday ? 'Cerrado' : isFull ? 'Sin disponibilidad' : isPast ? 'Fecha pasada' : 'Disponible'}>
                                {d}
                                {estado === 'disponible' && !isSelected && <div style={{ position: 'absolute', bottom: '2px', left: '50%', transform: 'translateX(-50%)', width: '4px', height: '4px', borderRadius: '50%', background: 'var(--gold)' }}/>}
                              </div>
                            );
                          })}
                        </div>
                        <div style={{ display: 'flex', gap: '16px', marginTop: '12px', justifyContent: 'center' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', color: 'var(--text-muted)' }}><span style={{ width:'8px',height:'8px',borderRadius:'50%',background:'var(--gold)',display:'inline-block' }}></span>Disponible</span>
                          <span style={{ fontSize: '0.65rem', color: '#444' }}>⬜ Sin espacio / Cerrado</span>
                        </div>
                      </div>

                      {/* Horas */}
                      {cita.fecha && (
                        <>
                          <p style={{ color: 'var(--gold)', fontSize: '0.7rem', letterSpacing: '0.12em', marginBottom: '12px' }}>HORARIOS DISPONIBLES PARA {cita.fecha}</p>
                          {horasDisponibles === null ? (
                            <div style={{ textAlign: 'center', padding: '16px', marginBottom: '24px' }}>
                              <p style={{ color: 'var(--text-muted)' }}>Cargando disponibilidad...</p>
                            </div>
                          ) : horasDisponibles.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '16px', background: 'rgba(244,67,54,0.1)', border: '1px solid #f44336', borderRadius: '4px', marginBottom: '24px' }}>
                              <p style={{ color: '#f44336' }}>No hay horarios disponibles para esta fecha.</p>
                            </div>
                          ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px', marginBottom: '24px' }}>
                              {horasDisponibles.map(h => (
                                <button key={h} onClick={() => setCita(p => ({...p, hora: h}))} style={{ padding: '10px', border: `1px solid ${cita.hora === h ? 'var(--gold)' : 'var(--border)'}`, background: cita.hora === h ? 'rgba(188,175,158,0.15)' : 'transparent', color: cita.hora === h ? 'var(--gold)' : '#fff', borderRadius: '4px', cursor: 'pointer', fontSize: '0.78rem', transition: 'all 0.2s' }}>{h}</button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                      <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={() => setStep(1)} className="btn btn-outline" style={{ flex: 1, padding: '14px' }}>← Atrás</button>
                        <button onClick={() => { if(cita.fecha && cita.hora) setStep(3); }} className="btn btn-gold" style={{ flex: 2, padding: '14px', opacity: (!cita.fecha || !cita.hora) ? 0.5 : 1 }}>Continuar →</button>
                      </div>
                    </div>
                  );
                })()}



                {step === 3 && (
                  <div>
                    <p style={{ color: 'var(--gold)', fontSize: '0.7rem', letterSpacing: '0.15em', marginBottom: '16px' }}>PASO 3 — TUS DATOS</p>
                    <div style={{ background: 'rgba(188,175,158,0.05)', border: '1px solid var(--border)', borderRadius: '4px', padding: '16px', marginBottom: '20px', fontSize: '0.85rem' }}>
                      <p style={{ color: 'var(--text-muted)' }}>Barbero: <strong style={{ color: '#fff' }}>{cita.barbero}</strong></p>
                      <p style={{ color: 'var(--text-muted)' }}>Servicio: <strong style={{ color: 'var(--gold)' }}>{cita.servicio}</strong></p>
                      <p style={{ color: 'var(--text-muted)' }}>Fecha: <strong style={{ color: '#fff' }}>{cita.fecha} a las {cita.hora}</strong></p>
                    </div>
                    <input type="text" placeholder="Tu nombre completo" value={cita.nombre} onChange={e => setCita(p => ({...p, nombre: e.target.value}))} className="form-input" style={{ marginBottom: '16px' }} />
                    <input type="tel" placeholder="Tu número de WhatsApp" value={cita.telefono} onChange={e => setCita(p => ({...p, telefono: e.target.value}))} className="form-input" style={{ marginBottom: '24px' }} />
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button onClick={() => setStep(2)} className="btn btn-outline" style={{ flex: 1, padding: '14px' }}>← Atrás</button>
                      <button onClick={() => { if(cita.nombre && cita.telefono) confirmarCita(); }} className="btn btn-gold" style={{ flex: 2, padding: '14px', opacity: (!cita.nombre || !cita.telefono) ? 0.5 : 1 }}>✓ Confirmar Cita</button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-inner" style={{ justifyContent: 'center' }}>
          <a href="/" className="navbar-logo-premium">Don <span>Cornejo</span></a>
        </div>
      </nav>

      {/* Hero - carga dinámicamente video o imagen desde el servidor */}
      <section className="hero">
        <div className="hero-bg" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100vh', zIndex: 0, background: '#000' }}>
          {heroMedia && (heroMedia.endsWith('.mp4') || heroMedia.endsWith('.webm')) ? (
            <video onCanPlay={() => setVideoLoaded(true)} key={heroMedia} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', background: '#000' }}>
              <source src={heroMedia} type="video/mp4" />
            </video>
          ) : (
            <img
              src={heroMedia || 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=1920&q=80'}
              alt="Barbería Don Cornejo"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          )}
          <div className="hero-overlay" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(15,12,10,0.85) 0%, rgba(15,12,10,0.3) 50%, rgba(15,12,10,0.85) 100%)', opacity: heroMedia && (heroMedia.endsWith('.mp4') || heroMedia.endsWith('.webm')) ? (videoLoaded ? 1 : 0) : 1, transition: 'opacity 0.6s ease-in-out' }}></div>
        </div>
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div className="hero-content animate-fade-in-delayed">
            <h1 className="display-xl">
              {textos.heroTitulo.split('\n').map((line, i, arr) => (
                <React.Fragment key={i}>
                  {i === arr.length - 1 && arr.length > 1 ? <em style={{fontStyle: 'italic', color: 'var(--gold)'}}>{line}</em> : line}
                  {i < arr.length - 1 && <br />}
                </React.Fragment>
              ))}
            </h1>
            <p className="hero-sub">{textos.heroTexto}</p>
            <div style={{ display: 'flex', gap: '16px' }}>
              <button onClick={() => openModal()} className="btn btn-gold">Reservar Cita</button>
              <a href="#cortes" className="btn btn-outline">Ver Servicios</a>
            </div>
          </div>
        </div>
      </section>

      {/* Sobre Nosotros */}
      <section id="nosotros" style={{ position: 'relative', zIndex: 2, padding: '120px 0', background: 'var(--bg)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <span className="eyebrow">Conócenos</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '4rem', fontWeight: 300, color: '#fff' }}>
              Sobre <em style={{ fontStyle: 'italic', color: 'var(--gold)' }}>Nosotros</em>
            </h2>
            <div className="gold-line"></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', alignItems: 'center' }}>
            <div style={{ width: '100%', aspectRatio: '4/5', borderRadius: '4px', border: '1px solid var(--border)', overflow: 'hidden' }}>
              <img
                src="https://images.unsplash.com/photo-1621607512022-6aecc4fed814?w=800&q=80"
                alt="Interior Barbería Don Cornejo"
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(15%)' }}
              />
            </div>
            <div>
              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', fontWeight: 300, color: '#fff', lineHeight: '1.2', marginBottom: '24px' }}>
                {textos.nosotrosTitulo.split('\n').map((line, i, arr) => (
                  <React.Fragment key={i}>
                    {i === arr.length - 1 && arr.length > 1 ? <em style={{ fontStyle: 'italic', color: 'var(--gold)' }}>{line}</em> : line}
                    {i < arr.length - 1 && <br />}
                  </React.Fragment>
                ))}
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '1rem', lineHeight: '1.8', marginBottom: '24px', whiteSpace: 'pre-wrap' }}>
                {textos.nosotrosTexto}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Top de Cortes (Flip Cards) */}
      <section id="cortes" style={{ position: 'relative', zIndex: 2, padding: '120px 0', background: 'var(--bg-2)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <span className="eyebrow">Lo Más Pedido</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '3rem', fontWeight: 300, color: '#fff' }}>
              Nuestro Top de<br />
              <em style={{ fontStyle: 'italic', color: 'var(--gold)' }}>Servicios Premium</em>
            </h2>
            <div className="gold-line"></div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Toca la imagen para ver qué incluye cada servicio.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px' }}>
            {(verTodosServicios ? servicios : servicios.slice(0, 4)).map(corte => (
              <div key={corte.id} className="flip-card">
                <div className="flip-card-inner">
                  <div className="flip-card-front">
                    <img src={(corte.imagen && corte.imagen.startsWith('/uploads')) ? window.location.origin + corte.imagen : (corte.imagen || 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=600&q=80')} alt={corte.nombre} />
                    <div className="flip-card-front-title">{corte.nombre} <br/><span style={{fontSize: '1rem', color: 'var(--gold)'}}>₡{corte.precio}</span></div>
                  </div>
                  <div className="flip-card-back">
                    <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', color: 'var(--gold)', marginBottom: '10px' }}>{corte.nombre}</h3>
                    <div style={{ color: '#fff', fontSize: '1.2rem', marginBottom: '20px', fontWeight: 'bold' }}>₡{corte.precio}</div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, textAlign: 'left', width: '100%' }}>
                      {(corte.descripcion || 'Servicio Profesional\nExcelente atención').split('\n').map((d, i) => (
                        <li key={i} style={{ padding: '6px 0', borderBottom: '1px solid rgba(188,175,158,0.2)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: 'var(--gold)' }}>◆</span> {d}
                        </li>
                      ))}
                    </ul>
                    <button onClick={() => openModal(corte.nombre)} className="btn btn-outline" style={{ marginTop: '20px', width: '100%' }}>Reservar</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {servicios.length > 4 && (
            <div style={{ textAlign: 'center', marginTop: '50px' }}>
              <button onClick={() => setVerTodosServicios(v => !v)} className="btn btn-outline" style={{ padding: '14px 40px', fontSize: '0.9rem', letterSpacing: '0.1em' }}>
                {verTodosServicios ? 'Ver menos' : `Ver todo el menú (${servicios.length} servicios)`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Equipo - con imágenes reales de barberías */}
      <section id="equipo" style={{ position: 'relative', zIndex: 2, padding: '120px 0', background: 'var(--bg)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <span className="eyebrow">Nuestro Equipo</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '3rem', fontWeight: 300, color: '#fff' }}>
              Los artistas detrás<br />
              <em style={{ fontStyle: 'italic', color: 'var(--gold)' }}>de tu estilo.</em>
            </h2>
            <div className="gold-line"></div>
          </div>
          {['Vargas Araya', 'Lourdes', 'Sabanilla'].map(sede => {
            const barberosSede = barberos.filter(b => (b.sede || 'Vargas Araya') === sede);
            if(barberosSede.length === 0) return null;
            return (
              <div key={sede} style={{ marginBottom: '60px' }}>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: 'var(--gold)', marginBottom: '30px', textAlign: 'center', borderBottom: '1px solid rgba(188,175,158,0.2)', paddingBottom: '15px' }}>
                  Sede {sede}
                </h3>
                <div className="team-grid">
                  {barberosSede.map(b => (
                    <div key={b.id} className="team-card" onClick={() => openModal()} style={{ cursor: 'pointer' }}>
                      {b.video ? (
                        <video key={b.video} autoPlay loop muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }}>
                          <source src={b.video} type="video/mp4" />
                        </video>
                      ) : (
                        <img
                          src={(b.imagen && b.imagen.startsWith('/uploads')) ? window.location.origin + b.imagen : (b.imagen || 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&q=80')}
                          alt={b.nombre}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      )}
                      <div className="team-info">
                        <h3 className="team-name">{b.nombre}</h3>
                        <p className="team-role" style={{ marginBottom: 0 }}>{b.especialidad}</p>
                        {b.descripcion && <p className="team-desc">{b.descripcion}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Boutique */}
      <section id="boutique" style={{ position: 'relative', zIndex: 2, padding: '120px 0', background: 'var(--bg-2)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <span className="eyebrow">Productos Exclusivos</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '3rem', fontWeight: 300, color: '#fff' }}>
              Nuestra <em style={{ fontStyle: 'italic', color: 'var(--gold)' }}>Boutique</em>
            </h2>
            <div className="gold-line"></div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '40px' }}>
            {(boutique && boutique.length > 0 ? boutique : [
              { id: 'b1', nombre: 'Pomada Premium', precio: '12500', descripcion: 'Fijación fuerte con acabado mate.', imagen: '' },
              { id: 'b2', nombre: 'Aceite para Barba', precio: '8500', descripcion: 'Hidrata y suaviza la barba, con aroma a roble.', imagen: '' }
            ]).slice(0, verTodaBoutique ? undefined : 4).map(p => (
              <div key={p.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <div style={{ width: '100%', height: '280px', background: '#111' }}>
                  <img src={(p.imagen && p.imagen.startsWith('/uploads')) ? window.location.origin + p.imagen : (p.imagen || 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=600&q=80')} alt={p.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', color: '#fff', marginBottom: '8px' }}>{p.nombre}</h3>
                  <div style={{ color: 'var(--gold)', fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '16px' }}>₡{p.precio}</div>
                  <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', lineHeight: '1.6', flex: 1, whiteSpace: 'pre-wrap' }}>{p.descripcion}</p>
                  <button onClick={() => window.open(`https://wa.me/${(textos.contactoTelefono || '50688888888').replace(/\D/g,'')}?text=Hola,%20me%20interesa%20comprar%20el%20producto:%20${encodeURIComponent(p.nombre)}`, '_blank')} className="btn btn-outline" style={{ marginTop: '20px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    Comprar por WhatsApp
                  </button>
                </div>
              </div>
            ))}
          </div>
          {(boutique && boutique.length > 4) && (
            <div style={{ textAlign: 'center', marginTop: '50px' }}>
              <button onClick={() => setVerTodaBoutique(v => !v)} className="btn btn-outline" style={{ padding: '14px 40px', fontSize: '0.9rem', letterSpacing: '0.1em' }}>
                {verTodaBoutique ? 'Ver menos' : `Ver toda la boutique (${boutique.length} productos)`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Reseñas Reales */}
      <section id="resenas" style={{ position: 'relative', zIndex: 2, padding: '120px 0', background: 'var(--bg-2)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <span className="eyebrow">Lo que dicen</span>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '3rem', fontWeight: 300, color: '#fff' }}>
              Nuestros <em style={{ fontStyle: 'italic', color: 'var(--gold)' }}>Clientes</em>
            </h2>
            <div className="gold-line"></div>
          </div>
          
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <button onClick={() => setShowResenaModal(true)} className="btn btn-outline" style={{ padding: '12px 30px' }}>✎ Escribir una reseña</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px' }}>
            {(resenas.length > 0 ? resenas : [
              { n: 'Mauricio S.', t: 'El nivel de detalle en el corte es de otro mundo. El mejor fade que me han hecho, y el whisky de cortesía le da un toque muy top.', s: 5 },
              { n: 'Felipe A.', t: 'Ambiente increíble. Desde que entras te das cuenta que es un club exclusivo. Carlos es un maestro con la tijera.', s: 5 },
              { n: 'Luis M.', t: 'Excelente servicio. El ritual de barba con toallas calientes es una experiencia relajante que todos deberían probar.', s: 5 }
            ]).slice(0, 6).map((r, i) => (
              <div key={i} style={{ background: 'var(--surface)', border: '1px solid var(--border)', padding: '32px', borderRadius: '8px', position: 'relative' }}>
                <div style={{ color: 'var(--gold)', fontSize: '3rem', fontFamily: 'var(--font-serif)', position: 'absolute', top: '10px', right: '20px', opacity: 0.2 }}>"</div>
                <div style={{ display: 'flex', gap: '4px', marginBottom: '16px' }}>
                  {[...Array(r.s)].map((_,j) => <span key={j} style={{ color: 'var(--gold)' }}>★</span>)}
                </div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.95rem', fontStyle: 'italic', marginBottom: '24px', lineHeight: 1.8 }}>"{r.t}"</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gold)', fontWeight: 600 }}>{r.n[0]}</div>
                  <p style={{ color: '#fff', fontSize: '0.9rem', fontWeight: 600 }}>{r.n}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ position: 'relative', zIndex: 2, background: '#0a0a0a', padding: '80px 0 40px', borderTop: '1px solid var(--border)' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '40px', marginBottom: '60px' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: '#fff', marginBottom: '16px' }}>
              Don <span style={{ color: 'var(--gold)' }}>Cornejo</span>
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.6', marginBottom: '20px' }}>
              La excelencia no es un acto, es un hábito. Elevamos tu estilo con servicios profesionales de primera calidad.
            </p>
            <div style={{ padding: '15px', background: 'var(--surface)', border: '1px solid var(--gold)', borderRadius: '4px', display: 'inline-block' }}>
              <p style={{ color: 'var(--gold)', fontSize: '0.8rem', letterSpacing: '0.1em', marginBottom: '4px', fontWeight: 'bold' }}>PAGO DISPONIBLE POR</p>
              <p style={{ color: '#fff', fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#00e676' }}>📱</span> SINPE Móvil
              </p>
            </div>
          </div>
          <div>
            <h4 style={{ color: '#fff', fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginBottom: '20px' }}>Empresa</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li style={{ marginBottom: '10px' }}><a href="#" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textDecoration: 'none' }}>Inicio</a></li>
              <li style={{ marginBottom: '10px' }}><a href="#boutique" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textDecoration: 'none' }}>Tienda / Boutique</a></li>
              <li style={{ marginBottom: '10px' }}><a href="#cortes" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textDecoration: 'none' }}>Ver Servicios</a></li>
              <li style={{ marginBottom: '10px' }}><a href="#resenas" style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textDecoration: 'none' }}>Reseñas</a></li>
            </ul>
          </div>
          <div>
            <h4 style={{ color: '#fff', fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginBottom: '20px' }}>Contacto</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              <li style={{ marginBottom: '15px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {textos.contactoDireccion}
              </li>
              <li style={{ marginBottom: '15px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {textos.contactoTelefono}
              </li>
              <li style={{ marginBottom: '15px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {textos.contactoEmail}
              </li>
              <li style={{ marginBottom: '15px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {textos.contactoHorario}
              </li>
            </ul>
          </div>
          <div>
            <h4 style={{ color: '#fff', fontFamily: 'var(--font-serif)', fontSize: '1.2rem', marginBottom: '20px' }}>Nuestras Sedes</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {['Sede Sabanilla', 'Sede Lourdes', 'Sede Vargas Araya'].map(s => (
                <li key={s} style={{ marginBottom: '12px', color: 'var(--gold)', fontSize: '0.9rem', fontWeight: 500 }}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
        <div style={{ textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '30px' }}>
          <p
            onDoubleClick={() => window.location.href = '/login'}
            style={{ color: 'var(--text-muted)', fontSize: '0.8rem', letterSpacing: '0.1em', cursor: 'default', userSelect: 'none' }}
          >
            Don Cornejo | Todos los derechos reservados © 2026
          </p>
        </div>
      </footer>

      {/* Botón flotante WhatsApp Bot */}
      <div style={{ position: 'fixed', bottom: '30px', right: '30px', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
        {showWAMenu && (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px', marginBottom: '16px', width: '250px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', animation: 'fadeIn 0.3s' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h4 style={{ color: 'var(--gold)', margin: 0, fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>Asistente Virtual</h4>
              <X size={18} color="var(--text-muted)" style={{ cursor: 'pointer' }} onClick={() => setShowWAMenu(false)} />
            </div>
            <p style={{ color: 'var(--text-light)', fontSize: '0.85rem', marginBottom: '16px', lineHeight: '1.4' }}>¡Hola! Soy el asistente virtual de Don Cornejo. ¿En qué te puedo ayudar?</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a href="#cortes" onClick={() => setShowWAMenu(false)} style={{ background: 'rgba(255,255,255,0.05)', color: '#fff', padding: '10px', borderRadius: '6px', textDecoration: 'none', fontSize: '0.85rem', textAlign: 'center', border: '1px solid var(--border)' }}>✂️ Ver menú de servicios</a>
              <button onClick={() => { setShowWAMenu(false); openModal(); }} style={{ background: 'var(--gold)', color: '#000', padding: '10px', borderRadius: '6px', border: 'none', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 'bold' }}>📅 Reservar en la web</button>
              <button onClick={() => window.open(`https://wa.me/${(textos.contactoTelefono || '50688888888').replace(/\D/g,'')}?text=Hola,%20me%20gustar%C3%ADa%20agendar%20una%20cita.`, '_blank')} style={{ background: '#25D366', color: '#fff', padding: '10px', borderRadius: '6px', border: 'none', fontSize: '0.85rem', cursor: 'pointer', fontWeight: 'bold', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}>
                <MessageCircle size={16} /> Hablar con el Bot en WA
              </button>
            </div>
          </div>
        )}
        <button onClick={() => setShowWAMenu(!showWAMenu)} style={{ width: '60px', height: '60px', borderRadius: '50%', background: '#25D366', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 5px 15px rgba(37,211,102,0.4)', transition: 'transform 0.3s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.1)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
          {showWAMenu ? <X size={28} /> : (
            <svg viewBox="0 0 32 32" width="36" height="36" fill="white">
              <path d="M16 2a13 13 0 0 0-11 19.8l-1.9 5.8 6-1.9A13 13 0 1 0 16 2zm0 24a11 11 0 0 1-5.6-1.5l-4 1.3 1.3-3.8A11 11 0 1 1 16 26zm6-8c-.3-.2-2-.9-2.2-1-.3-.1-.4-.2-.6.1-.2.3-.9 1-1 1.3-.2.2-.4.3-.7.1-.3-.2-1.4-.5-2.6-1.6-1-1-1.6-2-1.8-2.3-.2-.3 0-.5.2-.6.2-.2.3-.3.5-.5.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5-.1-.2-1-2.5-1.4-3.4-.3-.9-.7-.8-1-.8h-.8c-.3 0-.8.1-1.2.6-.4.5-1.6 1.5-1.6 3.7s1.6 4.3 1.8 4.6c.2.3 3.1 4.8 7.6 6.7.7.3 1.4.5 2 .7 1 .3 1.8.3 2.5.2 1-.2 2-.9 2.3-1.8.3-1 .3-1.8.2-2-.2-.2-.6-.3-.9-.5z"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
