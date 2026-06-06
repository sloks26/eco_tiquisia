import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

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
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-sans)' }}>
      <div style={{ width: '100%', maxWidth: '400px', padding: '40px 20px', textAlign: 'center' }}>
        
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
