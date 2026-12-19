import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { getWhatsAppUrl } from '../../utils';
import { Wordmark } from './Wordmark';
import { AdminLoginModal } from './AdminLoginModal';

export const Footer: React.FC<{ categorias: string[] }> = ({ categorias }) => {
  const [, setClicks] = useState(0);
  const [showLogin, setShowLogin] = useState(false);

  const handleFooterClick = () => {
    setClicks((c) => {
      const newCount = c + 1;
      if (newCount === 3) {
        setShowLogin(true);
        return 0;
      }
      return newCount;
    });
  };

  return (
    <>
      <footer
        style={{
          backgroundColor: 'var(--verde-bosque)',
          color: 'var(--crema-natural)',
          padding: '4rem 0 2.5rem',
          marginTop: '4rem',
        }}
      >
        <div className="container">
          <div className="footer-grid" style={{ marginBottom: '3rem', alignItems: 'start' }}>
            <div>
              <div style={{ marginBottom: '1rem' }}>
                <Wordmark inverted />
              </div>
              <p
                style={{
                  color: 'var(--beige-arena)',
                  fontSize: '0.95rem',
                  maxWidth: '30ch',
                  lineHeight: 1.65,
                }}
              >
                Piezas artesanales costarricenses en madera seleccionada. Envíos a todo el país y
                pedidos personalizados.
              </p>
            </div>

            <div>
              <h4
                style={{
                  color: 'var(--beige-arena)',
                  marginBottom: '1rem',
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: '0.95rem',
                }}
              >
                Explorar
              </h4>
              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  fontSize: '0.9rem',
                }}
              >
                <li>
                  <Link to="/" style={{ color: 'var(--crema-natural)' }}>
                    Inicio
                  </Link>
                </li>
                <li>
                  <Link to="/catalogo" style={{ color: 'var(--crema-natural)' }}>
                    Catálogo Completo
                  </Link>
                </li>
                <li>
                  <Link to="/checkout" style={{ color: 'var(--crema-natural)' }}>
                    Mi Carrito
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4
                style={{
                  color: 'var(--beige-arena)',
                  marginBottom: '1rem',
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: '0.95rem',
                }}
              >
                Categorías
              </h4>
              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  fontSize: '0.9rem',
                }}
              >
                {categorias.map((cat) => (
                  <li key={cat}>
                    <Link
                      to={`/catalogo?categoria=${encodeURIComponent(cat)}`}
                      style={{ color: 'var(--crema-natural)' }}
                    >
                      {cat}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4
                style={{
                  color: 'var(--beige-arena)',
                  marginBottom: '1rem',
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 600,
                  fontSize: '0.95rem',
                }}
              >
                Contáctanos
              </h4>
              <p
                style={{ fontSize: '0.88rem', color: 'var(--verde-salvia)', marginBottom: '1rem' }}
              >
                San José, Costa Rica
                <br />
                Pagos por SINPE Móvil y transferencia
              </p>
              <div style={{ display: 'flex', gap: '1rem', color: 'var(--beige-arena)' }}>
                <a
                  href="https://www.facebook.com/CajasdemaderaECOTiquicia?locale=es_LA"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook de Eco Tiquisia"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/eco_tiquicia/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram de Eco Tiquisia"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                  </svg>
                </a>
                <a
                  href={getWhatsAppUrl('Hola, me gustaría hacer una consulta sobre Eco Tiquisia')}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="WhatsApp de Eco Tiquisia"
                >
                  <MessageCircle size={22} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid rgba(255,255,255,0.12)',
              paddingTop: '1.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <p
              onClick={handleFooterClick}
              style={{
                fontSize: '0.84rem',
                color: 'var(--verde-salvia)',
                cursor: 'default',
                userSelect: 'none',
                margin: 0,
              }}
            >
              © {new Date().getFullYear()} Todos los derechos reservados Eco Tiquicia, San José,
              Costa Rica
            </p>
            <p style={{ fontSize: '0.84rem', color: 'var(--verde-salvia)', margin: 0 }}>
              Creado por{' '}
              <span style={{ color: 'var(--beige-arena)', fontWeight: 'bold' }}>
                Intelligent System
              </span>
            </p>
          </div>
        </div>
      </footer>

      {showLogin && <AdminLoginModal onClose={() => setShowLogin(false)} />}
    </>
  );
};
