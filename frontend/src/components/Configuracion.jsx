import React, { useState, useEffect } from 'react';
import { API } from '../api';

export default function Configuracion({ showToast }) {
  const [nombre, setNombre] = useState('');
  const [horaApertura, setHoraApertura] = useState('09:00 AM');
  const [horaCierre, setHoraCierre] = useState('08:00 PM');
  const [cerrarDomingos, setCerrarDomingos] = useState(true);
  const [horaAperturaDomingo, setHoraAperturaDomingo] = useState('09:00 AM');
  const [horaCierreDomingo, setHoraCierreDomingo] = useState('03:00 PM');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/config`).then(r => r.json()).then(d => {
      setNombre(d.nombre_negocio || 'Don Cornejo Atelier');
      if (d.horarios) {
        setHoraApertura(d.horarios.apertura || '09:00 AM');
        setHoraCierre(d.horarios.cierre || '08:00 PM');
        setCerrarDomingos(d.horarios.cerrarDomingos !== false); // default true
        setHoraAperturaDomingo(d.horarios.aperturaDomingo || '09:00 AM');
        setHoraCierreDomingo(d.horarios.cierreDomingo || '03:00 PM');
      }
    }).catch(() => {});
  }, []);

  const guardar = async () => {
    if (!nombre.trim()) return showToast('El nombre no puede estar vacío');
    setLoading(true);
    await fetch(`${API}/api/config/settings`, { 
      method: 'PUT', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ nombre, horarios: { apertura: horaApertura, cierre: horaCierre, cerrarDomingos, aperturaDomingo: horaAperturaDomingo, cierreDomingo: horaCierreDomingo } }) 
    });
    setLoading(false);
    showToast('Configuración actualizada correctamente');
  };

  const slotOptions = ['05:00 AM','06:00 AM','07:00 AM','08:00 AM','09:00 AM','10:00 AM','11:00 AM','12:00 PM','01:00 PM','02:00 PM','03:00 PM','04:00 PM','05:00 PM','06:00 PM','07:00 PM','08:00 PM','09:00 PM','10:00 PM'];

  return (
    <div className="animate-fade-in" style={{ maxWidth: '600px' }}>
      <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: '300', color: '#fff', marginBottom: '2rem' }}>Configuración General</h3>
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', padding: '32px' }}>
        <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '10px' }}>NOMBRE DEL NEGOCIO</label>
        <input
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '14px', marginBottom: '24px', outline: 'none', borderRadius: '4px', fontSize: '1.1rem' }}
        />
        
        <h4 style={{ color: '#fff', fontSize: '1.1rem', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Horario Lunes a Sábado</h4>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '10px' }}>HORA DE APERTURA</label>
            <select value={horaApertura} onChange={e => setHoraApertura(e.target.value)} className="form-input">
              {slotOptions.map(h => <option key={`o_${h}`} value={h}>{h}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '10px' }}>HORA DE CIERRE</label>
            <select value={horaCierre} onChange={e => setHoraCierre(e.target.value)} className="form-input">
              {slotOptions.map(h => <option key={`c_${h}`} value={h}>{h}</option>)}
            </select>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
          <input type="checkbox" id="domingos" checked={cerrarDomingos} onChange={e => setCerrarDomingos(e.target.checked)} style={{ width: '18px', height: '18px' }} />
          <label htmlFor="domingos" style={{ color: '#fff', cursor: 'pointer' }}>Cerrar los Domingos</label>
        </div>

        {!cerrarDomingos && (
          <>
            <h4 style={{ color: '#fff', fontSize: '1.1rem', marginBottom: '16px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Horario Domingo</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '32px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '10px' }}>HORA DE APERTURA</label>
                <select value={horaAperturaDomingo} onChange={e => setHoraAperturaDomingo(e.target.value)} className="form-input">
                  {slotOptions.map(h => <option key={`od_${h}`} value={h}>{h}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '10px' }}>HORA DE CIERRE</label>
                <select value={horaCierreDomingo} onChange={e => setHoraCierreDomingo(e.target.value)} className="form-input">
                  {slotOptions.map(h => <option key={`cd_${h}`} value={h}>{h}</option>)}
                </select>
              </div>
            </div>
          </>
        )}

        <button onClick={guardar} disabled={loading} className="btn btn-gold" style={{ width: '100%', padding: '14px', fontSize: '0.85rem', marginTop: cerrarDomingos ? '12px' : '0' }}>
          {loading ? 'Guardando...' : 'Guardar Configuración'}
        </button>
      </div>
    </div>
  );
}
