import React, { useEffect, useState, useRef, ReactNode, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, Search, Sparkles, Truck, ShieldCheck, Layers, ChevronDown, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductQuickViewModal from '../components/ProductQuickViewModal';
import { Product, getProductImages, getWhatsAppUrl, sortProductsForShowcase } from '../utils';

const RevealSection = ({ children, className = '' }: { children: ReactNode; className?: string }) => {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={domRef} className={`reveal-section ${isVisible ? 'visible' : ''} ${className}`}>
      {children}
    </div>
  );
};

const CountUp = ({ end, duration = 900, suffix = '', decimals = 0 }: { end: number; duration?: number; suffix?: string; decimals?: number }) => {
  const [count, setCount] = useState(end);
  const domRef = useRef<HTMLSpanElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCount(end);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            setHasAnimated(true);
            let startTimestamp: number | null = null;
            const startValue = end * 0.5;
            const step = (timestamp: number) => {
              if (!startTimestamp) startTimestamp = timestamp;
              const progress = Math.min((timestamp - startTimestamp) / duration, 1);
              const easeOutProgress = progress * (2 - progress);
              setCount(startValue + easeOutProgress * (end - startValue));
              if (progress < 1) {
                window.requestAnimationFrame(step);
              }
            };
            window.requestAnimationFrame(step);
          }
        });
      },
      { threshold: 0.1 }
    );
    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, [end, duration, hasAnimated]);

  return <span ref={domRef}>{count.toFixed(decimals)}{suffix}</span>;
};

const Home = () => {
  const [config, setConfig] = useState<any>(null);
  const [productos, setProductos] = useState<Product[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllInHome, setShowAllInHome] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewForm, setReviewForm] = useState({ nombreCliente: '', ciudad: '', calificacion: 5, comentario: '' });
  const reviewDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/config').then((r) => r.json()).catch(() => ({ textos: {} })),
      fetch('/api/productos').then((r) => r.json()).catch(() => []),
      fetch('/api/reviews/aprobadas').then((r) => r.json()).catch(() => []),
      fetch('/api/categorias').then((r) => r.json()).catch(() => [])
    ]).then(([cfgData, prodData, revData, catData]) => {
      setConfig(cfgData || { textos: {} });
      setProductos(Array.isArray(prodData) ? prodData : []);
      setReviews(Array.isArray(revData) ? revData : []);
      setCategorias(Array.isArray(catData) ? catData : []);
    });
  }, []);

  useEffect(() => {
    const dialog = reviewDialogRef.current;
    if (!dialog) return;
    if (showReviewModal && !dialog.open) {
      dialog.showModal();
    } else if (!showReviewModal && dialog.open) {
      dialog.close();
    }
  }, [showReviewModal]);

  const orderedProducts = useMemo(() => sortProductsForShowcase(productos), [productos]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of productos) {
      counts[p.categoria] = (counts[p.categoria] || 0) + 1;
    }
    return counts;
  }, [productos]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orderedProducts.filter((p) => {
      const matchCat = selectedCategory === 'Todas' || p.categoria === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q) ||
        (p.tipoMadera || '').toLowerCase().includes(q) ||
        (p.descripcion || '').toLowerCase().includes(q)
      );
    });
  }, [orderedProducts, selectedCategory, searchQuery]);

  const visibleProducts = showAllInHome ? filteredProducts : filteredProducts.slice(0, 12);

  const categoryCards = useMemo(() => {
    return categorias.map((cat) => {
      const catProds = orderedProducts.filter((p) => p.categoria === cat.nombre);
      const preferred = catProds[0];
      const img = getProductImages(preferred)[0] || '/uploads/caja.png';
      return {
        nombre: cat.nombre,
        count: catProds.length,
        imagen: img
      };
    });
  }, [categorias, orderedProducts]);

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
    } catch {
      alert('Error enviando reseña');
    }
  };

  const faqs = [
    {
      q: '¿Realizan envíos a todo Costa Rica?',
      a: 'Sí, enviamos a todo el país mediante Correos de Costa Rica o encomienda según la zona y el volumen del pedido.'
    },
    {
      q: '¿Hacen grabado láser personalizado o pedidos al por mayor?',
      a: 'Sí. Personalizamos cajas de té, estuches de vino, bandejas y exhibidores con logotipos, iniciales o frases, y ofrecemos precio especial por mayor a partir de 6 unidades.'
    },
    {
      q: '¿Cuáles son los métodos de pago aceptados?',
      a: 'Aceptamos pagos por SINPE Móvil y transferencia bancaria. Al finalizar tu pedido en el carrito, recibirás los datos para adjuntar tu comprobante fácilmente.'
    },
    {
      q: '¿Cómo cuidar las piezas de madera natural?',
      a: 'Límpialas con un paño seco o ligeramente húmedo, evita la exposición directa prolongada al sol o humedad excesiva y aplica cera o aceite mineral cada 6 meses.'
    }
  ];

  if (!config) {
    return (
      <div className="container py-2" style={{ paddingBlock: '4rem' }}>
        <div className="hero-grid">
          <div>
            <div className="skeleton-text" style={{ width: '40%', height: '1.5rem', marginBottom: '1rem' }} />
            <div className="skeleton-text" style={{ width: '90%', height: '3.5rem', marginBottom: '1rem' }} />
            <div className="skeleton-text" style={{ width: '75%', height: '1.25rem', marginBottom: '2rem' }} />
            <div className="skeleton-box" style={{ width: '220px', height: '48px' }} />
          </div>
          <div className="skeleton-img" />
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* 1. Full-Bleed Photographic Hero + Signature Showcase Dock */}
      <section className="hero-photographic">
        <img
          src={config.hero_file || '/uploads/hero.png'}
          alt="Taller artesanal de Eco Tiquisia trabajando la madera"
          fetchPriority="high"
          loading="eager"
          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/uploads/hero.png'; }}
          className="hero-bg-img"
        />
        <div className="hero-scrim" aria-hidden="true" />

        <div className="container" style={{ position: 'relative', zIndex: 2, width: '100%' }}>
          <div className="hero-content-wrap">
            <span className="hero-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              Artesanía Costarricense · {productos.length}+ Modelos Disponibles
            </span>

            <h1 className="hero-title" style={{ whiteSpace: 'pre-line' }}>
              {config.textos?.heroTitulo || 'Diseños que conectan\nnaturaleza y calidad.'}
            </h1>

            <p className="hero-subtitle">
              {config.textos?.heroTexto ||
                'Productos artesanales costarricenses, elaborados con maderas seleccionadas de forma sostenible.'}
            </p>

            <div className="hero-ctas">
              <a
                href="#coleccion"
                className="btn-primary"
                style={{ backgroundColor: 'var(--beige-arena)', color: 'var(--verde-bosque)', borderColor: 'var(--beige-arena)' }}
              >
                <span>Ver Colección Completa</span>
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <a
                href={getWhatsAppUrl('Hola Eco Tiquisia, me gustaría cotizar cajas personalizadas o al por mayor.')}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
                style={{ color: 'var(--crema-natural)', borderColor: 'rgba(244, 241, 234, 0.45)', backgroundColor: 'rgba(20, 34, 25, 0.35)' }}
              >
                <MessageCircle size={17} aria-hidden="true" />
                <span>Cotizar Personalizado</span>
              </a>
            </div>

            <div className="hero-trust-strip">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Truck size={16} aria-hidden="true" /> Envíos a todo el país
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <ShieldCheck size={16} aria-hidden="true" /> Pago seguro SINPE
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <Layers size={16} aria-hidden="true" /> Grabado láser y por mayor
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Collection Explorer */}
      <section id="coleccion" className="container" style={{ paddingBlock: 'clamp(2.5rem, 5vw, 4rem)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: '1.25rem', marginBottom: '1.75rem' }}>
          <div>
            <p style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--verde-oliva)', marginBottom: '0.35rem' }}>
              Catálogo en Línea
            </p>
            <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', margin: 0 }}>
              Explora Nuestras Piezas
            </h2>
          </div>

          <div style={{ position: 'relative', minWidth: 'min(100%, 300px)', flex: '0 1 320px' }}>
            <Search size={17} aria-hidden="true" style={{ position: 'absolute', insetBlockStart: '50%', insetInlineStart: '0.95rem', transform: 'translateY(-50%)', color: 'var(--verde-oliva)', pointerEvents: 'none' }} />
            <label htmlFor="home-search" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
              Buscar producto
            </label>
            <input
              id="home-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowAllInHome(false);
              }}
              placeholder="Buscar caja, portabotellas, té..."
              style={{
                width: '100%',
                padding: '0.68rem 1rem 0.68rem 2.6rem',
                borderRadius: '999px',
                border: '1px solid var(--borde-suave)',
                backgroundColor: 'var(--blanco)',
                color: 'var(--negro-carbon)'
              }}
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="filter-pills" role="group" aria-label="Filtrar por categoría" style={{ marginBottom: '2rem' }}>
          <button
            type="button"
            className="filter-pill"
            aria-pressed={selectedCategory === 'Todas'}
            onClick={() => {
              setSelectedCategory('Todas');
              setShowAllInHome(false);
            }}
          >
            <span>Todas</span>
            <span style={{ opacity: 0.72, fontSize: '0.78rem' }}>({productos.length})</span>
          </button>

          {categorias.map((cat) => (
            <button
              key={cat._id || cat.nombre}
              type="button"
              className="filter-pill"
              aria-pressed={selectedCategory === cat.nombre}
              onClick={() => {
                setSelectedCategory(cat.nombre);
                setShowAllInHome(false);
              }}
            >
              <span>{cat.nombre}</span>
              <span style={{ opacity: 0.72, fontSize: '0.78rem' }}>({categoryCounts[cat.nombre] || 0})</span>
            </button>
          ))}
        </div>

        {visibleProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', backgroundColor: 'var(--blanco)', borderRadius: '16px', border: '1px solid var(--borde-suave)' }}>
            <p style={{ marginBottom: '1rem', color: 'var(--cafe-madera)', fontWeight: 500 }}>
              No encontramos piezas con ese filtro.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setSelectedCategory('Todas');
                setSearchQuery('');
              }}
            >
              Mostrar toda la colección
            </button>
          </div>
        ) : (
          <>
            <div className="products-grid">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1rem', marginTop: '2.5rem' }}>
              {filteredProducts.length > 12 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAllInHome((v) => !v)}
                >
                  {showAllInHome
                    ? 'Ver menos'
                    : `Mostrar los ${filteredProducts.length} diseños aquí`}
                </button>
              )}
              <Link
                to={selectedCategory === 'Todas' ? '/catalogo' : `/catalogo?categoria=${encodeURIComponent(selectedCategory)}`}
                className="btn-primary"
              >
                <span>Abrir catálogo completo</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* 3. All 4 Categories Showcase */}
      <RevealSection>
        <section style={{ backgroundColor: 'var(--crema-natural)', paddingBlock: 'clamp(3rem, 5vw, 4.5rem)', borderBlock: '1px solid var(--borde-suave)' }}>
          <div className="container">
            <div style={{ textAlign: 'center', maxWidth: '60ch', marginInline: 'auto', marginBottom: '2.5rem' }}>
              <p style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--verde-oliva)', marginBottom: '0.4rem' }}>
                Organización &amp; Diseño
              </p>
              <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.4rem)', marginBottom: '0.6rem' }}>
                Compra por Categoría
              </h2>
              <p style={{ color: '#4B5048' }}>
                Encuentra la pieza exacta según el espacio o propósito que necesites.
              </p>
            </div>

            <div className="categories-grid">
              {categoryCards.map((cat) => (
                <Link
                  key={cat.nombre}
                  to={`/catalogo?categoria=${encodeURIComponent(cat.nombre)}`}
                  className="category-card"
                >
                  <img
                    src={cat.imagen}
                    alt={cat.nombre}
                    width={768}
                    height={1024}
                    loading="lazy"
                  />
                  <div className="category-card-overlay">
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--beige-arena)' }}>
                      {cat.count} {cat.count === 1 ? 'producto' : 'productos'}
                    </span>
                    <h3 style={{ color: 'var(--blanco)', fontSize: '1.45rem', margin: '0.25rem 0 0.5rem' }}>
                      {cat.nombre}
                    </h3>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--crema-natural)' }}>
                      Explorar <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>

      {/* 4. Custom Laser Engraving & Corporate Orders Banner */}
      <RevealSection>
        <section className="container" style={{ paddingBlock: 'clamp(3rem, 5vw, 4.5rem)' }}>
          <div style={{
            backgroundColor: 'var(--verde-bosque)',
            color: 'var(--crema-natural)',
            borderRadius: '24px',
            padding: 'clamp(1.75rem, 4vw, 3.5rem)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
            gap: '2.5rem',
            alignItems: 'center',
            overflow: 'hidden'
          }}>
            <div>
              <span style={{
                display: 'inline-block',
                backgroundColor: 'rgba(220, 201, 166, 0.16)',
                color: 'var(--beige-arena)',
                padding: '0.35rem 0.85rem',
                borderRadius: '999px',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '1rem'
              }}>
                Personalización &amp; Eventos
              </span>
              <h2 style={{ color: 'var(--crema-natural)', fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', marginBottom: '1rem' }}>
                Grabado Láser y Ventas al por Mayor
              </h2>
              <p style={{ color: 'var(--beige-arena)', lineHeight: 1.7, marginBottom: '1.5rem', maxWidth: '50ch' }}>
                Personalizamos cajas de té, estuches para vino, bandejas de desayuno, exhibidores comerciales y cofres con el logotipo de tu empresa, iniciales o dedicatoria especial. Precios especiales a partir de 6 unidades.
              </p>
              <a
                href={getWhatsAppUrl('Hola Eco Tiquisia, quiero cotizar cajas con grabado láser personalizado o pedido al por mayor.')}
                target="_blank"
                rel="noreferrer"
                className="btn-primary"
                style={{ backgroundColor: 'var(--beige-arena)', color: 'var(--verde-bosque)', borderColor: 'var(--beige-arena)' }}
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>Cotizar mi diseño por WhatsApp</span>
              </a>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div style={{ borderRadius: '16px', overflow: 'hidden', aspectRatio: '3 / 4', boxShadow: '0 12px 30px rgba(0,0,0,0.28)' }}>
                <img
                  src="/uploads/caja_te_grabada.png"
                  alt="Caja de té grabada con láser"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div style={{ borderRadius: '16px', overflow: 'hidden', aspectRatio: '3 / 4', boxShadow: '0 12px 30px rgba(0,0,0,0.28)', transform: 'translateY(12px)' }}>
                <img
                  src="/uploads/estuche_teca_broche_1.jpg"
                  alt="Estuche de madera veteada personalizado con iniciales"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* 5. Sobre Nosotros & Métricas */}
      <RevealSection>
        <section style={{ backgroundColor: 'var(--crema-natural)', paddingBlock: 'clamp(3rem, 5vw, 4.5rem)', borderTop: '1px solid var(--borde-suave)' }}>
          <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 'clamp(2rem, 4vw, 4rem)', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--verde-oliva)', marginBottom: '0.4rem' }}>
                Nuestro Taller
              </p>
              <h2 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', marginBottom: '1rem' }}>
                {config.textos?.nosotrosTitulo || 'Artesanía y Sostenibilidad'}
              </h2>
              <p style={{ fontSize: '1.05rem', lineHeight: 1.75, color: '#424840', marginBottom: '2rem' }}>
                {config.textos?.nosotrosTexto ||
                  'En Eco Tiquisia creamos piezas funcionales, resistentes y elegantes en madera seleccionada. Cada caja, huacal y mueble refleja dedicación artesanal costarricense.'}
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem', paddingTop: '1.5rem', borderTop: '1px solid var(--borde-suave)' }}>
                <div>
                  <div style={{ fontSize: '1.9rem', color: 'var(--cafe-madera)', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, lineHeight: 1 }}>
                    <CountUp end={5} suffix="+" />
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--verde-oliva)', fontWeight: 600, marginTop: '0.35rem' }}>Años creando en madera</p>
                </div>
                <div>
                  <div style={{ fontSize: '1.9rem', color: 'var(--cafe-madera)', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, lineHeight: 1 }}>
                    <CountUp end={1000} suffix="+" />
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--verde-oliva)', fontWeight: 600, marginTop: '0.35rem' }}>Clientes satisfechos</p>
                </div>
                <div>
                  <div style={{ fontSize: '1.9rem', color: 'var(--cafe-madera)', fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, lineHeight: 1 }}>
                    <CountUp end={4.9} decimals={1} suffix=" ★" />
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--verde-oliva)', fontWeight: 600, marginTop: '0.35rem' }}>Valoración promedio</p>
                </div>
              </div>
            </div>

            <div>
              <img
                src={config.nosotros_file || '/uploads/nosotros.png'}
                alt="Acabado artesanal en madera en el taller Eco Tiquisia"
                loading="lazy"
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/uploads/nosotros.png'; }}
                style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: '20px', boxShadow: 'var(--sombra-card-hover)' }}
              />
            </div>
          </div>
        </section>
      </RevealSection>

      {/* 6. Reseñas y Preguntas Frecuentes */}
      <section className="container" style={{ paddingBlock: 'clamp(3rem, 5vw, 4.5rem)' }}>
        {reviews.length > 0 ? (
          <div style={{ marginBottom: '4rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
              <div>
                <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', margin: 0 }}>Lo que dicen nuestros clientes</h2>
              </div>
              <button type="button" onClick={() => setShowReviewModal(true)} className="btn-secondary">
                Dejar una reseña
              </button>
            </div>

            <div className="grid grid-cols-3" style={{ gap: '1.5rem' }}>
              {reviews.slice(0, 6).map((r, i) => (
                <div key={i} style={{ backgroundColor: 'var(--blanco)', padding: '1.75rem', borderRadius: '16px', border: '1px solid var(--borde-suave)', boxShadow: 'var(--sombra-card)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ color: '#D97706', fontSize: '1.1rem', letterSpacing: '2px' }} aria-label={`${r.calificacion} de 5 estrellas`}>
                    {'★'.repeat(r.calificacion)}{'☆'.repeat(5 - r.calificacion)}
                  </div>
                  <p style={{ fontStyle: 'italic', color: '#424840', flex: 1 }}>"{r.comentario}"</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: 'var(--verde-bosque)', color: 'var(--blanco)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                      {r.nombreCliente.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{r.nombreCliente}</h4>
                      <span style={{ fontSize: '0.8rem', color: 'var(--verde-oliva)' }}>{r.ciudad}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ backgroundColor: 'var(--blanco)', border: '1px solid var(--borde-suave)', borderRadius: '16px', padding: '1.75rem 2rem', marginBottom: '3.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.35rem' }}>¿Ya compraste con nosotros?</h3>
              <p style={{ margin: '0.25rem 0 0', color: 'var(--verde-oliva)', fontSize: '0.95rem' }}>
                Comparte tu experiencia y ayuda a más clientes en Costa Rica.
              </p>
            </div>
            <button type="button" onClick={() => setShowReviewModal(true)} className="btn-secondary">
              Escribir una reseña
            </button>
          </div>
        )}

        <div style={{ maxWidth: '820px', marginInline: 'auto' }}>
          <h2 className="text-center" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginBottom: '2rem' }}>
            Preguntas Frecuentes
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={faq.q} style={{ backgroundColor: 'var(--blanco)', borderRadius: '14px', border: '1px solid var(--borde-suave)', overflow: 'hidden' }}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    style={{
                      width: '100%',
                      padding: '1.25rem 1.5rem',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      fontSize: '1.02rem',
                      fontWeight: 600,
                      color: 'var(--verde-bosque)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '1rem',
                      cursor: 'pointer'
                    }}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.25s ease', flexShrink: 0 }}
                    />
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 1.5rem 1.25rem', color: '#464B43', lineHeight: 1.65 }}>
                      <p style={{ margin: 0 }}>{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick-View Modal */}
      <ProductQuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />

      {/* Native Review Modal */}
      <dialog
        ref={reviewDialogRef}
        className="app-dialog"
        aria-labelledby="review-dialog-title"
        style={{ maxWidth: '520px' }}
        onCancel={(e) => {
          e.preventDefault();
          setShowReviewModal(false);
        }}
      >
        <div style={{ padding: '2rem', position: 'relative' }}>
          <button
            type="button"
            onClick={() => setShowReviewModal(false)}
            aria-label="Cerrar formulario de reseña"
            style={{ position: 'absolute', top: '1rem', right: '1rem', width: '40px', height: '40px', borderRadius: '999px', border: '1px solid var(--borde-suave)', background: 'var(--crema-clara)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <X size={18} />
          </button>
          <h2 id="review-dialog-title" style={{ marginBottom: '1.25rem' }}>Dejar una reseña</h2>
          <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <label htmlFor="rev-name" style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 600, fontSize: '0.9rem' }}>Tu Nombre</label>
              <input id="rev-name" autoFocus required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--borde-suave)' }} value={reviewForm.nombreCliente} onChange={(e) => setReviewForm({ ...reviewForm, nombreCliente: e.target.value })} />
            </div>
            <div>
              <label htmlFor="rev-city" style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 600, fontSize: '0.9rem' }}>Ciudad / Provincia</label>
              <input id="rev-city" required placeholder="Ej: San José" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--borde-suave)' }} value={reviewForm.ciudad} onChange={(e) => setReviewForm({ ...reviewForm, ciudad: e.target.value })} />
            </div>
            <div>
              <label htmlFor="rev-rating" style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 600, fontSize: '0.9rem' }}>Calificación</label>
              <select id="rev-rating" style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--borde-suave)', background: 'var(--blanco)' }} value={reviewForm.calificacion} onChange={(e) => setReviewForm({ ...reviewForm, calificacion: Number(e.target.value) })}>
                <option value={5}>5 Estrellas (Excelente)</option>
                <option value={4}>4 Estrellas (Muy Bueno)</option>
                <option value={3}>3 Estrellas (Bueno)</option>
                <option value={2}>2 Estrellas (Regular)</option>
                <option value={1}>1 Estrella (Malo)</option>
              </select>
            </div>
            <div>
              <label htmlFor="rev-comment" style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 600, fontSize: '0.9rem' }}>Tu Comentario</label>
              <textarea id="rev-comment" required style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--borde-suave)', minHeight: '96px' }} value={reviewForm.comentario} onChange={(e) => setReviewForm({ ...reviewForm, comentario: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>Enviar Reseña</button>
              <button type="button" onClick={() => setShowReviewModal(false)} className="btn-secondary">Cancelar</button>
            </div>
          </form>
        </div>
      </dialog>
    </div>
  );
};

export default Home;
