import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, MessageCircle, Search, ShoppingBag, X } from 'lucide-react';
import { getWhatsAppUrl } from '../../utils';
import { useDialogBackdropClose } from '../../hooks/useDialogBackdropClose';
import { Wordmark } from './Wordmark';

const readCartCount = () => {
  try {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    return Array.isArray(cart)
      ? cart.reduce((acc: number, item: { cantidad?: number }) => acc + (item.cantidad || 0), 0)
      : 0;
  } catch {
    return 0;
  }
};

export const Header: React.FC<{ categorias: string[] }> = ({ categorias }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(readCartCount);
  const location = useLocation();
  const drawerRef = useRef<HTMLDialogElement>(null);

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
  const drawerHandlers = useDialogBackdropClose(drawerRef, closeMenu);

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
        {...drawerHandlers}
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
                {[
                  {
                    to: '/',
                    label: 'Inicio',
                    active: location.pathname === '/' && location.hash !== '#a-medida',
                  },
                  {
                    to: '/catalogo',
                    label: 'Todo el Catálogo',
                    active: location.pathname === '/catalogo' && !activeCategory,
                  },
                  {
                    to: '/#a-medida',
                    label: 'Pedidos a Medida',
                    active: location.hash === '#a-medida',
                  },
                  {
                    to: '/checkout',
                    label: `Mi Carrito (${cartCount})`,
                    active: location.pathname === '/checkout',
                  },
                ].map((link) => (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={closeMenu}
                      style={{
                        display: 'block',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '10px',
                        fontWeight: 600,
                        color: 'var(--verde-bosque)',
                        backgroundColor: link.active ? 'rgba(30,61,43,0.08)' : 'transparent',
                      }}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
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
