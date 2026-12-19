import React, { useState } from 'react';
import { setAdminToken } from '../../services/apiClient';

export const AdminLoginModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: email, password }),
      });
      const data = await res.json();
      if (data.success && data.token) {
        setAdminToken(data.token);
        window.location.href = '/admin';
      } else {
        alert(data.message || 'Credenciales incorrectas');
      }
    } catch {
      alert('Error en login');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--blanco)',
        zIndex: 9999,
        display: 'flex',
      }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar acceso administrativo"
        style={{
          position: 'absolute',
          top: '1.5rem',
          left: '1.5rem',
          background: 'var(--crema-natural)',
          border: 'none',
          fontSize: '1.5rem',
          cursor: 'pointer',
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          zIndex: 10,
        }}
      >
        ×
      </button>
      <div className="login-image-panel" />
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3rem',
        }}
      >
        <div style={{ width: '100%', maxWidth: '400px' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 style={{ color: 'var(--verde-bosque)', fontSize: '2.5rem', margin: 0 }}>
              Eco Tiquisia
            </h2>
            <p
              style={{
                fontSize: '0.9rem',
                color: 'var(--verde-oliva)',
                textTransform: 'uppercase',
                letterSpacing: '2px',
                marginTop: '0.5rem',
              }}
            >
              Portal Administrativo
            </p>
          </div>
          <form
            onSubmit={handleLogin}
            style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
          >
            <div>
              <label
                htmlFor="admin-login-email"
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 'bold',
                  color: 'var(--verde-bosque)',
                  display: 'block',
                  marginBottom: '0.5rem',
                }}
              >
                CORREO ELECTRÓNICO
              </label>
              <input
                id="admin-login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #ddd',
                  backgroundColor: '#f9f9f9',
                }}
                placeholder="admin@ecotiquisia.com"
              />
            </div>
            <div>
              <label
                htmlFor="admin-login-pass"
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 'bold',
                  color: 'var(--verde-bosque)',
                  display: 'block',
                  marginBottom: '0.5rem',
                }}
              >
                CONTRASEÑA
              </label>
              <input
                id="admin-login-pass"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: '1px solid #ddd',
                  backgroundColor: '#f9f9f9',
                }}
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              className="btn-primary"
              style={{
                marginTop: '1rem',
                padding: '1rem',
                fontSize: '1rem',
                borderRadius: '8px',
              }}
            >
              Ingresar al Sistema
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
