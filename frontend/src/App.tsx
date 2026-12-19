import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, Search, X, MessageCircle } from 'lucide-react';
import Home from './pages/Home';
const Catalog = lazy(() => import('./pages/Catalog'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Checkout = lazy(() => import('./pages/Checkout'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
import { fetchCachedJson, getCachedJson, getWhatsAppUrl, invalidateApiCache } from './utils';
import './index.css';

const Wordmark = ({ inverted = false }: { inverted?: boolean }) =>
  inverted ? (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        backgroundColor: 'var(--crema-clara)',
        padding: '0.6rem 1rem',
        borderRadius: '6px',
        border: '1px solid rgba(220, 201, 166, 0.35)',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
      }}
    >
      <img
        src="/logo-mark.png"
        alt="Eco Tiquicia — 100% Mano Femenina"
        width={152}
        height={70}
        style={{ height: '48px', width: 'auto', display: 'block', objectFit: 'contain' }}
      />
    </span>
  ) : (
    <img
      src="/logo-mark.png"
      alt="Eco Tiquicia — 100% Mano Femenina"
      width={152}
      height={70}
      style={{
        height: '42px',
        width: 'auto',
        display: 'block',
        objectFit: 'contain',
      }}
    />
  );

const readCartCount = () => {
  try {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return Array.isArray(cart)
      ? cart.reduce((acc: number, item: any) => acc + item.cantidad, 0)
      : 0;
  } catch {
    return 0;
  }
};

const Header = ({ categorias }: { categorias: string[] }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(readCartCount);
  const location = useLocation();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const searchParams = new URLSearchParams(location.search);
  const activeCategory = location.pathname === '/catalogo' ? searchParams.get('categoria') : null;

  useEffect(() => {
    const updateCartCount = () => setCartCount(readCartCount());
    window.addEventListener('cartUpdated', updateCartCount);
    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('cartUpdated', updateCartCount);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    const dialog = drawerRef.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) {
      dialog.showModal();
    } else if (!menuOpen && dialog.open) {
      dialog.close();
    }
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const isOutsideDrawer = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = drawerRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <>
      <div className="announcement-bar">
        <span>100% Mano Femenina</span>
        <span className="announcement-extra">Madera Natural Seleccionada</span>
        <span>Envíos a Todo Costa Rica</span>
        <span className="announcement-extra">Grabado Láser a Medida</span>
      </div>

      <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="container header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button
              type="button"
              className="mobile-only"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú de categorías"
              aria-expanded={menuOpen}
              style={{
                background: 'rgba(30, 61, 43, 0.06)',
                border: '1px solid var(--borde-suave)',
                borderRadius: '10px',
                color: 'var(--verde-bosque)',
                cursor: 'pointer',
                width: '44px',
                height: '44px',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            <Link to="/" aria-label="Inicio Eco Tiquicia">
              <Wordmark />
            </Link>
          </div>

          <nav className="desktop-nav desktop-only" aria-label="Navegación principal">
            <Link
              to="/"
              className={`nav-link ${location.pathname === '/' && location.hash !== '#a-medida' ? 'active' : ''}`}
            >
              Inicio
            </Link>
            <Link
              to="/catalogo"
              className={`nav-link ${location.pathname === '/catalogo' && !activeCategory ? 'active' : ''}`}
            >
              Todo el Catálogo
            </Link>
            {categorias.map((cat) => (
              <Link
                key={cat}
                to={`/catalogo?categoria=${encodeURIComponent(cat)}`}
                className={`nav-link ${activeCategory === cat ? 'active' : ''}`}
              >
                {cat}
              </Link>
            ))}
            <Link
              to="/#a-medida"
              className={`nav-link ${location.pathname === '/' && location.hash === '#a-medida' ? 'active' : ''}`}
            >
              A Medida
            </Link>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Link
              to="/catalogo?buscar=1"
              aria-label="Buscar en el catálogo"
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '999px',
                border: '1px solid var(--borde-suave)',
                backgroundColor: 'var(--blanco)',
                color: 'var(--verde-bosque)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Search size={18} aria-hidden="true" />
            </Link>

            <Link
              to="/checkout"
              aria-label={`Carrito de compras, ${cartCount} producto(s)`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.55rem 1rem',
                borderRadius: '999px',
                backgroundColor: 'var(--verde-bosque)',
                color: 'var(--blanco)',
                fontWeight: 600,
                fontSize: '0.88rem',
                minBlockSize: '42px',
                position: 'relative',
              }}
            >
              <ShoppingBag size={17} aria-hidden="true" />
              <span className="desktop-only">Carrito</span>
              <span
                style={{
                  backgroundColor: cartCount > 0 ? 'var(--beige-arena)' : 'rgba(255,255,255,0.2)',
                  color: cartCount > 0 ? 'var(--verde-bosque)' : 'var(--blanco)',
                  borderRadius: '999px',
                  minWidth: '22px',
                  height: '22px',
                  paddingInline: '0.35rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <dialog
        ref={drawerRef}
        className="nav-drawer"
        aria-label="Menú de categorías"
        onCancel={(e) => {
          e.preventDefault();
          closeMenu();
        }}
        onPointerDown={(e) => {
          pressedOutsideRef.current = isOutsideDrawer(e);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideRef.current && isOutsideDrawer(e)) {
            closeMenu();
          }
          pressedOutsideRef.current = false;
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div
            style={{
              padding: '1.1rem 1.25rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid var(--borde-suave)',
            }}
          >
            <Wordmark />
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Cerrar menú"
              autoFocus
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '999px',
                border: '1px solid var(--borde-suave)',
                background: 'var(--blanco)',
                color: 'var(--verde-bosque)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Menú móvil"
            style={{
              padding: '1.5rem 1.25rem',
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >
            <div>
              <p
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--verde-oliva)',
                  marginBottom: '0.75rem',
                }}
              >
                Tienda
              </p>
              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <li>
                  <Link
                    to="/"
                    onClick={closeMenu}
                    style={{
                      display: 'block',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '10px',
                      fontWeight: 600,
                      color: 'var(--verde-bosque)',
                      backgroundColor:
                        location.pathname === '/' && location.hash !== '#a-medida'
                          ? 'rgba(30,61,43,0.08)'
                          : 'transparent',
                    }}
                  >
                    Inicio
                  </Link>
                </li>
                <li>
                  <Link
                    to="/catalogo"
                    onClick={closeMenu}
                    style={{
                      display: 'block',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '10px',
                      fontWeight: 600,
                      color: 'var(--verde-bosque)',
                      backgroundColor:
                        location.pathname === '/catalogo' && !activeCategory
                          ? 'rgba(30,61,43,0.08)'
                          : 'transparent',
                    }}
                  >
                    Todo el Catálogo
                  </Link>
                </li>
                <li>
                  <Link
                    to="/#a-medida"
                    onClick={closeMenu}
                    style={{
                      display: 'block',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '10px',
                      fontWeight: 600,
                      color: 'var(--verde-bosque)',
                      backgroundColor:
                        location.hash === '#a-medida' ? 'rgba(30,61,43,0.08)' : 'transparent',
                    }}
                  >
                    Pedidos a Medida
                  </Link>
                </li>
                <li>
                  <Link
                    to="/checkout"
                    onClick={closeMenu}
                    style={{
                      display: 'block',
                      padding: '0.6rem 0.75rem',
                      borderRadius: '10px',
                      fontWeight: 600,
                      color: 'var(--verde-bosque)',
                      backgroundColor:
                        location.pathname === '/checkout' ? 'rgba(30,61,43,0.08)' : 'transparent',
                    }}
                  >
                    Mi Carrito ({cartCount})
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--verde-oliva)',
                  marginBottom: '0.75rem',
                }}
              >
                Categorías
              </p>
              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                {categorias.map((cat) => (
                  <li key={cat}>
                    <Link
                      to={`/catalogo?categoria=${encodeURIComponent(cat)}`}
                      onClick={closeMenu}
                      style={{
                        display: 'block',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '10px',
                        fontWeight: activeCategory === cat ? 700 : 500,
                        color: 'var(--cafe-madera)',
                        backgroundColor:
                          activeCategory === cat ? 'rgba(30,61,43,0.08)' : 'transparent',
                      }}
                    >
                      {cat}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{
                marginTop: 'auto',
                paddingTop: '1rem',
                borderTop: '1px solid var(--borde-suave)',
              }}
            >
              <a
                href={getWhatsAppUrl(
                  'Hola, me gustaría consultar sobre los productos de Eco Tiquisia.'
                )}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
                style={{ width: '100%' }}
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>Cotizar por WhatsApp</span>
              </a>
            </div>
          </nav>
        </div>
      </dialog>
    </>
  );
};

const Footer = ({ categorias }: { categorias: string[] }) => {
  const [, setClicks] = useState(0);
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: email, password }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('adminToken', data.token);
        window.location.href = '/admin';
      } else {
        alert(data.message || 'Credenciales incorrectas');
      }
    } catch {
      alert('Error en login');
    }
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

      {showLogin && (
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
            onClick={() => setShowLogin(false)}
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
      )}
    </>
  );
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const [status, setStatus] = useState<'checking' | 'ok' | 'denied'>(() =>
    localStorage.getItem('adminToken') ? 'checking' : 'denied'
  );

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) return;
    let active = true;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setStatus('ok');
        } else {
          localStorage.removeItem('adminToken');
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

const AppContent = () => {
  const [toast, setToast] = useState<{ message: string; show: boolean; fade: boolean }>({
    message: '',
    show: false,
    fade: false,
  });
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const location = useLocation();
  const [categorias, setCategorias] = useState<string[]>(() => {
    const cached = getCachedJson<any[]>('/api/categorias');
    return Array.isArray(cached) ? cached.map((c: any) => c.nombre) : [];
  });
  const fadeTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleToast = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      setToast({ message: detail, show: true, fade: false });
      fadeTimerRef.current = window.setTimeout(() => {
        setToast((prev) => ({ ...prev, fade: true }));
        hideTimerRef.current = window.setTimeout(() => {
          setToast({ message: '', show: false, fade: false });
        }, 350);
      }, 2400);
    };
    window.addEventListener('showToast', handleToast);
    return () => {
      window.removeEventListener('showToast', handleToast);
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadCategorias = async (force = false) => {
      if (force) invalidateApiCache();
      const data = await fetchCachedJson<any[]>('/api/categorias', []);
      if (active) {
        setCategorias(Array.isArray(data) ? data.map((c: any) => c.nombre) : []);
      }
    };
    void loadCategorias();
    const onUpdate = () => {
      void loadCategorias(true);
    };
    window.addEventListener('productsUpdated', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('productsUpdated', onUpdate);
    };
  }, []);

  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.slice(1);
      let attempts = 0;
      const tryScroll = () => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else if (attempts < 20) {
          attempts += 1;
          window.requestAnimationFrame(tryScroll);
        }
      };
      window.requestAnimationFrame(tryScroll);
      return;
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.search, location.hash]);

  const hasStickyBottomBar =
    isMobile &&
    (location.pathname.includes('/checkout') || location.pathname.includes('/producto/'));
  const isAdmin = location.pathname === '/admin';

  if (isAdmin) {
    return (
      <>
        {toast.show && (
          <div
            role="status"
            aria-live="polite"
            className={`toast ${toast.fade ? 'fade-out' : ''}`}
            style={{
              position: 'fixed',
              top: '1.5rem',
              right: '1.5rem',
              zIndex: 10000,
              backgroundColor: 'var(--crema-natural)',
              color: 'var(--negro-carbon)',
              padding: '0.9rem 1.3rem',
              borderRadius: '10px',
              boxShadow: '0 8px 25px rgba(0,0,0,0.14)',
              borderLeft: '4px solid var(--verde-bosque)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              fontWeight: 500,
            }}
          >
            <span style={{ color: 'var(--verde-bosque)', fontSize: '1.1rem' }}>✓</span>
            {toast.message}
          </div>
        )}
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Suspense
                  fallback={
                    <div style={{ padding: '3rem', textAlign: 'center' }}>Cargando panel...</div>
                  }
                >
                  <AdminDashboard />
                </Suspense>
              </ProtectedRoute>
            }
          />
        </Routes>
      </>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100dvh',
        paddingBottom: hasStickyBottomBar ? '80px' : '0',
      }}
    >
      <a href="#main-content" className="skip-link">
        Ir al contenido principal
      </a>

      {toast.show && (
        <div
          role="status"
          aria-live="polite"
          className={`toast ${toast.fade ? 'fade-out' : ''}`}
          style={{
            position: 'fixed',
            top: '6.85rem',
            right: '1rem',
            zIndex: 10000,
            backgroundColor: 'var(--verde-bosque)',
            color: 'var(--blanco)',
            padding: '0.78rem 1.2rem',
            borderRadius: '999px',
            boxShadow: '0 10px 28px rgba(0,0,0,0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            fontWeight: 600,
            fontSize: '0.88rem',
            maxWidth: 'calc(100vw - 2rem)',
          }}
        >
          <span>✓</span>
          <span>{toast.message}</span>
        </div>
      )}

      <Header categorias={categorias} />

      <main id="main-content" tabIndex={-1} style={{ flex: 1 }}>
        <Suspense
          fallback={
            <div
              className="container"
              style={{ paddingBlock: '3rem', textAlign: 'center', color: 'var(--texto-suave)' }}
            >
              Cargando…
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/catalogo" element={<Catalog />} />
            <Route path="/producto/:id" element={<ProductDetail />} />
            <Route path="/checkout" element={<Checkout />} />
          </Routes>
        </Suspense>
      </main>

      <Footer categorias={categorias} />

      {!(isMobile && hasStickyBottomBar) && (
        <a
          href={getWhatsAppUrl('Hola, me gustaría hacer una consulta sobre Eco Tiquicia')}
          target="_blank"
          rel="noreferrer"
          aria-label="Contáctanos por WhatsApp"
          style={{
            position: 'fixed',
            bottom: isMobile ? '0.85rem' : '1.4rem',
            right: isMobile ? '0.85rem' : '1.4rem',
            backgroundColor: '#25D366',
            color: 'white',
            width: isMobile ? '44px' : '52px',
            height: isMobile ? '44px' : '52px',
            borderRadius: '50%',
            border: '2px solid rgba(255, 255, 255, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 20px -4px rgba(16, 32, 22, 0.28)',
            zIndex: 90,
            transition: 'bottom 0.3s ease',
          }}
        >
          <svg
            viewBox="0 0 32 32"
            width={isMobile ? '24' : '27'}
            height={isMobile ? '24' : '27'}
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M16.082 1.487c-8.087 0-14.646 6.559-14.646 14.646 0 2.585.672 5.109 1.946 7.337L1.319 30.513l7.213-2.062c2.146 1.161 4.567 1.776 7.054 1.776h.005c8.084 0 14.643-6.559 14.643-14.646 0-3.918-1.526-7.6-4.296-10.37s-6.452-4.294-10.37-4.294zM16.082 27.67c-2.189 0-4.336-.588-6.216-1.704l-.446-.264-4.619 1.32.122-4.502-.29-.461a12.115 12.115 0 0 1-1.854-6.425c0-6.685 5.441-12.126 12.126-12.126 3.24 0 6.284 1.262 8.575 3.553 2.291 2.291 3.553 5.335 3.553 8.575 0 6.684-5.441 12.125-12.126 12.125h-.006l.006-.006v.006zm6.65-9.088c-.364-.183-2.152-1.062-2.486-1.183-.334-.122-.577-.183-.82.183-.243.364-.941 1.183-1.154 1.426-.213.243-.425.274-.789.091-.364-.182-1.536-.566-2.928-1.805-1.082-1.026-1.814-2.293-2.027-2.658-.213-.365-.022-.562.16-.743.164-.164.364-.426.547-.639.182-.213.243-.365.365-.609.122-.243.061-.456-.031-.639-.091-.182-.82-1.979-1.124-2.709-.295-.71-.595-.614-.82-.625-.213-.01-.456-.011-.699-.011-.243 0-.638.091-.972.456-.334.365-1.275 1.247-1.275 3.042 0 1.795 1.306 3.53 1.488 3.774.182.244 2.57 3.924 6.225 5.503.871.378 1.551.603 2.081.772.876.279 1.674.24 2.3.146.702-.106 2.152-.88 2.455-1.732.304-.852.304-1.583.213-1.734-.091-.153-.334-.244-.698-.427z" />
          </svg>
        </a>
      )}
    </div>
  );
};

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
