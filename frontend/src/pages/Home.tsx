import React, { useEffect, useState, useRef, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils';

// Componente para revelado suave al scroll
const RevealSection = ({ children, className = '' }: { children: ReactNode, className?: string }) => {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    
    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={domRef} className={`reveal-section ${isVisible ? 'visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

// Elemento de firma (Ramita)
const SectionDivider = () => (
  <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
    <svg width="40" height="40" viewBox="0 0 24 24" fill="var(--verde-oliva)" style={{ opacity: 0.5 }}>
      <path d="M12 2C7 2 3 6 3 11C3 14 5 17 8 19L12 22L16 19C19 17 21 14 21 11C21 6 17 2 12 2ZM12 17L9 14.5C7 13 6 11.5 6 10C6 7 8.5 5 11.5 5C12.5 5 13.5 5.5 14 6C14.5 5.5 15.5 5 16.5 5C19.5 5 22 7 22 10C22 11.5 21 13 19 14.5L12 17Z"/>
    </svg>
  </div>
);

// Componente para contadores animados
const CountUp = ({ end, duration = 2000, suffix = '', decimals = 0 }: { end: number, duration?: number, suffix?: string, decimals?: number }) => {
  const [count, setCount] = useState(0);
  const domRef = useRef<HTMLSpanElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          let startTimestamp: number | null = null;
          const step = (timestamp: number) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            const easeOutProgress = progress * (2 - progress);
            setCount(easeOutProgress * end);
            if (progress < 1) {
              window.requestAnimationFrame(step);
            }
          };
          window.requestAnimationFrame(step);
        }
      });
    }, { threshold: 0.1 });
    
    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, [end, duration, hasAnimated]);

  return <span ref={domRef}>{count.toFixed(decimals)}{suffix}</span>;
};

const Home = () => {
  const [config, setConfig] = useState<any>(null);
  const [productos, setProductos] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewForm, setReviewForm] = useState({ nombreCliente: '', ciudad: '', calificacion: 5, comentario: '' });
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    fetch('/api/config')
      .then(res => res.json())
      .then(data => setConfig(data))
      .catch(console.error);
      
    fetch('/api/productos')
      .then(res => res.json())
      .then(data => setProductos(data))
      .catch(console.error);

    fetch('/api/reviews/aprobadas')
      .then(res => res.json())
      .then(data => setReviews(data))
      .catch(console.error);
  }, []);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewForm)
      });
      setShowReviewModal(false);
      setReviewForm({ nombreCliente: '', ciudad: '', calificacion: 5, comentario: '' });
      window.dispatchEvent(new CustomEvent('showToast', { detail: '¡Gracias por tu reseña! Está en revisión para ser publicada.' }));
    } catch (err) {
      alert('Error enviando reseña');
    }
  };

  if (!config) return <div className="container py-2 text-center">Cargando...</div>;

  const faqs = [
    { q: '¿Realizan envíos a todo el país?', a: 'Sí, enviamos a toda Costa Rica mediante Correos de Costa Rica o encomiendas según la zona y el volumen del pedido.' },
    { q: '¿Cuáles son los métodos de pago aceptados?', a: 'Aceptamos pagos por SINPE Móvil y transferencia bancaria a cuentas del BCR. Al finalizar tu compra, recibirás los detalles para adjuntar tu comprobante.' },
    { q: '¿Cuánto tiempo tarda en llegar mi pedido?', a: 'Para productos en stock, el envío toma entre 2 y 4 días hábiles. Para productos bajo pedido o personalizados, el tiempo de elaboración se coordina directamente.' },
    { q: '¿Cómo debo cuidar mis muebles de madera?', a: 'Recomendamos limpiarlos con un paño ligeramente húmedo, evitar el uso de químicos abrasivos y aplicar aceite mineral o cera para madera cada 6 meses para mantener su hidratación natural.' }
  ];

  return (
    <div>
      {/* Hero Section */}
      <section style={{
        backgroundImage: config.hero_file ? `url(${config.hero_file})` : '/uploads/hero_young.png',
        backgroundSize: 'cover',
        backgroundPosition: isMobile ? 'top center' : 'center',
        backgroundColor: 'var(--negro-carbon)',
        position: 'relative',
        minHeight: isMobile ? '70vh' : '85vh',
        display: 'flex',
        alignItems: isMobile ? 'flex-end' : 'center',
        overflow: 'hidden'
      }}>
        {/* Gradiente: en móvil de abajo hacia arriba, en desktop de izquierda a derecha */}
        <div style={{
          position: 'absolute',
          inset: 0,
          background: isMobile
            ? 'linear-gradient(to top, rgba(10,10,10,0.92) 0%, rgba(10,10,10,0.5) 50%, rgba(0,0,0,0) 100%)'
            : 'linear-gradient(to right, rgba(10,10,10,0.85) 0%, rgba(10,10,10,0.6) 45%, rgba(10,10,10,0.1) 70%, rgba(0,0,0,0) 100%)',
          zIndex: 1
        }} />
        <div className="container" style={{ position: 'relative', zIndex: 2, width: '100%', paddingBottom: isMobile ? '2.5rem' : '0' }}>
          <div style={{ maxWidth: isMobile ? '100%' : '48%', textAlign: 'left' }}>
            <h1 className="animate-fade-in-up delay-100" style={{ fontSize: isMobile ? '1.9rem' : '3.8rem', marginBottom: '0.8rem', color: 'var(--crema-natural)', lineHeight: '1.15' }}>
              {config.textos?.heroTitulo || 'Diseños que conectan naturaleza y calidad.'}
            </h1>
            <p className="animate-fade-in-up delay-300" style={{ fontSize: isMobile ? '0.95rem' : '1.2rem', marginBottom: '1.5rem', color: 'var(--beige-arena)' }}>
              {config.textos?.heroTexto || 'Productos artesanales costarricenses, elaborados con maderas seleccionadas de forma sostenible.'}
            </p>
            <Link to="/catalogo" className="btn-primary" style={{ backgroundColor: 'var(--beige-arena)', color: 'var(--verde-bosque)', padding: isMobile ? '0.8rem 1.5rem' : '1rem 2.5rem', fontSize: '1rem', display: isMobile ? 'block' : 'inline-block', width: isMobile ? '100%' : 'auto', textAlign: 'center' }}>
              Ver Catálogo
            </Link>
          </div>
        </div>
      </section>


      {/* Valores de Marca */}
      <div style={{ backgroundColor: 'var(--crema-natural)', padding: '1rem 0', borderBottom: '1px solid rgba(0,0,0,0.05)', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
        <div className="container text-center">
          <p style={{ 
            fontFamily: "'Inter', sans-serif", 
            fontWeight: 300, 
            letterSpacing: '4px', 
            color: 'var(--verde-bosque)',
            fontSize: '0.85rem'
          }}>
            NATURAL <span style={{ color: 'var(--verde-oliva)', margin: '0 0.5rem' }}>•</span> SOSTENIBLE <span style={{ color: 'var(--verde-oliva)', margin: '0 0.5rem' }}>•</span> SOFISTICADO <span style={{ color: 'var(--verde-oliva)', margin: '0 0.5rem' }}>•</span> AUTÉNTICO
          </p>
        </div>
      </div>

      <RevealSection>
        {/* Featured Products */}
        <section className="container py-2 my-2">
          <h2 className="text-center" style={{ marginBottom: '3rem', marginTop: '2rem' }}>Productos Destacados</h2>
          <div className="grid grid-cols-4">
            {productos.slice(0, 4).map((p: any) => (
              <div key={p.id} className="card-hover" style={{
                backgroundColor: 'var(--blanco)',
                borderRadius: '12px',
                boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative'
              }}>
                {p.oferta && <span style={{ position: 'absolute', top: '10px', left: '10px', backgroundColor: '#c5221f', color: '#fff', padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold', zIndex: 10 }}>¡OFERTA!</span>}
                <div style={{ overflow: 'hidden', height: '200px', borderRadius: '12px 12px 0 0' }}>
                  <img src={p.imagen} alt={p.nombre} className="card-img-zoom" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{p.nombre}</h3>
                  <p style={{ color: 'var(--cafe-madera)', fontWeight: 'bold', fontSize: '1.2rem', marginBottom: '1rem' }}>{formatPrice(p.precio)}</p>
                  <Link to={`/producto/${p.id}`} className="btn-secondary" style={{ marginTop: 'auto', padding: '0.5rem 1rem', width: '100%' }}>Ver Detalles</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </RevealSection>

      <SectionDivider />

      <RevealSection>
        {/* Categorías Destacadas */}
      <section style={{ backgroundColor: 'var(--verde-bosque)', padding: '5rem 1rem', color: 'var(--blanco)' }}>
        <div className="container">
          <h2 className="text-center" style={{ color: 'var(--crema-natural)', marginBottom: '3rem' }}>Explora Nuestras Categorías</h2>
          <div className="grid grid-cols-3" style={{ gap: '2rem' }}>
            {/* Categoria 1 */}
            <Link to="/catalogo?categoria=Muebles" style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', height: '300px', display: 'block', textDecoration: 'none' }}>
              <img src="/uploads/mesa.png" alt="Muebles" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }} onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.05)')} onMouseOut={e => (e.currentTarget.style.transform = 'scale(1)')} />
              <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'flex-end', padding: '2rem' }}>
                <h3 style={{ color: 'var(--blanco)', margin: 0, fontSize: '1.8rem' }}>Muebles</h3>
              </div>
            </Link>
            {/* Categoria 2 */}
            <Link to="/catalogo?categoria=Cajas decorativas" style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', height: '300px', display: 'block', textDecoration: 'none' }}>
              <img src="/uploads/caja.png" alt="Cajas Decorativas" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }} onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.05)')} onMouseOut={e => (e.currentTarget.style.transform = 'scale(1)')} />
              <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'flex-end', padding: '2rem' }}>
                <h3 style={{ color: 'var(--blanco)', margin: 0, fontSize: '1.8rem' }}>Cajas Decorativas</h3>
              </div>
            </Link>
            {/* Categoria 3 */}
            <Link to="/catalogo?categoria=Cajas para verduras" style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', height: '300px', display: 'block', textDecoration: 'none' }}>
              <img src="/uploads/cajon.png" alt="Cajones para Verduras" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }} onMouseOver={e => (e.currentTarget.style.transform = 'scale(1.05)')} onMouseOut={e => (e.currentTarget.style.transform = 'scale(1)')} />
              <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'flex-end', padding: '2rem' }}>
                <h3 style={{ color: 'var(--blanco)', margin: 0, fontSize: '1.8rem', lineHeight: '1.2' }}>Cajones para Verduras</h3>
              </div>
            </Link>
          </div>
        </div>
      </section>
      </RevealSection>

      {/* Trust Bar (Franja de confianza) */}
      <div style={{ backgroundColor: 'var(--beige-arena)', padding: '2rem 0' }}>
        <div className="container grid grid-cols-4 text-center">
          <div>
            <div style={{ fontSize: '2rem', color: 'var(--verde-bosque)', marginBottom: '0.5rem' }}>🚚</div>
            <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--negro-carbon)' }}>Envíos a todo Costa Rica</p>
          </div>
          <div>
            <div style={{ fontSize: '2rem', color: 'var(--verde-bosque)', marginBottom: '0.5rem' }}>💳</div>
            <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--negro-carbon)' }}>Pago seguro por SINPE</p>
          </div>
          <div>
            <div style={{ fontSize: '2rem', color: 'var(--verde-bosque)', marginBottom: '0.5rem' }}>👐</div>
            <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--negro-carbon)' }}>100% hecho a mano</p>
          </div>
          <div>
            <div style={{ fontSize: '2rem', color: 'var(--verde-bosque)', marginBottom: '0.5rem' }}>🌳</div>
            <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--negro-carbon)' }}>Madera sostenible</p>
          </div>
        </div>
      </div>

      <SectionDivider />

      <RevealSection>
      {/* Testimonios */}
      <section className="container py-2 my-2" style={{ marginTop: '5rem' }}>
        <h2 className="text-center" style={{ marginBottom: '1rem' }}>Lo que dicen nuestros clientes</h2>
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <button onClick={() => setShowReviewModal(true)} className="btn-secondary">Dejar una reseña</button>
        </div>
        
        {reviews.length === 0 ? (
          <p className="text-center" style={{ color: 'var(--verde-salvia)', fontStyle: 'italic' }}>Aún no hay reseñas. ¡Sé el primero en dejarnos una!</p>
        ) : (
          <div className="grid grid-cols-3" style={{ gap: '2rem' }}>
            {reviews.slice(0, 6).map((r, i) => (
              <div key={i} style={{ backgroundColor: 'var(--blanco)', padding: '2.5rem 2rem', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                <div style={{ color: 'var(--verde-oliva)', fontSize: '1.3rem', marginBottom: '1.5rem', letterSpacing: '2px' }}>
                  {'★'.repeat(r.calificacion)}{'☆'.repeat(5 - r.calificacion)}
                </div>
                <p style={{ fontStyle: 'italic', marginBottom: '2rem', color: 'var(--verde-oliva)', flex: 1 }}>"{r.comentario}"</p>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: 'auto' }}>
                  <div style={{ 
                    width: '45px', height: '45px', borderRadius: '50%', backgroundColor: 'var(--verde-salvia)', 
                    color: 'var(--blanco)', display: 'flex', alignItems: 'center', justifyContent: 'center', 
                    fontSize: '1.2rem', fontWeight: 'bold' 
                  }}>
                    {r.nombreCliente.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <h4 style={{ color: 'var(--verde-bosque)', margin: 0 }}>{r.nombreCliente}</h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>{r.ciudad}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      </RevealSection>

      <RevealSection>
      {/* About Section */}
      <section style={{ backgroundColor: 'var(--crema-natural)', padding: '6rem 1rem' }}>
        <div className="container grid grid-cols-2" style={{ alignItems: 'center', gap: '4rem' }}>
          <div>
            <h2 style={{ marginBottom: '1.5rem', fontSize: '2.5rem' }}>{config.textos?.nosotrosTitulo || 'Sobre Nosotros'}</h2>
            <p style={{ fontSize: '1.1rem', lineHeight: '1.8' }}>{config.textos?.nosotrosTexto || 'Somos una empresa dedicada a la elaboración de productos de madera de alta calidad, combinando técnicas artesanales con un diseño moderno. Cada pieza que creamos cuenta una historia única, trabajando en armonía con la naturaleza.'}</p>
          </div>
          <div>
            {config.nosotros_file && (
              <img src={config.nosotros_file} alt="Sobre Nosotros" style={{ width: '100%', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
            )}
          </div>
        </div>
      </section>
      </RevealSection>

      <RevealSection>
      {/* FAQ Section (Movida al final) */}
      <section style={{ backgroundColor: 'var(--beige-arena)', padding: '4rem 1rem 1rem 1rem' }}>
        <div className="container" style={{ maxWidth: '800px' }}>
          <h2 className="text-center" style={{ marginBottom: '3rem' }}>Preguntas Frecuentes</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {faqs.map((faq, index) => (
              <div key={index} style={{ backgroundColor: 'var(--blanco)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                <button 
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                  style={{ width: '100%', padding: '1.5rem', textAlign: 'left', background: 'none', border: 'none', fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--verde-bosque)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                >
                  {faq.q}
                  <span style={{ transform: openFaq === index ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.3s ease' }}>▼</span>
                </button>
                {openFaq === index && (
                  <div style={{ padding: '0 1.5rem 1.5rem 1.5rem', color: 'var(--verde-oliva)' }}>
                    <p style={{ margin: 0, lineHeight: '1.6' }}>{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      </RevealSection>

      <RevealSection>
      {/* Contadores Animados */}
      <section style={{ backgroundColor: 'var(--crema-natural)', padding: '2rem 0', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
        <div className="container grid grid-cols-3 text-center" style={{ maxWidth: '900px' }}>
          <div style={{ padding: isMobile ? '1rem 0' : '0 2rem', borderRight: isMobile ? 'none' : '1px solid rgba(107, 78, 52, 0.2)', borderBottom: isMobile ? '1px solid rgba(107, 78, 52, 0.2)' : 'none' }}>
            <div style={{ fontSize: '2.3rem', color: 'var(--cafe-madera)', fontFamily: "'Playfair Display', serif", marginBottom: '0.5rem', lineHeight: 1 }}>
              <CountUp end={5} suffix="+" />
            </div>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--verde-oliva)', letterSpacing: '2px', textTransform: 'uppercase' }}>Años de Experiencia</p>
          </div>
          
          <div style={{ padding: isMobile ? '1rem 0' : '0 2rem', borderRight: isMobile ? 'none' : '1px solid rgba(107, 78, 52, 0.2)', borderBottom: isMobile ? '1px solid rgba(107, 78, 52, 0.2)' : 'none' }}>
            <div style={{ fontSize: '2.3rem', color: 'var(--cafe-madera)', fontFamily: "'Playfair Display', serif", marginBottom: '0.5rem', lineHeight: 1 }}>
              <CountUp end={1000} suffix="+" />
            </div>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--verde-oliva)', letterSpacing: '2px', textTransform: 'uppercase' }}>Clientes Satisfechos</p>
          </div>
          
          <div style={{ padding: '0 2rem' }}>
            <div style={{ fontSize: '2.3rem', color: 'var(--cafe-madera)', fontFamily: "'Playfair Display', serif", marginBottom: '0.5rem', lineHeight: 1 }}>
              <CountUp end={4.9} decimals={1} />
            </div>
            <div style={{ color: '#F59E0B', fontSize: '0.9rem', marginBottom: '0.25rem' }}>★★★★★</div>
            <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--verde-oliva)', letterSpacing: '2px', textTransform: 'uppercase' }}>Calificación Promedio</p>
          </div>
        </div>
      </section>
      </RevealSection>

      {/* Modal de Reseña */}
      {showReviewModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: 'var(--blanco)', padding: '2rem', borderRadius: '12px', width: '100%', maxWidth: '500px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>Dejar una reseña</h2>
            <form onSubmit={handleReviewSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Tu Nombre</label>
                <input required style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={reviewForm.nombreCliente} onChange={e => setReviewForm({...reviewForm, nombreCliente: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Ciudad / Provincia</label>
                <input required style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} placeholder="Ej: San José" value={reviewForm.ciudad} onChange={e => setReviewForm({...reviewForm, ciudad: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Calificación</label>
                <select style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={reviewForm.calificacion} onChange={e => setReviewForm({...reviewForm, calificacion: Number(e.target.value)})}>
                  <option value={5}>5 Estrellas (Excelente)</option>
                  <option value={4}>4 Estrellas (Muy Bueno)</option>
                  <option value={3}>3 Estrellas (Bueno)</option>
                  <option value={2}>2 Estrellas (Regular)</option>
                  <option value={1}>1 Estrella (Malo)</option>
                </select>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Tu Comentario</label>
                <textarea required style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)', minHeight: '100px' }} value={reviewForm.comentario} onChange={e => setReviewForm({...reviewForm, comentario: e.target.value})} />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: '1rem' }}>Enviar Reseña</button>
                <button type="button" onClick={() => setShowReviewModal(false)} className="btn-secondary" style={{ padding: '1rem' }}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
