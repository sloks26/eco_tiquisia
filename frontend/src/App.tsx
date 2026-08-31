import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import ProductDetail from './pages/ProductDetail';
import Checkout from './pages/Checkout';
import AdminDashboard from './pages/AdminDashboard';
import './index.css';

const Wordmark = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
    <svg width="24" height="24" viewBox="0 0 24 24" fill="var(--verde-oliva)" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2C7 2 3 6 3 11C3 14 5 17 8 19L12 22L16 19C19 17 21 14 21 11C21 6 17 2 12 2ZM12 17L9 14.5C7 13 6 11.5 6 10C6 7 8.5 5 11.5 5C12.5 5 13.5 5.5 14 6C14.5 5.5 15.5 5 16.5 5C19.5 5 22 7 22 10C22 11.5 21 13 19 14.5L12 17Z" />
    </svg>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}>
      <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: '1.8rem', color: 'var(--verde-bosque)', letterSpacing: '1px' }}>ECO</span>
      <span style={{ fontFamily: "'Playfair Display', serif", fontStyle: 'italic', fontSize: '1.4rem', color: 'var(--cafe-madera)' }}>Tiquicia</span>
    </div>
  </div>
);

const Header = () => {
  const [showMenu, setShowMenu] = useState(false);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const [cartCount, setCartCount] = useState(0);

  const updateCartCount = () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const count = cart.reduce((acc: number, item: any) => acc + item.cantidad, 0);
    setCartCount(count);
  };

  React.useEffect(() => {
    updateCartCount();
    window.addEventListener('cartUpdated', updateCartCount);

    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };

    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('cartUpdated', updateCartCount);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const fetchCategories = () => {
    fetch('/api/productos')
      .then(res => res.json())
      .then(data => {
        const cats = Array.from(new Set((data || []).map((p: any) => p.categoria))).filter(Boolean);
        setCategorias(cats as string[]);
      })
      .catch(console.error);
  };

  React.useEffect(() => {
    fetchCategories();
    window.addEventListener('productsUpdated', fetchCategories);
    return () => window.removeEventListener('productsUpdated', fetchCategories);
  }, []);

  return (
    <>
      <React.Fragment>
        {showMenu && (
          <script dangerouslySetInnerHTML={{
            __html: `
            document.addEventListener('keydown', function(e) {
              if (e.key === 'Escape') {
                window.dispatchEvent(new CustomEvent('closeMobileMenu'));
              }
            });
          `}} />
        )}
      </React.Fragment>
      <header style={{
        backgroundColor: 'var(--crema-natural)',
        color: 'var(--verde-bosque)',
        padding: isMobile ? '0.75rem 0' : '1rem 0',
        position: 'relative',
        zIndex: 100
      }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.5rem' : '1.5rem' }}>
            <button
              onClick={() => setShowMenu(true)}
              style={{ background: 'none', border: 'none', color: 'var(--verde-bosque)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: isMobile ? '1.5rem' : '1rem', padding: '0.5rem' }}
            >
              <span style={{ lineHeight: 1 }}>☰</span> {!isMobile && 'Categorías'}
            </button>
            <Link to="/" style={{ textDecoration: 'none', transform: isMobile ? 'scale(0.85)' : 'none', transformOrigin: 'left center' }}>
              <Wordmark />
            </Link>
          </div>
          <nav style={{ display: 'flex', gap: isMobile ? '1rem' : '2rem', alignItems: 'center' }}>
            <Link to="/checkout" style={{ color: 'var(--verde-bosque)', textDecoration: 'none', fontWeight: '500', position: 'relative', display: 'flex', alignItems: 'center', fontSize: isMobile ? '1.5rem' : '1rem' }}>
              {isMobile ? '🛒' : 'Carrito'}
              {cartCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: isMobile ? '-5px' : '-10px',
                  right: isMobile ? '-8px' : '-16px',
                  backgroundColor: 'var(--verde-salvia)',
                  color: 'var(--blanco)',
                  borderRadius: '50%',
                  width: '18px',
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.65rem',
                  fontWeight: 'bold',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }}>
                  {cartCount}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>

      {/* Fullscreen Mobile Menu */}
      {showMenu && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'var(--crema-natural)',
          zIndex: 10001,
          display: 'flex',
          flexDirection: 'column',
          overflowX: 'hidden',
          width: '100vw',
          maxWidth: '100vw',
        }}>
          {/* Header con X - siempre visible, no hace scroll */}
          <div style={{
            position: 'sticky',
            top: 0,
            zIndex: 10002,
            backgroundColor: 'var(--crema-natural)',
            padding: '1rem 1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(0,0,0,0.08)',
            flexShrink: 0,
          }}>
            <Wordmark />
            <button
              onClick={() => setShowMenu(false)}
              aria-label="Cerrar menú"
              style={{
                background: 'rgba(0,0,0,0.06)',
                border: 'none',
                borderRadius: '50%',
                width: '44px',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.4rem',
                color: 'var(--verde-bosque)',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >✕</button>
          </div>

          {/* Contenido del menú con scroll vertical */}
          <div style={{ padding: '2rem 1.5rem', flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--verde-oliva)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '0.9rem' }}>Navegación</h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <li><Link to="/" onClick={() => setShowMenu(false)} style={{ fontSize: '1.2rem', color: 'var(--negro-carbon)', fontWeight: 'bold' }}>Inicio</Link></li>
              <li><Link to="/catalogo" onClick={() => setShowMenu(false)} style={{ fontSize: '1.2rem', color: 'var(--negro-carbon)', fontWeight: 'bold' }}>Todas las categorías</Link></li>
              {categorias.map(cat => (
                <li key={cat}><Link to={`/catalogo?categoria=${encodeURIComponent(cat)}`} onClick={() => setShowMenu(false)} style={{ fontSize: '1.2rem', color: 'var(--cafe-madera)' }}>{cat}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
};

const Footer = () => {
  const [clicks, setClicks] = useState(0);
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleFooterClick = () => {
    setClicks(c => {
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
        body: JSON.stringify({ usuario: email, password })
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('adminToken', data.token);
        window.location.href = '/admin';
      } else {
        alert(data.message || 'Credenciales incorrectas');
      }
    } catch (e) {
      alert('Error en login');
    }
  };

  return (
    <>
      <footer style={{ backgroundColor: 'var(--verde-bosque)', color: 'var(--crema-natural)', padding: '4rem 0 6rem 0', marginTop: '4rem' }}>
        <div className="container">
          <div className="footer-grid" style={{ marginBottom: '3rem', alignItems: 'start' }}>
            {/* Columna 1 */}
            <div>
              <div style={{ filter: 'brightness(0) invert(1)', marginBottom: '1rem' }}>
                <Wordmark />
              </div>
              <p style={{ color: 'var(--verde-salvia)', fontSize: '0.95rem' }}>Diseños que conectan naturaleza y calidad.</p>
            </div>

            {/* Columna 2 */}
            <div>
              <h4 style={{ color: 'var(--beige-arena)', marginBottom: '1rem', fontFamily: "'Inter', sans-serif", fontWeight: 600 }}>Enlaces Rápidos</h4>
              <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <li><Link to="/catalogo" style={{ color: 'var(--verde-salvia)', textDecoration: 'none' }}>Catálogo</Link></li>
                <li><Link to="/" style={{ color: 'var(--verde-salvia)', textDecoration: 'none' }}>Sobre Nosotros</Link></li>
                <li><Link to="/" style={{ color: 'var(--verde-salvia)', textDecoration: 'none' }}>Preguntas Frecuentes</Link></li>
              </ul>
            </div>

            {/* Columna 3 */}
            <div>
              <h4 style={{ color: 'var(--beige-arena)', marginBottom: '1rem', fontFamily: "'Inter', sans-serif", fontWeight: 600 }}>Categorías</h4>
              <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <li><Link to="/catalogo?categoria=Muebles" style={{ color: 'var(--verde-salvia)', textDecoration: 'none' }}>Muebles</Link></li>
                <li><Link to="/catalogo?categoria=Cajas%20decorativas" style={{ color: 'var(--verde-salvia)', textDecoration: 'none' }}>Cajas Decorativas</Link></li>
                <li><Link to="/catalogo?categoria=Cajas%20para%20verduras" style={{ color: 'var(--verde-salvia)', textDecoration: 'none' }}>Cajones para Verduras</Link></li>
              </ul>
            </div>

            {/* Columna 4 */}
            <div>
              <h4 style={{ color: 'var(--beige-arena)', marginBottom: '1rem', fontFamily: "'Inter', sans-serif", fontWeight: 600 }}>Síguenos</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--verde-salvia)' }}>
                <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>Instagram</a>
                <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>Facebook</a>
                <a href="#" style={{ color: 'inherit', textDecoration: 'none' }}>WhatsApp</a>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '2rem', textAlign: 'center' }}>
            <p
              onClick={handleFooterClick}
              style={{ fontSize: '0.85rem', color: 'var(--verde-salvia)', cursor: 'default', userSelect: 'none' }}
            >
              © {new Date().getFullYear()} Eco Tiquisia. San José, Costa Rica.
            </p>
          </div>
        </div>
      </footer>

      {showLogin && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--blanco)', zIndex: 9999, display: 'flex' }}>
          <button onClick={() => setShowLogin(false)} style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', background: 'var(--crema-natural)', border: 'none', fontSize: '1.5rem', cursor: 'pointer', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', zIndex: 10 }}>×</button>

          <div className="login-image-panel"></div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '3rem' }}>
            <div style={{ width: '100%', maxWidth: '400px' }}>
              <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                <h2 style={{ color: 'var(--verde-bosque)', fontSize: '2.5rem', fontFamily: "'Playfair Display', serif", margin: 0 }}>Eco Tiquisia</h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--verde-oliva)', textTransform: 'uppercase', letterSpacing: '2px', marginTop: '0.5rem' }}>Portal Administrativo</p>
              </div>
              <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--verde-bosque)', display: 'block', marginBottom: '0.5rem' }}>CORREO ELECTRÓNICO</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #ddd', backgroundColor: '#f9f9f9' }} placeholder="admin@ecotiquisia.com" />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--verde-bosque)', display: 'block', marginBottom: '0.5rem' }}>CONTRASEÑA</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '1rem', borderRadius: '8px', border: '1px solid #ddd', backgroundColor: '#f9f9f9' }} placeholder="••••••••" />
                </div>
                <button type="submit" className="btn-primary" style={{ marginTop: '1rem', padding: '1rem', fontSize: '1rem', backgroundColor: '#1a2b1f', color: '#fff', border: 'none', borderRadius: '8px' }}>Ingresar al Sistema ➔</button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  if (!localStorage.getItem('adminToken')) {
    return <div style={{ padding: '3rem', textAlign: 'center' }}><h2>Acceso Denegado</h2><Link to="/">Volver al Inicio</Link></div>;
  }
  return <>{children}</>;
};

const AppContent = () => {
  const [toast, setToast] = useState<{ message: string, show: boolean, fade: boolean }>({ message: '', show: false, fade: false });
  const location = useLocation();

  React.useEffect(() => {
    const handleToast = (e: any) => {
      setToast({ message: e.detail, show: true, fade: false });
      setTimeout(() => {
        setToast(prev => ({ ...prev, fade: true }));
        setTimeout(() => setToast({ message: '', show: false, fade: false }), 500);
      }, 3000);
    };
    window.addEventListener('showToast', handleToast);
    return () => window.removeEventListener('showToast', handleToast);
  }, []);

  // Verificar si estamos en checkout o product detail en móvil
  const isMobile = window.innerWidth <= 768;
  const hasStickyBottomBar = isMobile && (location.pathname.includes('/checkout') || location.pathname.includes('/producto/'));
  const isAdmin = location.pathname === '/admin';

  // En modo admin, renderizar solo el dashboard sin header/footer
  if (isAdmin) {
    return (
      <>
        {toast.show && (
          <div className={`toast ${toast.fade ? 'fade-out' : ''}`} style={{
            position: 'fixed', top: '2rem', right: '2rem', zIndex: 10000,
            backgroundColor: 'var(--crema-natural)', color: 'var(--negro-carbon)',
            padding: '1rem 1.5rem', borderRadius: '8px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
            borderLeft: '4px solid var(--verde-bosque)', display: 'flex', alignItems: 'center', gap: '0.75rem',
            fontWeight: '500'
          }}>
            <span style={{ color: 'var(--verde-bosque)', fontSize: '1.2rem' }}>✓</span>
            {toast.message}
          </div>
        )}
        <Routes>
          <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        </Routes>
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', paddingBottom: hasStickyBottomBar ? '80px' : '0' }}>
      {toast.show && (
        <div className={`toast ${toast.fade ? 'fade-out' : ''}`} style={{
          position: 'fixed', top: '2rem', right: '2rem', zIndex: 10000,
          backgroundColor: 'var(--crema-natural)', color: 'var(--negro-carbon)',
          padding: '1rem 1.5rem', borderRadius: '8px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
          borderLeft: '4px solid var(--verde-bosque)', display: 'flex', alignItems: 'center', gap: '0.75rem',
          fontWeight: '500'
        }}>
          <span style={{ color: 'var(--verde-bosque)', fontSize: '1.2rem' }}>✓</span>
          {toast.message}
        </div>
      )}
      <Header />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/producto/:id" element={<ProductDetail />} />
          <Route path="/checkout" element={<Checkout />} />
        </Routes>
      </main>
      <Footer />

      {/* Floating WhatsApp Button */}
      <a
        href="https://wa.me/50688888888?text=Hola,%20me%20gustar%C3%ADa%20hacer%20una%20consulta%20sobre%20Eco%20Tiquisia"
        target="_blank"
        rel="noreferrer"
        style={{
          position: 'fixed',
          bottom: hasStickyBottomBar ? '100px' : '2rem',
          right: '1.5rem',
          backgroundColor: '#25D366',
          color: 'white',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
          zIndex: 9998,
          textDecoration: 'none',
          fontSize: '2rem',
          transition: 'bottom 0.3s ease'
        }}
        title="Contáctanos por WhatsApp"
      >
        <svg viewBox="0 0 32 32" width="32" height="32" fill="currentColor">
          <path d="M16.082 1.487c-8.087 0-14.646 6.559-14.646 14.646 0 2.585.672 5.109 1.946 7.337L1.319 30.513l7.213-2.062c2.146 1.161 4.567 1.776 7.054 1.776h.005c8.084 0 14.643-6.559 14.643-14.646 0-3.918-1.526-7.6-4.296-10.37s-6.452-4.294-10.37-4.294zM16.082 27.67c-2.189 0-4.336-.588-6.216-1.704l-.446-.264-4.619 1.32.122-4.502-.29-.461a12.115 12.115 0 0 1-1.854-6.425c0-6.685 5.441-12.126 12.126-12.126 3.24 0 6.284 1.262 8.575 3.553 2.291 2.291 3.553 5.335 3.553 8.575 0 6.684-5.441 12.125-12.126 12.125h-.006l.006-.006v.006zm6.65-9.088c-.364-.183-2.152-1.062-2.486-1.183-.334-.122-.577-.183-.82.183-.243.364-.941 1.183-1.154 1.426-.213.243-.425.274-.789.091-.364-.182-1.536-.566-2.928-1.805-1.082-1.026-1.814-2.293-2.027-2.658-.213-.365-.022-.562.16-.743.164-.164.364-.426.547-.639.182-.213.243-.365.365-.609.122-.243.061-.456-.031-.639-.091-.182-.82-1.979-1.124-2.709-.295-.71-.595-.614-.82-.625-.213-.01-.456-.011-.699-.011-.243 0-.638.091-.972.456-.334.365-1.275 1.247-1.275 3.042 0 1.795 1.306 3.53 1.488 3.774.182.244 2.57 3.924 6.225 5.503.871.378 1.551.603 2.081.772.876.279 1.674.24 2.3.146.702-.106 2.152-.88 2.455-1.732.304-.852.304-1.583.213-1.734-.091-.153-.334-.244-.698-.427z" />
        </svg>
      </a>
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
