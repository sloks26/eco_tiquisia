import React, { useState, useEffect } from 'react';
import { API } from '../api';
import { Plus, Trash2, Edit3 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Calendar as CalendarIcon, Users, Settings, LogOut, Scissors, Video, TrendingUp, Lock, LayoutGrid, List, CheckCircle, PieChart, Star, Image as ImageIcon, X, MessageCircle } from 'lucide-react';
import Servicios from '../components/Servicios';
import Accesos from '../components/Accesos';
import Configuracion from '../components/Configuracion';
import ContenidoWeb from '../components/ContenidoWeb';
import Boutique from '../components/Boutique';

// chartData viene del backend (ver estado metricas)

const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) return <div style={{padding: '50px', color: 'red'}}><h1>Error Crash!</h1><pre>{this.state.error.toString()}</pre></div>;
    return this.props.children;
  }
}

export default function AdminDashboardWrapper() {
  return <ErrorBoundary><AdminDashboard /></ErrorBoundary>;
}

function AdminDashboard() {
  const currentUser = JSON.parse(localStorage.getItem('doncornejo_user') || '{"role":"admin", "nombre":"admin"}');
  const [activeTab, setActiveTab] = useState(currentUser.role === 'admin' ? 'dashboard' : 'agenda');
  const [agendaView, setAgendaView] = useState('lista');
  const [agendaFilter, setAgendaFilter] = useState('todas');
  const [calendarViewMode, setCalendarViewMode] = useState('mes');
  const [monthOffset, setMonthOffset] = useState(0);
  const [citas, setCitas] = useState([]);
  const [metricas, setMetricas] = useState(null);
  const [nuevaCita, setNuevaCita] = useState({ cliente: '', servicio: '', barbero: '', fecha: '', hora: '', estado: 'Agendada' });
  const [serviciosAll, setServiciosAll] = useState([]);
  const [barberosAll, setBarberosAll] = useState([]);
  const [resenas, setResenas] = useState([]);
  const [toast, setToast] = useState(null);
  const [showCitaModal, setShowCitaModal] = useState(false);
  const [resenaFilter, setResenaFilter] = useState('todas');
  const [botStatus, setBotStatus] = useState('');
  const [botQr, setBotQr] = useState('');
  const [adminBg, setAdminBg] = useState(null);

  const loadData = () => {
    fetch(`${API}/api/citas`).then(r => r.json()).then(data => {
      const sorted = [...data].sort((a,b) => {
        const parseD = (str) => {
          if (!str) return 0;
          const p = str.split(' ');
          let [h, m] = (p[1] || '00:00').split(':').map(Number);
          if (p[2] === 'PM' && h !== 12) h += 12;
          if (p[2] === 'AM' && h === 12) h = 0;
          return new Date(p[0] + 'T' + h.toString().padStart(2,'0') + ':' + (m||0).toString().padStart(2,'0') + ':00').getTime();
        };
        return parseD(a.fecha) - parseD(b.fecha);
      });
      setCitas(sorted);
    }).catch(() => {});
    fetch(`${API}/api/metricas`).then(r => r.json()).then(setMetricas).catch(() => {});
  };

  useEffect(() => {
    fetch(`${API}/api/config`).then(r => r.json()).then(d => setAdminBg(d.admin_bg_file)).catch(() => {});
    fetch(`${API}/api/servicios`).then(r => r.json()).then(setServiciosAll).catch(() => {});
    fetch(`${API}/api/barberos`).then(r => r.json()).then(data => {
      const sedeOrder = { 'Vargas Araya': 1, 'Lourdes': 2, 'Sabanilla': 3 };
      setBarberosAll(data.sort((a,b) => {
        const oA = sedeOrder[a.sede] || 99;
        const oB = sedeOrder[b.sede] || 99;
        if (oA !== oB) return oA - oB;
        return a.nombre.localeCompare(b.nombre);
      }));
    }).catch(() => {});
    fetch(`${API}/api/resenas`).then(r => r.json()).then(setResenas).catch(() => {});
    
    // Carga inicial de datos dinámicos
    loadData();
    
    // Polling cada 15 segundos para auto-refrescar las citas
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let interval;
    if (activeTab === 'dashboard') {
      const checkBotStatus = () => {
        fetch(`${API}/api/bot/status`).then(r => r.json()).then(data => {
          setBotStatus(data.status);
          setBotQr(data.qr);
        }).catch(() => {});
      };
      checkBotStatus();
      interval = setInterval(checkBotStatus, 3000);
    }
    return () => clearInterval(interval);
  }, [activeTab]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const eliminarCita = async (id) => {
    await fetch(`${API}/api/citas/${id}`, { method: 'DELETE' });
    setCitas(prev => prev.filter(c => c.id !== id));
    showToast('Cita eliminada correctamente');
  };

  const guardarNuevaCita = async () => {
    if (!nuevaCita.cliente || !nuevaCita.barbero || !nuevaCita.servicio || !nuevaCita.fecha) {
      return showToast('Completa todos los campos');
    }
    let horaFormat = nuevaCita.hora;
    if (horaFormat) {
      let [h, m] = horaFormat.split(':');
      let hh = parseInt(h, 10);
      const ampm = hh >= 12 ? 'PM' : 'AM';
      hh = hh % 12 || 12;
      horaFormat = `${hh.toString().padStart(2, '0')}:${m} ${ampm}`;
    }
    const payload = { ...nuevaCita, fecha: `${nuevaCita.fecha} ${horaFormat}` };
    const r = await fetch(`${API}/api/citas`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await r.json();
    setCitas(prev => [...prev, data]);
    setShowCitaModal(false);
    setNuevaCita({ cliente: '', servicio: '', barbero: '', fecha: '', hora: '', estado: 'Agendada' });
    showToast('Cita agendada correctamente');
  };

  const aprobarResena = async (id) => {
    await fetch(`${API}/api/resenas/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estado: 'Aprobada' }) });
    setResenas(prev => prev.map(r => String(r.id) === String(id) ? { ...r, estado: 'Aprobada' } : r));
    showToast('Reseña aprobada');
  };

  const eliminarResena = async (id) => {
    await fetch(`${API}/api/resenas/${id}`, { method: 'DELETE' });
    setResenas(prev => prev.filter(r => String(r.id) !== String(id)));
    showToast('Reseña eliminada');
  };

  const getMonthText = () => {
    let m = new Date().getMonth() + monthOffset;
    let y = new Date().getFullYear();
    while (m > 11) { m -= 12; y++; }
    while (m < 0) { m += 12; y--; }
    return `${months[m]} ${y}`;
  };

  const NavBtn = ({ tab, Icon, label }) => (
    <button onClick={() => setActiveTab(tab)} className="btn" style={{
      display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: '10px', padding: '12px 20px',
      background: activeTab === tab ? 'rgba(188,175,158,0.1)' : 'transparent',
      color: activeTab === tab ? 'var(--gold)' : 'var(--text-light)',
      border: activeTab === tab ? '1px solid rgba(188,175,158,0.3)' : '1px solid transparent',
      transition: 'all 0.2s', width: '100%', fontSize: '0.9rem'
    }}>
      <Icon size={17}/> {label}
    </button>
  );

  const citasFiltradas = agendaFilter === 'pendientes' ? [] : agendaFilter === 'para_hoy' ? citas.filter(c => c.fecha?.includes('Hoy')) : citas;

  return (
    <div className="admin-dashboard-layout">
      
      <div style={{ display: 'flex', width: '100%', flexDirection: 'inherit', position: 'relative', zIndex: 1 }}>
        {toast && (
          <div style={{ position: 'fixed', top: '20px', right: '20px', background: '#00e676', color: '#000', padding: '14px 24px', borderRadius: '4px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', zIndex: 9999, boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
            <CheckCircle size={18}/> {toast}
          </div>
        )}

      {/* Modal Nueva Cita */}
      {showCitaModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 9998, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: '#111', border: '1px solid var(--border)', borderRadius: '8px', width: '100%', maxWidth: '500px', padding: '40px', position: 'relative' }}>
            <button onClick={() => setShowCitaModal(false)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '1.5rem', lineHeight: 1 }}>✕</button>
            <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '28px' }}>Nueva Cita</h3>

            <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.12em', marginBottom: '8px' }}>CLIENTE</label>
            <input value={nuevaCita.cliente} onChange={e => setNuevaCita(p => ({...p, cliente: e.target.value}))} placeholder="Nombre del cliente" style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', borderRadius: '4px', outline: 'none', marginBottom: '16px', fontSize: '0.95rem' }} />

            <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.12em', marginBottom: '8px' }}>BARBERO</label>
            <select value={nuevaCita.barbero} onChange={e => setNuevaCita(p => ({...p, barbero: e.target.value}))} style={{ width: '100%', background: '#1a1a1a', border: '1px solid var(--border)', color: '#fff', padding: '12px', borderRadius: '4px', outline: 'none', marginBottom: '16px' }}>
              <option value="">-- Selecciona barbero --</option>
              {barberosAll.map(b => <option key={b.id} value={b.nombre}>{b.nombre}</option>)}
            </select>

            <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.12em', marginBottom: '8px' }}>SERVICIO</label>
            <select value={nuevaCita.servicio} onChange={e => setNuevaCita(p => ({...p, servicio: e.target.value}))} style={{ width: '100%', background: '#1a1a1a', border: '1px solid var(--border)', color: '#fff', padding: '12px', borderRadius: '4px', outline: 'none', marginBottom: '16px' }}>
              <option value="">-- Selecciona servicio --</option>
              {serviciosAll.map(s => <option key={s.id} value={s.nombre}>{s.nombre} — ₡{parseInt(s.precio||0).toLocaleString()}</option>)}
            </select>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.12em', marginBottom: '8px' }}>FECHA</label>
                <input type="date" value={nuevaCita.fecha} onChange={e => setNuevaCita(p => ({...p, fecha: e.target.value}))} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', borderRadius: '4px', outline: 'none' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.12em', marginBottom: '8px' }}>HORA</label>
                <input type="time" value={nuevaCita.hora} onChange={e => setNuevaCita(p => ({...p, hora: e.target.value}))} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', borderRadius: '4px', outline: 'none' }} />
              </div>
            </div>

            <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.12em', marginBottom: '8px' }}>ESTADO</label>
            <select value={nuevaCita.estado} onChange={e => setNuevaCita(p => ({...p, estado: e.target.value}))} style={{ width: '100%', background: '#1a1a1a', border: '1px solid var(--border)', color: '#fff', padding: '12px', borderRadius: '4px', outline: 'none', marginBottom: '28px' }}>
              <option>Agendada</option>
              <option>Confirmada</option>
              <option>Pendiente</option>
            </select>

            <button onClick={guardarNuevaCita} className="btn btn-gold" style={{ width: '100%', padding: '14px', fontSize: '0.9rem' }}>✓ Guardar Cita</button>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div style={{ textAlign: 'center', marginBottom: '2.5rem', padding: '0 0 1.5rem', borderBottom: '1px solid var(--border)' }}>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.6rem', color: '#fff', fontWeight: 400, lineHeight: 1 }}>DON CORNEJO</h1>
          <p style={{ color: 'var(--gold)', fontSize: '0.6rem', letterSpacing: '0.25em', marginTop: '6px' }}>PANEL ADMINISTRATIVO</p>
        </div>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {[
            { id: 'dashboard', icon: PieChart, label: 'Panel Principal', adminOnly: true },
            { id: 'agenda', icon: CalendarIcon, label: 'Agenda de Citas', adminOnly: false },
            { id: 'barberos', icon: Users, label: 'Gestión Barberos', adminOnly: true },
            { id: 'servicios', icon: Scissors, label: 'Servicios y Precios', adminOnly: true },
            { id: 'resenas', icon: Star, label: 'Reseñas Clientes', adminOnly: true },
            { id: 'boutique', icon: PieChart, label: 'Boutique', adminOnly: true },
            { id: 'contenido', icon: ImageIcon, label: 'Contenido Web', adminOnly: true },
            { id: 'accesos', icon: Lock, label: 'Accesos y Roles', adminOnly: true },
            { id: 'config', icon: Settings, label: 'Configuración', adminOnly: true }
          ].filter(t => currentUser.role === 'admin' || !t.adminOnly).map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', background: activeTab === tab.id ? 'rgba(188,175,158,0.1)' : 'transparent', color: activeTab === tab.id ? 'var(--gold)' : '#888', border: 'none', cursor: 'pointer', borderRadius: '4px' }}>
              <tab.icon size={18}/> {tab.label}
            </button>
          ))}
        </nav>
        <button onClick={() => { localStorage.removeItem('doncornejo_user'); window.location.href = '/'; }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', border: '1px solid #4a1515', background: 'transparent', color: '#e57373', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', marginTop: '1rem' }}>
          <LogOut size={16}/> Cerrar Sesión
        </button>
      </aside>

      {/* MAIN */}
      <main className="admin-main">
        <header style={{ marginBottom: '2.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.2rem', fontWeight: 300, color: '#fff' }}>
            { activeTab === 'dashboard' && 'Rendimiento del Negocio' }
            { activeTab === 'agenda' && 'Agenda de Citas' }
            { activeTab === 'barberos' && 'Gestión de Barberos' }
            { activeTab === 'servicios' && 'Servicios & Precios' }
            { activeTab === 'resenas' && 'Reseñas de Clientes' }
            { activeTab === 'boutique' && 'Boutique' }
            { activeTab === 'contenido' && 'Contenido Web' }
            { activeTab === 'accesos' && 'Control de Accesos' }
            { activeTab === 'config' && 'Configuración General' }
          </h2>
        </header>

        {/* RESEÑAS */}
        {activeTab === 'resenas' && (
          <div className="animate-fade-in">
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', color: '#fff', marginBottom: '24px' }}>Reseñas de Clientes</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
              {resenas.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No hay reseñas aún.</p>
              ) : resenas.map(r => (
                <div key={r.id} style={{ background: '#141414', border: '1px solid var(--border)', borderRadius: '8px', padding: '24px', position: 'relative' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <h3 style={{ color: '#fff', fontSize: '1.1rem' }}>{r.n}</h3>
                    <span style={{ fontSize: '0.8rem', padding: '4px 8px', borderRadius: '4px', background: r.estado === 'Aprobada' ? 'rgba(0,230,118,0.1)' : 'rgba(255,193,7,0.1)', color: r.estado === 'Aprobada' ? '#00e676' : '#ffc107' }}>
                      {r.estado}
                    </span>
                  </div>
                  <div style={{ color: 'var(--gold)', marginBottom: '12px' }}>
                    {[...Array(r.s)].map((_, j) => <span key={j}>★</span>)}
                  </div>
                  <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '24px', fontStyle: 'italic' }}>"{r.t}"</p>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {r.estado !== 'Aprobada' && (
                      <button onClick={() => aprobarResena(r.id)} className="btn btn-gold" style={{ padding: '8px 16px', flex: 1 }}>Aprobar</button>
                    )}
                    <button onClick={() => eliminarResena(r.id)} className="btn btn-outline" style={{ padding: '8px 16px', flex: 1, borderColor: '#f44336', color: '#f44336' }}>Eliminar</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="animate-fade-in">
            {/* ESTADO DEL BOT WA */}
            <div style={{ background: 'linear-gradient(135deg, #1a1a1a 0%, #141414 100%)', border: '1px solid var(--border)', borderRadius: '8px', padding: '24px', marginBottom: '2.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', color: '#fff', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MessageCircle size={20} color="#25D366" /> Asistente de IA WhatsApp
                </h3>
                {botStatus === 'CONNECTED' ? (
                  <p style={{ color: '#00e676', fontSize: '0.9rem', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle size={14}/> Conectado y atendiendo clientes</p>
                ) : botStatus === 'QR' ? (
                  <p style={{ color: 'var(--gold)', fontSize: '0.9rem', margin: 0 }}>Escanea el código QR para vincular el bot con tu WhatsApp.</p>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>Estado: {botStatus || 'INICIANDO...'}</p>
                )}
              </div>
              {botStatus === 'QR' && botQr && (
                <div style={{ background: '#fff', padding: '8px', borderRadius: '8px' }}>
                  <img src={botQr} alt="WhatsApp QR Code" style={{ width: '120px', height: '120px' }} />
                </div>
              )}
            </div>

            <div className="metrics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
              {[
                {
                  label: 'Hoy (Ingresos y Citas)',
                  value: metricas ? `₡${(metricas.ingresosHoy||0).toLocaleString()}` : '—',
                  sub: metricas ? `${metricas.citasHoy||0} citas hoy` : '...'
                },
                {
                  label: 'Esta Semana',
                  value: metricas ? `₡${(metricas.ingresosSemana||0).toLocaleString()}` : '—',
                  sub: metricas ? `${metricas.citasSemana||0} citas esta semana` : '...'
                },
                {
                  label: 'Este Mes',
                  value: metricas ? `₡${(metricas.ingresosMes||0).toLocaleString()}` : '—',
                  sub: metricas ? `${metricas.citasMes||0} citas este mes` : '...'
                },
                {
                  label: 'Barbero Top / Servicio Top',
                  value: metricas?.barberoPop?.nombre || '—',
                  sub: metricas?.servicioPop ? `${metricas.servicioPop.nombre}` : ''
                }
              ].map((m, i) => (
                <div key={i} style={{
                  background: 'linear-gradient(135deg, #1a1a1a 0%, #141414 100%)',
                  border: '1px solid var(--border)', borderRadius: '8px', padding: '28px',
                  position: 'relative', overflow: 'hidden'
                }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '3px', height: '100%', background: 'var(--gold)', opacity: 0.6 }} />
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.65rem', letterSpacing: '0.15em', marginBottom: '14px' }}>{m.label.toUpperCase()}</p>
                  <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '8px', lineHeight: 1 }}>{m.value}</p>
                  <p style={{ color: 'var(--gold)', fontSize: '0.78rem' }}>{m.sub}</p>
                </div>
              ))}
            </div>

            {/* Gráficas */}
            <div className="charts-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
              <div style={{ background: '#221f1c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '28px', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
                <p style={{ color: '#fff', fontSize: '1.2rem', marginBottom: '24px', fontFamily: 'var(--font-serif)' }}>Ingresos</p>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={metricas?.grafica || []}>
                    <defs>
                      <linearGradient id="whiteGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#fff" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#fff" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="name" stroke="#666" fontSize={11} tick={{ fill: '#888' }} axisLine={false} tickLine={false} />
                    <YAxis stroke="#666" fontSize={11} tick={{ fill: '#888' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₡${(v || 0)/1000}k`} />
                    <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #333', color: '#fff', borderRadius: '4px' }} formatter={(v) => [`₡${(v || 0).toLocaleString()}`, 'Ingresos']} />
                    <Area type="monotone" dataKey="ingresos" stroke="#fff" fill="url(#whiteGrad)" strokeWidth={3} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div style={{ background: '#221f1c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '28px', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
                <p style={{ color: '#fff', fontSize: '1.2rem', marginBottom: '24px', fontFamily: 'var(--font-serif)' }}>Flujo de Citas Diarias</p>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={metricas?.grafica || []}>
                    <defs>
                      <linearGradient id="cyanGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4dd0e1" stopOpacity={0.9}/>
                        <stop offset="95%" stopColor="#4dd0e1" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis dataKey="name" stroke="#666" fontSize={11} tick={{ fill: '#888' }} axisLine={false} tickLine={false} />
                    <YAxis stroke="#666" fontSize={11} tick={{ fill: '#888' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #333', color: '#fff', borderRadius: '4px' }} />
                    <Area type="monotone" dataKey="citas" stroke="#4dd0e1" fill="url(#cyanGrad)" strokeWidth={3} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Barberos ranking */}
            <div style={{ background: '#141414', border: '1px solid var(--border)', borderRadius: '8px', padding: '28px' }}>
              <p style={{ color: '#fff', fontSize: '1.1rem', marginBottom: '20px', fontFamily: 'var(--font-serif)' }}>Ranking de Barberos</p>
              <div className="barbers-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem' }}>
                {(metricas?.barberoPop ? [metricas.barberoPop, ...(metricas.barberoMenos ? [metricas.barberoMenos] : [])] : []).map((b, i) => (
                  <div key={i} style={{ padding: '16px', border: '1px solid var(--border)', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <p style={{ color: '#fff', fontSize: '0.95rem', marginBottom: '4px' }}>{b.nombre}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{i === 0 ? '🏆 Más solicitado' : '📉 Menos solicitado'}</p>
                    </div>
                    <span style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: i === 0 ? 'var(--gold)' : '#555' }}>{b.citas}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* AGENDA */}
        {activeTab === 'agenda' && (() => {
          const currentUser = JSON.parse(localStorage.getItem('doncornejo_user')||'{}');
          const displayedCitas = currentUser.role === 'barbero' ? citas.filter(c => c.barbero.toLowerCase() === currentUser.nombre.toLowerCase()) : citas;
          const filteredCitas = agendaFilter === 'todas' ? displayedCitas : displayedCitas.filter(c => c.estado.toLowerCase() === agendaFilter);

          return (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button onClick={() => setShowCitaModal(true)} className="btn btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}><Plus size={16}/> Nueva Cita</button>
              <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                <button onClick={() => setAgendaView('lista')} style={{ padding: '10px 20px', background: agendaView === 'lista' ? '#fff' : 'transparent', color: agendaView === 'lista' ? '#000' : 'var(--text-light)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}><List size={15}/> Lista</button>
                <button onClick={() => setAgendaView('calendario')} style={{ padding: '10px 20px', background: agendaView === 'calendario' ? '#fff' : 'transparent', color: agendaView === 'calendario' ? '#000' : 'var(--text-light)', border: 'none', cursor: 'pointer', borderLeft: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '6px' }}><CalendarIcon size={15}/> Calendario</button>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: '1rem' }}>
                <button onClick={() => setAgendaFilter('todas')} className={`btn ${agendaFilter === 'todas' ? 'btn-gold' : 'btn-outline'}`} style={{ padding: '8px 16px' }}>Todas</button>
                <button onClick={() => setAgendaFilter('agendada')} className={`btn ${agendaFilter === 'agendada' ? 'btn-gold' : 'btn-outline'}`} style={{ padding: '8px 16px' }}>Agendadas</button>
                <button onClick={() => setAgendaFilter('confirmada')} className={`btn ${agendaFilter === 'confirmada' ? 'btn-gold' : 'btn-outline'}`} style={{ padding: '8px 16px' }}>Confirmadas</button>
              </div>
            </div>
            {agendaView === 'lista' ? (
              <div className="table-responsive" style={{ background: 'var(--surface)', borderRadius: '8px', overflowX: 'auto', border: '1px solid var(--border)' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                  <thead style={{ background: '#111', borderBottom: '1px solid var(--border)' }}>
                    <tr>
                      <th style={{ padding: '14px 16px', color: 'var(--gold)', fontSize: '0.75rem', letterSpacing: '0.1em' }}>FECHA Y HORA</th>
                      <th style={{ padding: '14px 16px', color: 'var(--gold)', fontSize: '0.75rem', letterSpacing: '0.1em' }}>CLIENTE</th>
                      <th style={{ padding: '14px 16px', color: 'var(--gold)', fontSize: '0.75rem', letterSpacing: '0.1em' }}>SERVICIO</th>
                      <th style={{ padding: '14px 16px', color: 'var(--gold)', fontSize: '0.75rem', letterSpacing: '0.1em' }}>BARBERO</th>
                      <th style={{ padding: '14px 16px', color: 'var(--gold)', fontSize: '0.75rem', letterSpacing: '0.1em' }}>SEDE</th>
                      <th style={{ padding: '14px 16px', color: 'var(--gold)', fontSize: '0.75rem', letterSpacing: '0.1em' }}>ESTADO</th>
                      <th style={{ padding: '14px 16px', color: 'var(--gold)', fontSize: '0.75rem', letterSpacing: '0.1em', textAlign: 'right' }}>ACCIONES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCitas.map((c, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '14px 16px', color: '#fff' }}>{c.fecha}</td>
                        <td style={{ padding: '14px 16px', color: '#fff' }}>
                          <strong style={{ display: 'block', marginBottom: '4px' }}>{c.cliente}</strong>
                          <a href={`https://wa.me/${(c.telefono || '').replace(/\D/g, '')}`} target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px', transition: 'color 0.2s' }} onMouseOver={e => e.currentTarget.style.color = '#25D366'} onMouseOut={e => e.currentTarget.style.color = 'var(--text-muted)'}>
                            <svg viewBox="0 0 32 32" width="14" height="14" fill="currentColor">
                              <path d="M16 2a13 13 0 0 0-11 19.8l-1.9 5.8 6-1.9A13 13 0 1 0 16 2zm0 24a11 11 0 0 1-5.6-1.5l-4 1.3 1.3-3.8A11 11 0 1 1 16 26zm6-8c-.3-.2-2-.9-2.2-1-.3-.1-.4-.2-.6.1-.2.3-.9 1-1 1.3-.2.2-.4.3-.7.1-.3-.2-1.4-.5-2.6-1.6-1-1-1.6-2-1.8-2.3-.2-.3 0-.5.2-.6.2-.2.3-.3.5-.5.2-.2.2-.3.3-.5.1-.2.1-.4 0-.5-.1-.2-1-2.5-1.4-3.4-.3-.9-.7-.8-1-.8h-.8c-.3 0-.8.1-1.2.6-.4.5-1.6 1.5-1.6 3.7s1.6 4.3 1.8 4.6c.2.3 3.1 4.8 7.6 6.7.7.3 1.4.5 2 .7 1 .3 1.8.3 2.5.2 1-.2 2-.9 2.3-1.8.3-1 .3-1.8.2-2-.2-.2-.6-.3-.9-.5z"/>
                            </svg>
                            {c.telefono}
                          </a>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#fff' }}>{c.servicio}</td>
                        <td style={{ padding: '14px 16px', color: '#fff' }}>{c.barbero}</td>
                        <td style={{ padding: '14px 16px', color: '#fff' }}>{c.sede || (barberosAll.find(x => x.nombre === c.barbero)?.sede || 'Vargas Araya')}</td>
                        <td style={{ padding: '14px 16px', color: '#fff' }}>{c.estado}</td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <button onClick={() => eliminarCita(c.id)} style={{ background: 'transparent', color: '#e57373', border: 'none', cursor: 'pointer' }}>Eliminar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px', padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                    <button onClick={() => setMonthOffset(0)} style={{ padding: '8px 16px', background: monthOffset === 0 ? 'rgba(255,255,255,0.1)' : 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}>Hoy</button>
                    <button onClick={() => setMonthOffset(p => p - 1)} style={{ padding: '8px 16px', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', borderLeft: '1px solid var(--border)' }}>‹ Anterior</button>
                    <button onClick={() => setMonthOffset(p => p + 1)} style={{ padding: '8px 16px', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', borderLeft: '1px solid var(--border)' }}>Siguiente ›</button>
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.4rem', color: '#fff' }}>{getMonthText()}</h3>
                  <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                    <button style={{ padding: '8px 16px', background: '#fff', color: '#000', border: 'none', cursor: 'default', textTransform: 'capitalize' }}>Mes</button>
                  </div>
                </div>
                <div className="calendar-grid">
                  {['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].map(d => <div key={d} className="calendar-day-header">{d}</div>)}
                  {(() => {
                    let targetMonth = new Date().getMonth() + monthOffset;
                    let targetYear = new Date().getFullYear();
                    while (targetMonth > 11) { targetMonth -= 12; targetYear++; }
                    while (targetMonth < 0) { targetMonth += 12; targetYear--; }
                    
                    const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
                    const firstDayOfMonth = new Date(targetYear, targetMonth, 1).getDay();
                    const paddedMonth = (targetMonth + 1).toString().padStart(2, '0');
                    
                    return Array.from({ length: 42 }).map((_, i) => {
                      const day = i - firstDayOfMonth + 1;
                      const ok = day > 0 && day <= daysInMonth;
                      const dn = ok ? (day < 10 ? '0'+day : day) : null;
                      const ds = dn ? `${targetYear}-${paddedMonth}-${dn}` : '';
                      const c_dia = ok ? filteredCitas.filter(x => x.fecha && x.fecha.includes(ds)) : [];
                      
                      return (
                        <div key={i} className="calendar-cell" style={{ opacity: ok ? 1 : 0.25, display: i >= daysInMonth + firstDayOfMonth && i >= 35 ? 'none' : 'block' }}>
                          <div className="calendar-date">{ok ? dn : ''}</div>
                          {c_dia.map((c, ci) => (
                            <div key={ci} className="calendar-event" style={{ lineHeight: '1.2', padding: '4px' }}>
                              <strong style={{color:'#fff'}}>{c.cliente}</strong><br/>
                              <span style={{fontSize:'0.65rem', color:'var(--gold)'}}>{c.telefono}</span><br/>
                              <span style={{fontSize:'0.65rem'}}>{c.servicio}</span><br/>
                              <span style={{fontSize:'0.7rem', fontWeight:'bold', color:'var(--gold-light)'}}>{c.fecha.split(' ')[1] || c.hora}</span>
                            </div>
                          ))}
                        </div>
                      )
                    });
                  })()}
                </div>
              </div>
            )}
          </div>
          );
        })()}

        {/* Tabs delegados a componentes */}
        {activeTab === 'barberos' && (
          <div className="animate-fade-in">
            <BarberosList showToast={showToast} />
          </div>
        )}
        {activeTab === 'servicios' && <Servicios showToast={showToast} />}
        {activeTab === 'boutique' && <Boutique showToast={showToast} />}
        {activeTab === 'contenido' && <ContenidoWeb showToast={showToast} />}
        {activeTab === 'accesos' && <Accesos showToast={showToast} />}
        {activeTab === 'config' && <Configuracion showToast={showToast} />}
      </main>
      </div> {/* End layout flex wrapper */}
    </div>
  );
}


// Barberos inline
const SERVER_URL = window.location.origin;

function BarberosList({ showToast }) {
  const [barberos, setBarberos] = useState([]);
  useEffect(() => { fetch(`${API}/api/barberos`).then(r => r.json()).then(data => { 
    if(data?.length) {
      const sedeOrder = { 'Vargas Araya': 1, 'Lourdes': 2, 'Sabanilla': 3 };
      setBarberos(data.sort((a,b) => {
        const oA = sedeOrder[a.sede] || 99;
        const oB = sedeOrder[b.sede] || 99;
        if (oA !== oB) return oA - oB;
        return a.nombre.localeCompare(b.nombre);
      }));
    }
  }).catch(() => {}); }, []);
  const agregar = async () => {
    const r = await fetch(`${API}/api/barberos`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: 'Nuevo Barbero', especialidad: 'Especialidad', sede: 'Vargas Araya', descripcion: 'Breve reseña del barbero' }) });
    const d = await r.json(); setBarberos(p => [...p, d]); showToast('Barbero agregado');
  };
  const eliminar = async (id) => {
    await fetch(`${API}/api/barberos/${id}`, { method: 'DELETE' });
    setBarberos(p => p.filter(b => b.id !== id)); showToast('Barbero eliminado');
  };
  const guardar = async (b) => {
    await fetch(`${API}/api/barberos/${b.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
    showToast(`${b.nombre} guardado correctamente`);
  };
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: '300', color: '#fff' }}>Gestión de Barberos</h3>
        <button onClick={agregar} className="btn btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}><Plus size={16}/> Agregar Barbero</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.5rem' }}>
        {barberos.map(b => (
          <div key={b.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '160px', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
              {b.video ? (
                <video src={SERVER_URL + b.video} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }} muted loop autoPlay />
              ) : b.imagen ? (
                <img src={SERVER_URL + b.imagen} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }} alt="barbero" />
              ) : (
                <Video size={36} color="var(--gold)" opacity={0.4} />
              )}
              <label style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(0,0,0,0.85)', border: '1px solid var(--gold)', color: 'var(--gold)', padding: '5px 10px', borderRadius: '4px', fontSize: '0.7rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input type="file" accept="video/*,image/*" onChange={async (e) => {
                  const file = e.target.files[0]; if(!file) return;
                  const form = new FormData(); form.append('media', file);
                  const r = await fetch(`${API}/api/barberos/${b.id}/media`, { method: 'POST', body: form });
                  const data = await r.json();
                  if(data.success) {
                    const freshUrl = data.url + '?t=' + Date.now();
                    setBarberos(p => p.map(x => x.id === b.id ? {...x, [data.type]: freshUrl} : x));
                    // Recargar desde API para confirmar persistencia
                    fetch(`${API}/api/barberos`).then(r => r.json()).then(fresh => {
                      setBarberos(fresh.map(fb => fb.id === b.id ? {...fb, [data.type]: fb[data.type] + '?t=' + Date.now()} : fb));
                    }).catch(() => {});
                    showToast(`✓ Imagen de ${b.nombre} guardada correctamente`);
                  } else showToast('Error al subir el archivo');
                }} style={{ display: 'none' }} />
                <Edit3 size={11}/> {b.imagen || b.video ? 'Cambiar Media' : 'Subir Media'}
              </label>
            </div>
            <div style={{ padding: '20px' }}>
              <label style={{ fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em' }}>NOMBRE</label>
              <input value={b.nombre} onChange={e => setBarberos(p => p.map(x => x.id === b.id ? {...x, nombre: e.target.value} : x))} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', marginBottom: '12px', fontSize: '0.95rem' }} />
              <label style={{ fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em' }}>SEDE</label>
              <select value={b.sede || 'Vargas Araya'} onChange={e => setBarberos(p => p.map(x => x.id === b.id ? {...x, sede: e.target.value} : x))} style={{ width: '100%', background: '#1a1a1a', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', marginBottom: '12px', fontSize: '0.95rem' }}>
                <option value="Sabanilla">Sede Sabanilla</option>
                <option value="Lourdes">Sede Lourdes</option>
                <option value="Vargas Araya">Sede Vargas Araya</option>
              </select>
              <label style={{ fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em' }}>TELÉFONO (WhatsApp)</label>
              <input value={b.telefono || ''} onChange={e => setBarberos(p => p.map(x => x.id === b.id ? {...x, telefono: e.target.value} : x))} placeholder="ej: 88888888" style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', marginBottom: '12px', fontSize: '0.95rem' }} />
              <label style={{ fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em' }}>RESEÑA / DESCRIPCIÓN</label>
              <textarea value={b.descripcion || ''} onChange={e => setBarberos(p => p.map(x => x.id === b.id ? {...x, descripcion: e.target.value} : x))} rows={3} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', marginBottom: '12px', fontSize: '0.9rem', resize: 'vertical' }} />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => guardar(b)} className="btn btn-gold" style={{ flex: 1, padding: '10px', fontSize: '0.78rem' }}>Guardar</button>
                <button onClick={() => eliminar(b.id)} style={{ padding: '10px 14px', border: '1px solid #4a1515', background: 'transparent', color: '#e57373', borderRadius: '4px', cursor: 'pointer', fontSize: '0.78rem' }}>Eliminar</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
