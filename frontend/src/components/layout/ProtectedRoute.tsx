import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authFetch, clearAdminToken, getAdminToken } from '../../services/apiClient';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<'checking' | 'ok' | 'denied'>(() =>
    getAdminToken() ? 'checking' : 'denied'
  );

  useEffect(() => {
    if (!getAdminToken()) return;
    let active = true;
    authFetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setStatus('ok');
        } else {
          clearAdminToken();
          setStatus('denied');
        }
      })
      .catch(() => {
        if (active) setStatus('denied');
      });
    return () => {
      active = false;
    };
  }, []);

  if (status === 'checking') {
    return <div style={{ padding: '3rem', textAlign: 'center' }}>Verificando sesión...</div>;
  }

  if (status === 'denied') {
    return (
      <div style={{ padding: '3rem', textAlign: 'center' }}>
        <h2>Acceso Denegado</h2>
        <Link to="/">Volver al Inicio</Link>
      </div>
    );
  }

  return <>{children}</>;
};
