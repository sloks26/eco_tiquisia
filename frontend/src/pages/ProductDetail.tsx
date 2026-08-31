import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { formatPrice } from '../utils';

const ProductDetail = () => {
  const { id } = useParams();
  const [producto, setProducto] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState<string>('');
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [cantidad, setCantidad] = useState(1);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    fetch(`/api/productos/${id}`)
      .then(res => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then(prod => {
        setProducto(prod);
        setActiveImage(prod?.imagen || '');
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="container py-2">
        <div className="grid grid-cols-2" style={{ backgroundColor: 'var(--blanco)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
          <div className="skeleton-img"></div>
          <div style={{ padding: '3rem' }}>
            <div className="skeleton-text" style={{ width: '30%' }}></div>
            <div className="skeleton-text" style={{ width: '80%', height: '2.5rem' }}></div>
            <div className="skeleton-text" style={{ width: '40%', height: '1.5rem', marginBottom: '2rem' }}></div>
            <div className="skeleton-text" style={{ width: '100%' }}></div>
            <div className="skeleton-text" style={{ width: '100%' }}></div>
            <div className="skeleton-text" style={{ width: '90%', marginBottom: '2rem' }}></div>
            <div className="skeleton-box" style={{ width: '100%', height: '3rem', marginBottom: '1rem' }}></div>
            <div className="skeleton-box" style={{ width: '100%', height: '3rem' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (!producto) return <div className="container py-2 text-center">Producto no encontrado.</div>;

  const addToCart = () => {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const item = cart.find((i: any) => i.id === producto.id);
    if (item) {
      item.cantidad += cantidad;
    } else {
      cart.push({ ...producto, cantidad });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));
    window.dispatchEvent(new CustomEvent('showToast', { detail: 'Producto añadido al carrito' }));
  };

  const isWholesale = producto.precioPorMayor && cantidad >= 6;
  const currentPrice = isWholesale ? producto.precioPorMayor : producto.precio;

  const images = producto.imagenes?.length > 0 ? producto.imagenes : [producto.imagen].filter(Boolean);

  return (
    <div className="container py-2">
      <div className="grid grid-cols-2" style={{ backgroundColor: 'var(--blanco)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {/* Main Image or Carousel Container */}
          {isMobile && images.length > 1 ? (
            <div style={{ 
              display: 'flex', 
              overflowX: 'auto', 
              scrollSnapType: 'x mandatory', 
              width: '100%',
              WebkitOverflowScrolling: 'touch',
              scrollbarWidth: 'none', // Firefox
              msOverflowStyle: 'none', // IE/Edge
            }}>
              <style>{`.hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>
              {images.map((img: string, idx: number) => (
                <div key={idx} className="hide-scrollbar" style={{ 
                  minWidth: '100%', 
                  height: '400px', 
                  scrollSnapAlign: 'start',
                  backgroundImage: `url(${img})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }} />
              ))}
            </div>
          ) : (
            <div style={{
              minHeight: '400px',
              flex: 1,
              backgroundColor: 'var(--beige-arena)',
              backgroundImage: activeImage ? `url(${activeImage})` : 'none',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {!activeImage && <h2 style={{ color: 'var(--verde-bosque)' }}>Sin Imagen</h2>}
            </div>
          )}

          {/* Thumbnails (Desktop Only) */}
          {!isMobile && images.length > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', padding: '1rem', backgroundColor: 'var(--crema-natural)', overflowX: 'auto' }}>
              {images.map((img: string, idx: number) => (
                <img 
                  key={idx} 
                  src={img} 
                  alt={`${producto.nombre} - ${idx}`} 
                  onClick={() => setActiveImage(img)}
                  style={{ 
                    width: '80px', height: '80px', objectFit: 'cover', borderRadius: '4px', cursor: 'pointer',
                    border: activeImage === img ? '3px solid var(--verde-bosque)' : '3px solid transparent',
                    transition: 'border 0.3s'
                  }} 
                />
              ))}
            </div>
          )}
          
          {/* Mobile Dots Indicator */}
          {isMobile && images.length > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', padding: '10px', backgroundColor: 'var(--crema-natural)' }}>
               {images.map((_: any, idx: number) => (
                  <div key={idx} style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--verde-salvia)' }}></div>
               ))}
            </div>
          )}
        </div>
        
        <div style={{ padding: isMobile ? '2rem 1.5rem' : '3rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <span style={{ color: 'var(--verde-oliva)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '0.9rem' }}>{producto.categoria}</span>
            {producto.oferta && <span style={{ backgroundColor: '#fce8e6', color: '#c5221f', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>¡OFERTA!</span>}
          </div>
          <h1 style={{ fontSize: isMobile ? '2rem' : '2.5rem', margin: '0 0 1rem 0', lineHeight: 1.2 }}>{producto.nombre}</h1>
          
          {!isMobile && (
            <div style={{ marginBottom: '2rem' }}>
              <p style={{ fontSize: '1.5rem', color: 'var(--cafe-madera)', fontWeight: 'bold', marginBottom: '0.5rem' }}>
                {formatPrice(currentPrice)}
              </p>
              {isWholesale && (
                <span style={{ backgroundColor: '#e6f4ea', color: 'var(--verde-bosque)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>¡Precio por mayor aplicado!</span>
              )}
            </div>
          )}

          <p style={{ marginBottom: '2rem', lineHeight: '1.8' }}>{producto.descripcion}</p>
          
          <div style={{ marginBottom: '2rem' }}>
            {producto.dimensiones && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                <strong style={{ color: 'var(--verde-bosque)' }}>Dimensiones:</strong>
                <span style={{ backgroundColor: 'var(--crema-natural)', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.9rem' }}>{producto.dimensiones}</span>
              </div>
            )}
            {producto.tipoMadera && (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <strong style={{ color: 'var(--verde-bosque)' }}>Madera:</strong>
                <span style={{ backgroundColor: 'var(--crema-natural)', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.9rem' }}>{producto.tipoMadera}</span>
              </div>
            )}
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <strong style={{ display: 'block', color: 'var(--verde-bosque)', marginBottom: '0.5rem' }}>Cantidad:</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--beige-arena)', borderRadius: '8px', overflow: 'hidden' }}>
                <button onClick={() => setCantidad(Math.max(1, cantidad - 1))} style={{ padding: '0.5rem 1rem', background: 'var(--crema-natural)', border: 'none', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 'bold' }}>-</button>
                <span style={{ padding: '0.5rem 1rem', minWidth: '40px', textAlign: 'center', fontWeight: 'bold' }}>{cantidad}</span>
                <button onClick={() => setCantidad(cantidad + 1)} style={{ padding: '0.5rem 1rem', background: 'var(--crema-natural)', border: 'none', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 'bold' }}>+</button>
              </div>
              {producto.precioPorMayor && !isWholesale && (
                <span style={{ fontSize: '0.85rem', color: 'var(--verde-salvia)', fontStyle: 'italic' }}>
                  Lleva 6 o más para precio al por mayor
                </span>
              )}
            </div>
          </div>

          {!isMobile && (
            <button onClick={addToCart} className="btn-primary" style={{ width: '100%', marginBottom: '1rem' }}>
              Añadir al Carrito
            </button>
          )}
          
          <Link to="/catalogo" className="btn-secondary" style={{ width: '100%', display: 'block', textAlign: 'center', marginTop: isMobile ? '2rem' : '0' }}>
            Volver al Catálogo
          </Link>
        </div>
      </div>

      {/* Sticky Bottom Bar for Mobile */}
      {isMobile && (
        <div style={{ 
          position: 'fixed', 
          bottom: 0, left: 0, right: 0, 
          backgroundColor: 'var(--blanco)', 
          padding: '1rem 1.5rem', 
          boxShadow: '0 -4px 20px rgba(0,0,0,0.1)', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--verde-salvia)', textTransform: 'uppercase', fontWeight: 'bold' }}>Precio</p>
            <p style={{ margin: 0, fontSize: '1.3rem', color: 'var(--cafe-madera)', fontWeight: 'bold' }}>{formatPrice(currentPrice)}</p>
            {isWholesale && <span style={{ fontSize: '0.7rem', color: 'var(--verde-bosque)', fontWeight: 'bold' }}>Por mayor</span>}
          </div>
          <button onClick={addToCart} className="btn-primary" style={{ padding: '0.8rem 1.5rem', margin: 0 }}>
            Añadir al Carrito
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;
