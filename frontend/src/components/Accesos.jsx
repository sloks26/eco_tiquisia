import React, { useState, useEffect } from 'react';
import { API } from '../api';
import { Plus, Trash2 } from 'lucide-react';

export default function Accesos({ showToast }) {
  const [barberos, setBarberos] = useState([]);
  const [passwords, setPasswords] = useState({});
  const [nuevaClaves, setNuevaClaves] = useState({});

  useEffect(() => {
    fetch(`${API}/api/config`).then(r => r.json()).then(data => {
      setBarberos(data.barberos || []);
      setPasswords(data.passwords || {});
    }).catch(() => {});
  }, []);

  const cambiarClave = async (usuario) => {
    const nueva = nuevaClaves[usuario];
    if (!nueva || nueva.length < 4) return showToast('La clave debe tener al menos 4 caracteres');
    await fetch(`${API}/api/config/password`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario, nueva }) });
    setPasswords(prev => ({ ...prev, [usuario]: nueva }));
    setNuevaClaves(prev => ({ ...prev, [usuario]: '' }));
    showToast(`Clave de "${usuario}" actualizada`);
  };

  const usuarios = [
    { nombre: 'Don Cornejo (Admin)', usuario: 'admin', rol: 'Administrador Total', color: 'var(--gold)' },
    ...barberos.map(b => ({ nombre: b.nombre, usuario: b.nombre.toLowerCase(), rol: 'Barbero', color: 'var(--text-light)' }))
  ];

  return (
    <div className="animate-fade-in">
      <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: '300', color: '#fff', marginBottom: '2rem' }}>Control de Accesos & Contraseñas</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {usuarios.map((u) => (
          <div key={u.usuario} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', padding: '24px' }}>
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#fff', fontSize: '1.2rem', fontFamily: 'var(--font-serif)', marginBottom: '4px' }}>{u.nombre}</h4>
              <span style={{ color: u.color, fontSize: '0.75rem', letterSpacing: '0.1em' }}>{u.rol.toUpperCase()}</span>
            </div>
            <label style={{ display: 'block', fontSize: '0.65rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>NUEVA CONTRASEÑA</label>
            <input
              type="password"
              placeholder="Escribe la nueva clave..."
              value={nuevaClaves[u.usuario] || ''}
              onChange={(e) => setNuevaClaves(prev => ({ ...prev, [u.usuario]: e.target.value }))}
              style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px', marginBottom: '12px', fontSize: '0.95rem' }}
            />
            <button onClick={() => cambiarClave(u.usuario)} className="btn btn-gold" style={{ width: '100%', padding: '12px', fontSize: '0.8rem' }}>
              Actualizar Contraseña
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
