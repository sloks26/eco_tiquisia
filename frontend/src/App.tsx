import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Route, BrowserRouter as Router, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { useCategories } from './hooks/useCategories';
import { useIsMobile } from './hooks/useIsMobile';
import { getWhatsAppUrl } from './utils';
import './index.css';

const Catalog = lazy(() => import('./pages/Catalog'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Checkout = lazy(() => import('./pages/Checkout'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

const AppContent = () => {
  const [toast, setToast] = useState<{ message: string; show: boolean; fade: boolean }>({
    message: '',
    show: false,
    fade: false,
  });
  const isMobile = useIsMobile();
  const categorias = useCategories(true);
  const location = useLocation();
  const fadeTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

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
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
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
    window.scrollTo({ top: 0, behavior: 'instant' });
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
        <ErrorBoundary>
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
        </ErrorBoundary>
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
        <ErrorBoundary>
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
        </ErrorBoundary>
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
