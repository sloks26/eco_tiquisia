import React, { useState, useEffect } from 'react';
import { API } from '../api';

export default function Configuracion({ showToast }) {
  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/config`).then(r => r.json()).then(d => setNombre(d.nombre_negocio || 'Don Cornejo Atelier')).catch(() => {});
  }, []);

  const guardar = async () => {
    if (!nombre.trim()) return showToast('El nombre no puede estar vacío');
    setLoading(true);
    await fetch(`${API}/api/config/nombre`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre }) });
    setLoading(false);
    showToast('Nombre del negocio actualizado correctamente');
  };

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
        <button onClick={guardar} disabled={loading} className="btn btn-gold" style={{ width: '100%', padding: '14px', fontSize: '0.85rem' }}>
          {loading ? 'Guardando...' : 'Guardar Configuración'}
        </button>
      </div>
    </div>
  );
}
