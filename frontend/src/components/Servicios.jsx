import React, { useState, useEffect } from 'react';
import { API } from '../api';
import { Scissors, Plus, Edit3 } from 'lucide-react';

export default function Servicios({ showToast }) {
  const [servicios, setServicios] = useState([]);

  useEffect(() => {
    fetch(`${API}/api/servicios`).then(r => r.json()).then(setServicios).catch(() => {});
  }, []);

  const agregar = async () => {
    const nuevo = { nombre: 'Nuevo Servicio', precio: '0', duracion: '30 min', descripcion: 'Características del corte', imagen: '' };
    const r = await fetch(`${API}/api/servicios`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nuevo) });
    const data = await r.json();
    setServicios(prev => [...prev, data]);
    showToast('Servicio agregado');
  };

  const eliminar = async (id) => {
    await fetch(`${API}/api/servicios/${id}`, { method: 'DELETE' });
    setServicios(prev => prev.filter(s => s.id !== id));
    showToast('Servicio eliminado');
  };

  const guardar = async (s) => {
    await fetch(`${API}/api/servicios/${s.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) });
    showToast(`"${s.nombre}" guardado correctamente`);
  };

  const update = (id, field, val) => setServicios(prev => prev.map(s => s.id === id ? { ...s, [field]: val } : s));

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: '300', color: '#fff' }}>Servicios & Precios</h3>
        <button onClick={agregar} className="btn btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}><Plus size={16}/> Agregar Servicio</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
        {servicios.map((s) => (
          <div key={s.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
            {/* Imagen del Servicio */}
            <div style={{ height: '160px', background: s.imagen ? `url(${s.imagen}) center/cover` : '#141414', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {!s.imagen && <Scissors size={36} color="var(--gold)" opacity={0.3} />}
              <label style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(0,0,0,0.85)', border: '1px solid var(--gold)', color: 'var(--gold)', padding: '5px 10px', borderRadius: '4px', fontSize: '0.7rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input type="file" accept="image/*" onChange={async (e) => {
                  const file = e.target.files[0]; if(!file) return;
                  const form = new FormData(); form.append('media', file);
                  const r = await fetch(`${API}/api/servicios/${s.id}/media`, { method: 'POST', body: form });
                  const data = await r.json();
                  if(data.success) { setServicios(p => p.map(x => x.id === s.id ? {...x, imagen: data.url} : x)); showToast('Imagen actualizada'); }
                  else showToast('Error al subir imagen');
                }} style={{ display: 'none' }} />
                <Edit3 size={11}/> {s.imagen ? 'Cambiar Imagen' : 'Subir Imagen'}
              </label>
            </div>
            
            <div style={{ padding: '24px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '6px' }}>NOMBRE</label>
                <input value={s.nombre} onChange={(e) => update(s.id, 'nombre', e.target.value)} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', fontSize: '0.95rem' }} />
              </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '6px' }}>PRECIO (₡)</label>
                <input value={s.precio} onChange={(e) => update(s.id, 'precio', e.target.value)} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '6px' }}>DURACIÓN</label>
                <input value={s.duracion} onChange={(e) => update(s.id, 'duracion', e.target.value)} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px' }} />
              </div>
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '6px' }}>CARACTERÍSTICAS</label>
              <textarea value={s.descripcion || ''} onChange={(e) => update(s.id, 'descripcion', e.target.value)} rows={3} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', fontSize: '0.9rem', resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => guardar(s)} className="btn btn-gold" style={{ flex: 1, padding: '10px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}><Edit3 size={14}/> Guardar</button>
              <button onClick={() => eliminar(s.id)} style={{ padding: '10px 16px', border: '1px solid #4a1515', background: 'transparent', color: '#e57373', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>Eliminar</button>
            </div>
          </div>
          </div>
        ))}
      </div>
    </div>
  );
}
