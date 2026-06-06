import React, { useState, useEffect } from 'react';
import { API } from '../api';
import { ShoppingBag, Plus, Edit3 } from 'lucide-react';

export default function Boutique({ showToast }) {
  const [productos, setProductos] = useState([]);

  useEffect(() => {
    fetch(`${API}/api/boutique`).then(r => r.json()).then(setProductos).catch(() => {});
  }, []);

  const agregar = async () => {
    const nuevo = { nombre: 'Nuevo Producto', precio: '0', descripcion: 'Características del producto', imagen: '' };
    const r = await fetch(`${API}/api/boutique`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nuevo) });
    const data = await r.json();
    setProductos(prev => [...prev, data]);
    showToast('Producto agregado');
  };

  const eliminar = async (id) => {
    await fetch(`${API}/api/boutique/${id}`, { method: 'DELETE' });
    setProductos(prev => prev.filter(s => s.id !== id));
    showToast('Producto eliminado');
  };

  const guardar = async (p) => {
    await fetch(`${API}/api/boutique/${p.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
    showToast(`"${p.nombre}" guardado correctamente`);
  };

  const update = (id, field, val) => setProductos(prev => prev.map(p => p.id === id ? { ...p, [field]: val } : p));

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: '300', color: '#fff' }}>Boutique y Productos</h3>
        <button onClick={agregar} className="btn btn-gold" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px' }}><Plus size={16}/> Agregar Producto</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {productos.map((p) => (
          <div key={p.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
            {/* Imagen del Producto */}
            <div style={{ height: '200px', background: p.imagen ? `url(${p.imagen}) center/cover` : '#141414', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {!p.imagen && <ShoppingBag size={36} color="var(--gold)" opacity={0.3} />}
              <label style={{ position: 'absolute', bottom: '10px', right: '10px', background: 'rgba(0,0,0,0.85)', border: '1px solid var(--gold)', color: 'var(--gold)', padding: '5px 10px', borderRadius: '4px', fontSize: '0.7rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input type="file" accept="image/*" onChange={async (e) => {
                  const file = e.target.files[0]; if(!file) return;
                  const form = new FormData(); form.append('media', file);
                  const r = await fetch(`${API}/api/boutique/${p.id}/media`, { method: 'POST', body: form });
                  const data = await r.json();
                  if(data.success) { setProductos(prev => prev.map(x => x.id === p.id ? {...x, imagen: data.url} : x)); showToast('Imagen actualizada'); }
                  else showToast('Error al subir imagen');
                }} style={{ display: 'none' }} />
                <Edit3 size={11}/> {p.imagen ? 'Cambiar Imagen' : 'Subir Imagen'}
              </label>
            </div>
            
            <div style={{ padding: '24px' }}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '6px' }}>NOMBRE DEL PRODUCTO</label>
                <input value={p.nombre} onChange={(e) => update(p.id, 'nombre', e.target.value)} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', fontSize: '0.95rem' }} />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '6px' }}>PRECIO (₡)</label>
                <input value={p.precio} onChange={(e) => update(p.id, 'precio', e.target.value)} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px' }} />
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '6px' }}>CARACTERÍSTICAS (Reseña)</label>
                <textarea value={p.descripcion || ''} onChange={(e) => update(p.id, 'descripcion', e.target.value)} rows={3} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '10px', outline: 'none', borderRadius: '4px', fontSize: '0.9rem', resize: 'vertical' }} />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => guardar(p)} className="btn btn-gold" style={{ flex: 1, padding: '10px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}><Edit3 size={14}/> Guardar</button>
                <button onClick={() => eliminar(p.id)} style={{ padding: '10px 16px', border: '1px solid #4a1515', background: 'transparent', color: '#e57373', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>Eliminar</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
