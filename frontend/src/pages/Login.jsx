import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { API } from '../api';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminBg, setAdminBg] = useState(null);

  React.useEffect(() => {
    fetch(`${API}/api/config`).then(r => r.json()).then(d => setAdminBg(d.admin_bg_file)).catch(() => {});
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: email, password })
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('doncornejo_user', JSON.stringify({ role: data.role, nombre: data.usuario }));
        navigate('/admin');
      } else {
        alert(data.message);
      }
    } catch {
      alert('Error de conexión con el servidor');
    }
  };

  return (
    <div style={{ 
      display: 'flex', minHeight: '100vh', 
      backgroundColor: '#111', 
      backgroundImage: adminBg ? `url(${API}${adminBg})` : 'none',
      backgroundSize: 'cover', backgroundPosition: 'center',
      alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-sans)',
      position: 'relative'
    }}>
      {adminBg && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(17,17,17,0.5) 0%, rgba(10,10,10,0.8) 100%)', zIndex: 0 }} />}
      
      <div style={{ 
        width: '100%', maxWidth: '420px', padding: '48px 32px', textAlign: 'center',
        background: adminBg ? 'rgba(30, 26, 24, 0.65)' : 'transparent',
        backdropFilter: adminBg ? 'blur(20px)' : 'none',
        border: adminBg ? '1px solid rgba(188, 175, 158, 0.2)' : 'none',
        borderRadius: adminBg ? '16px' : '0',
        boxShadow: adminBg ? '0 20px 40px rgba(0,0,0,0.4)' : 'none',
        position: 'relative', zIndex: 1
      }}>
        
        {/* Logo Circular */}
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--surface)', border: '2px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
          <span style={{ color: 'var(--gold)', fontFamily: 'var(--font-serif)', fontSize: '2rem' }}>DC</span>
        </div>

        {/* Título */}
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2.5rem', color: '#fff', fontWeight: 300, marginBottom: '40px' }}>
          Don Cornejo
        </h1>

        <form onSubmit={handleLogin} style={{ textAlign: 'left' }}>
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', color: '#fff', letterSpacing: '0.15em', marginBottom: '8px', fontWeight: 600 }}>
              USUARIO O CORREO
            </label>
            <input 
              type="text" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin o nombre del barbero"
              required
              style={{ width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', color: '#fff', padding: '8px 0', outline: 'none', fontSize: '1rem', transition: 'border-color 0.3s' }} 
              onFocus={(e) => e.target.style.borderBottom = '1px solid var(--gold)'}
              onBlur={(e) => e.target.style.borderBottom = '1px solid var(--border)'}
            />
          </div>

          <div style={{ marginBottom: '40px' }}>
            <label style={{ display: 'block', fontSize: '0.7rem', color: '#fff', letterSpacing: '0.15em', marginBottom: '8px', fontWeight: 600 }}>
              CONTRASEÑA
            </label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              style={{ width: '100%', background: 'transparent', border: 'none', borderBottom: '1px solid var(--border)', color: '#fff', padding: '8px 0', outline: 'none', fontSize: '1rem', letterSpacing: '0.2em', transition: 'border-color 0.3s' }} 
              onFocus={(e) => e.target.style.borderBottom = '1px solid var(--gold)'}
              onBlur={(e) => e.target.style.borderBottom = '1px solid var(--border)'}
            />
          </div>

          <button type="submit" className="btn btn-gold" style={{ width: '100%', padding: '16px', fontSize: '0.8rem', letterSpacing: '0.2em' }}>
            INGRESAR
          </button>
        </form>

      </div>
    </div>
  );
}
