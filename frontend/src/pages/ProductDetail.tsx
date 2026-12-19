import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductQuickViewModal from '../components/ProductQuickViewModal';
import {
  Product,
  addProductToCart,
  fetchCachedJson,
  formatPrice,
  getCachedJson,
  getProductImages,
  getWhatsAppUrl,
} from '../utils';
import { OptimizedPicture } from '../components/common/OptimizedPicture';
import { useIsMobile } from '../hooks/useIsMobile';

const findCachedProductState = (id?: string) => {
  const cachedAll = getCachedJson<Product[]>('/api/productos');
  const cachedMatch = cachedAll?.find((p) => p.id === id) || null;
  const related = cachedMatch
    ? (cachedAll || [])
        .filter((p) => p.categoria === cachedMatch.categoria && p.id !== cachedMatch.id)
        .slice(0, 4)
    : [];
  return { cachedMatch, related };
};

const ProductDetail = () => {
  const { id } = useParams();
  const initialState = findCachedProductState(id);
  const [trackedId, setTrackedId] = useState(id);
  const [producto, setProducto] = useState<Product | null>(initialState.cachedMatch);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>(initialState.related);
  const [loading, setLoading] = useState(!initialState.cachedMatch);
  const [activeIndex, setActiveIndex] = useState(0);
  const isMobile = useIsMobile();
  const [cantidad, setCantidad] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const lightboxRef = useRef<HTMLDialogElement>(null);

  if (id !== trackedId) {
    const nextState = findCachedProductState(id);
    setTrackedId(id);
    setProducto(nextState.cachedMatch);
    setRelatedProducts(nextState.related);
    setLoading(!nextState.cachedMatch);
    setActiveIndex(0);
    setCantidad(1);
    setLightboxOpen(false);
    setQuickViewProduct(null);
  }

  useEffect(() => {
    let active = true;
    const { cachedMatch } = findCachedProductState(id);

    Promise.all([
      fetch(`/api/productos/${id}`).then((res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      }),
      fetchCachedJson<Product[]>('/api/productos', []),
    ])
      .then(([prod, allProds]) => {
        if (!active) return;
        setProducto(prod);
        if (prod && Array.isArray(allProds)) {
          const sameCat = allProds.filter(
            (p: Product) => p.categoria === prod.categoria && p.id !== prod.id
          );
          setRelatedProducts(sameCat.slice(0, 4));
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error(err);
        if (!cachedMatch) setProducto(null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;
    if (lightboxOpen && !dialog.open) {
      dialog.showModal();
    } else if (!lightboxOpen && dialog.open) {
      dialog.close();
    }
  }, [lightboxOpen]);

  useEffect(() => {
    if (!producto) return;
    const scriptId = 'product-jsonld';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    const imgs = getProductImages(producto).map((src) =>
      src.startsWith('http') ? src : `https://ecotiquiciademo.vercel.app${src}`
    );
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: producto.nombre,
      description: producto.descripcion,
      category: producto.categoria,
      image: imgs.length > 0 ? imgs : undefined,
      brand: { '@type': 'Brand', name: 'Eco Tiquicia' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'CRC',
        price: parseFloat(producto.precio),
        availability: 'https://schema.org/InStock',
        url: window.location.href,
      },
    };

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [producto]);

  if (loading) {
    return (
      <div className="container py-2" style={{ paddingBlock: '2.5rem' }}>
        <div className="product-detail-layout">
          <div className="skeleton-img" />
          <div>
            <div className="skeleton-text" style={{ width: '35%' }} />
            <div
              className="skeleton-text"
              style={{ width: '85%', height: '2.5rem', marginBottom: '1rem' }}
            />
            <div
              className="skeleton-text"
              style={{ width: '40%', height: '1.75rem', marginBottom: '1.5rem' }}
            />
            <div className="skeleton-text" style={{ width: '100%' }} />
            <div className="skeleton-text" style={{ width: '92%', marginBottom: '2rem' }} />
            <div className="skeleton-box" style={{ width: '100%', height: '3rem' }} />
          </div>
        </div>
      </div>
    );
  }

  if (!producto) {
    return (
      <div className="container py-2 text-center" style={{ paddingBlock: '5rem' }}>
        <h1 style={{ marginBottom: '1rem' }}>Producto no encontrado</h1>
        <Link to="/catalogo" className="btn-primary">
          Volver al Catálogo
        </Link>
      </div>
    );
  }

  const images = getProductImages(producto);
  const currentImage = images[activeIndex] || images[0] || '/uploads/caja.png';
  const isWholesale = Boolean(producto.precioPorMayor && cantidad >= 6);
  const currentPrice =
    isWholesale && producto.precioPorMayor ? producto.precioPorMayor : producto.precio;

  const prevImage = () => setActiveIndex((i) => (i - 1 + images.length) % images.length);
  const nextImage = () => setActiveIndex((i) => (i + 1) % images.length);

  return (
    <div className="container" style={{ paddingBlock: 'clamp(1.5rem, 3vw, 2.5rem) 3.5rem' }}>
      {/* Breadcrumb */}
      <nav
        aria-label="Ruta de navegación"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.4rem',
          fontSize: '0.86rem',
          color: 'var(--verde-oliva)',
          marginBottom: '1.5rem',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            whiteSpace: 'nowrap',
          }}
        >
          <Link to="/" style={{ fontWeight: 500 }}>
            Inicio
          </Link>
          <span aria-hidden="true">/</span>
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            whiteSpace: 'nowrap',
          }}
        >
          <Link
            to={`/catalogo?categoria=${encodeURIComponent(producto.categoria)}`}
            style={{ fontWeight: 500 }}
          >
            {producto.categoria}
          </Link>
          <span aria-hidden="true">/</span>
        </span>
        <span style={{ color: 'var(--verde-bosque)', fontWeight: 600 }}>{producto.nombre}</span>
      </nav>

      <div className="product-detail-layout">
        {/* Studio Gallery */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div
            style={{
              position: 'relative',
              aspectRatio: '4 / 5',
              maxHeight: '560px',
              width: '100%',
              borderRadius: '6px',
              overflow: 'hidden',
              backgroundColor: 'var(--estudio-fondo)',
              border: '1px solid var(--borde-suave)',
            }}
          >
            {producto.oferta && (
              <span
                className="badge-oferta"
                style={{ position: 'absolute', top: '1rem', left: '1rem', zIndex: 2 }}
              >
                OFERTA
              </span>
            )}

            <OptimizedPicture
              src={currentImage}
              alt={producto.nombre}
              width={768}
              height={1024}
              fetchPriority="high"
              loading="eager"
              imgStyle={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />

            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Ampliar fotografía"
              style={{
                position: 'absolute',
                bottom: '0.9rem',
                right: '0.9rem',
                backgroundColor: 'rgba(255,255,255,0.92)',
                color: 'var(--verde-bosque)',
                border: '1px solid var(--borde-suave)',
                borderRadius: '999px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
              }}
            >
              <Maximize2 size={14} aria-hidden="true" />
              <span>Ampliar</span>
            </button>

            {images.length > 1 &&
              [
                {
                  label: 'Fotografía anterior',
                  side: 'left' as const,
                  onClick: prevImage,
                  Icon: ChevronLeft,
                },
                {
                  label: 'Siguiente fotografía',
                  side: 'right' as const,
                  onClick: nextImage,
                  Icon: ChevronRight,
                },
              ].map(({ label, side, onClick, Icon }) => (
                <button
                  key={side}
                  type="button"
                  onClick={onClick}
                  aria-label={label}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    [side]: '0.75rem',
                    transform: 'translateY(-50%)',
                    width: '40px',
                    height: '40px',
                    borderRadius: '999px',
                    border: '1px solid var(--borde-suave)',
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    color: 'var(--verde-bosque)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={18} />
                </button>
              ))}
          </div>

          {images.length > 1 && (
            <div
              style={{
                display: 'flex',
                gap: '0.65rem',
                overflowX: 'auto',
                paddingBottom: '0.25rem',
              }}
            >
              {images.map((img, idx) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Ver fotografía ${idx + 1} de ${producto.nombre}`}
                  aria-pressed={activeIndex === idx}
                  style={{
                    width: '74px',
                    height: '94px',
                    padding: 0,
                    borderRadius: '10px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    flexShrink: 0,
                    border:
                      activeIndex === idx
                        ? '2.5px solid var(--verde-bosque)'
                        : '2px solid transparent',
                    opacity: activeIndex === idx ? 1 : 0.72,
                    background: 'var(--estudio-fondo)',
                  }}
                >
                  <OptimizedPicture
                    src={img}
                    alt=""
                    loading="lazy"
                    imgStyle={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <Link
              to={`/catalogo?categoria=${encodeURIComponent(producto.categoria)}`}
              style={{
                display: 'inline-block',
                fontSize: '0.75rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--verde-oliva)',
                backgroundColor: 'var(--crema-natural)',
                padding: '0.3rem 0.75rem',
                borderRadius: '4px',
                marginBottom: '0.65rem',
              }}
            >
              {producto.categoria}
            </Link>

            <h1
              style={{
                fontSize: 'clamp(1.75rem, 3vw, 2.45rem)',
                margin: 0,
                color: 'var(--verde-bosque)',
              }}
            >
              {producto.nombre}
            </h1>
          </div>

          {!isMobile && (
            <div
              style={{ display: 'flex', alignItems: 'baseline', gap: '0.9rem', flexWrap: 'wrap' }}
            >
              <p
                style={{
                  fontSize: '1.9rem',
                  color: 'var(--cafe-madera)',
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                {formatPrice(currentPrice)}
              </p>
              {producto.precioPorMayor && (
                <span
                  style={{
                    backgroundColor: '#e6f4ea',
                    color: 'var(--verde-bosque)',
                    padding: '0.3rem 0.75rem',
                    borderRadius: '999px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                  }}
                >
                  {isWholesale
                    ? '¡Precio por mayor aplicado!'
                    : `6+ uds: ${formatPrice(producto.precioPorMayor)} c/u`}
                </span>
              )}
            </div>
          )}

          <p style={{ lineHeight: 1.75, color: '#424840', fontSize: '1rem', margin: 0 }}>
            {producto.descripcion}
          </p>

          {(producto.dimensiones || producto.tipoMadera) && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '0.75rem',
                padding: '1rem',
                backgroundColor: 'var(--crema-clara)',
                borderRadius: '14px',
                border: '1px solid var(--borde-suave)',
              }}
            >
              {producto.tipoMadera && (
                <div>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--verde-oliva)',
                      fontWeight: 700,
                    }}
                  >
                    Material
                  </span>
                  <strong style={{ color: 'var(--verde-bosque)', fontSize: '0.96rem' }}>
                    {producto.tipoMadera}
                  </strong>
                </div>
              )}
              {producto.dimensiones && (
                <div>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: 'var(--verde-oliva)',
                      fontWeight: 700,
                    }}
                  >
                    Dimensiones
                  </span>
                  <strong style={{ color: 'var(--verde-bosque)', fontSize: '0.96rem' }}>
                    {producto.dimensiones}
                  </strong>
                </div>
              )}
            </div>
          )}

          <div>
            <span
              style={{
                display: 'block',
                fontSize: '0.88rem',
                fontWeight: 700,
                color: 'var(--verde-bosque)',
                marginBottom: '0.5rem',
              }}
            >
              Cantidad
            </span>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: '1px solid var(--borde-suave)',
                  borderRadius: '999px',
                  backgroundColor: 'var(--crema-clara)',
                }}
              >
                <button
                  type="button"
                  aria-label="Disminuir cantidad"
                  onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                  style={{
                    width: '44px',
                    height: '44px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--verde-bosque)',
                  }}
                >
                  <Minus size={16} />
                </button>
                <span
                  style={{
                    paddingInline: '0.75rem',
                    minWidth: '36px',
                    textAlign: 'center',
                    fontWeight: 700,
                  }}
                >
                  {cantidad}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar cantidad"
                  onClick={() => setCantidad(cantidad + 1)}
                  style={{
                    width: '44px',
                    height: '44px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--verde-bosque)',
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>
              <span style={{ fontSize: '0.88rem', color: 'var(--cafe-madera)', fontWeight: 600 }}>
                Subtotal: {formatPrice(parseFloat(currentPrice) * cantidad)}
              </span>
            </div>
          </div>

          {producto.precioPorMayor &&
            parseFloat(producto.precioPorMayor) > 0 &&
            parseFloat(producto.precioPorMayor) < parseFloat(producto.precio) && (
              <div className="wholesale-tier-card">
                <table className="wholesale-tier-table" aria-label="Tabla de precios por volumen">
                  <thead>
                    <tr>
                      <th>Cantidad</th>
                      <th>Precio c/u</th>
                      <th>Ahorro</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className={!isWholesale ? 'active-tier' : ''}>
                      <td>1 a 5 uds</td>
                      <td>{formatPrice(producto.precio)}</td>
                      <td>Precio regular</td>
                    </tr>
                    <tr className={isWholesale ? 'active-tier' : ''}>
                      <td>6+ uds (por mayor)</td>
                      <td>{formatPrice(producto.precioPorMayor)}</td>
                      <td>
                        -
                        {Math.round(
                          (1 - parseFloat(producto.precioPorMayor) / parseFloat(producto.precio)) *
                            100
                        )}
                        %
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

          <div className="delivery-times-card" aria-label="Tiempos estimados de entrega">
            <div>
              <span className="delivery-times-label">Elaboración y grabado</span>
              <span className="delivery-times-value">2–5 días hábiles</span>
            </div>
            <div>
              <span className="delivery-times-label">Envío GAM</span>
              <span className="delivery-times-value">1–2 días hábiles</span>
            </div>
            <div>
              <span className="delivery-times-label">Resto del país</span>
              <span className="delivery-times-value">2–4 días hábiles</span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              marginTop: '0.25rem',
            }}
          >
            {!isMobile && (
              <button
                type="button"
                onClick={() => addProductToCart(producto, cantidad)}
                className="btn-primary"
                style={{ width: '100%', padding: '0.95rem 1.5rem', fontSize: '1rem' }}
              >
                <ShoppingBag size={18} aria-hidden="true" />
                <span>Añadir al Carrito</span>
              </button>
            )}

            <a
              href={getWhatsAppUrl(
                `Hola Eco Tiquicia, me interesa "${producto.nombre}" (${cantidad} ud/s). ¿Me pueden brindar información sobre medidas, grabado o envío?`
              )}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary"
              style={{ width: '100%' }}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Consultar medida o grabado por WhatsApp</span>
            </a>

            <Link
              to={`/catalogo?categoria=${encodeURIComponent(producto.categoria)}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.9rem',
                fontWeight: 600,
                color: 'var(--verde-oliva)',
                marginTop: '0.25rem',
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Ver más en {producto.categoria}</span>
            </Link>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--borde-suave)',
              fontSize: '0.86rem',
              color: '#4B5048',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Truck size={16} style={{ color: 'var(--verde-bosque)' }} aria-hidden="true" />
              Envíos a todo Costa Rica por Correos de Costa Rica o encomienda.
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <ShieldCheck size={16} style={{ color: 'var(--verde-bosque)' }} aria-hidden="true" />
              Pago seguro mediante SINPE Móvil o transferencia bancaria.
            </span>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section style={{ marginTop: '4rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <h2 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', margin: 0 }}>
              Más en {producto.categoria}
            </h2>
            <Link
              to={`/catalogo?categoria=${encodeURIComponent(producto.categoria)}`}
              style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--verde-oliva)' }}
            >
              Ver todos →
            </Link>
          </div>
          <div className="products-grid">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Sticky Bottom Bar for Mobile */}
      {isMobile && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: 'var(--blanco)',
            padding: '0.85rem 1.25rem',
            boxShadow: '0 -6px 24px rgba(0,0,0,0.12)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            zIndex: 95,
          }}
        >
          <div>
            <p
              style={{
                margin: 0,
                fontSize: '0.72rem',
                color: 'var(--verde-oliva)',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
            >
              Precio
            </p>
            <p
              style={{
                margin: 0,
                fontSize: '1.25rem',
                color: 'var(--cafe-madera)',
                fontWeight: 700,
              }}
            >
              {formatPrice(currentPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => addProductToCart(producto, cantidad)}
            className="btn-primary"
            style={{ padding: '0.75rem 1.35rem' }}
          >
            <ShoppingBag size={17} aria-hidden="true" />
            <span>Añadir ({cantidad})</span>
          </button>
        </div>
      )}

      {/* Zoom Lightbox Dialog */}
      <dialog
        ref={lightboxRef}
        className="app-dialog"
        aria-label={`Vista ampliada de ${producto.nombre}`}
        style={{
          maxWidth: 'min(760px, calc(100% - 2rem))',
          backgroundColor: 'var(--estudio-fondo)',
        }}
        onCancel={(e) => {
          e.preventDefault();
          setLightboxOpen(false);
        }}
        onClick={(e) => {
          if (e.target === lightboxRef.current) setLightboxOpen(false);
        }}
      >
        <div
          style={{
            position: 'relative',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Cerrar vista ampliada"
            autoFocus
            style={{
              position: 'absolute',
              top: '0.85rem',
              right: '0.85rem',
              width: '42px',
              height: '42px',
              borderRadius: '999px',
              border: '1px solid var(--borde-suave)',
              backgroundColor: 'var(--blanco)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
            }}
          >
            <X size={18} />
          </button>
          <img
            src={currentImage}
            alt={producto.nombre}
            style={{
              maxHeight: '82dvh',
              width: 'auto',
              objectFit: 'contain',
              borderRadius: '12px',
            }}
          />
        </div>
      </dialog>

      <ProductQuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default ProductDetail;
