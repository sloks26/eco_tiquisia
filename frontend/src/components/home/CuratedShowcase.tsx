import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Product, formatPrice, getProductImages } from '../../utils';
import { OptimizedPicture } from '../common/OptimizedPicture';

interface CuratedShowcaseProps {
  flagshipPiece?: Product;
  secondaryCurated: Product[];
  onQuickView: (product: Product) => void;
}

export const CuratedShowcase: React.FC<CuratedShowcaseProps> = ({
  flagshipPiece,
  secondaryCurated,
  onQuickView,
}) => {
  if (!flagshipPiece) return null;

  return (
    <section className="container" style={{ paddingBlock: 'clamp(3rem, 5vw, 4.75rem)' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        <div>
          <span className="atelier-eyebrow">Curaduría del Taller</span>
          <h2 style={{ fontSize: 'clamp(1.85rem, 1.3rem + 1.5vw, 2.65rem)', margin: 0 }}>
            Colección de Autor
          </h2>
        </div>
        <Link
          to="/catalogo"
          className="btn-secondary"
          style={{ padding: '0.68rem 1.35rem', fontSize: '0.86rem' }}
        >
          <span>Ver catálogo completo</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      <div className="curated-gallery-grid">
        <article className="curated-hero-piece card-3d-light">
          <Link to={`/producto/${flagshipPiece.id}`} className="curated-hero-media">
            <OptimizedPicture
              src={getProductImages(flagshipPiece)[0] || '/uploads/caja.png'}
              alt={flagshipPiece.nombre}
              width={768}
              height={1024}
              loading="eager"
            />
          </Link>
          <div
            style={{
              padding: '1.45rem 1.55rem',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <div style={{ maxWidth: '46ch' }}>
              <span className="atelier-eyebrow" style={{ marginBottom: '0.25rem' }}>
                Pieza Insignia · {flagshipPiece.categoria}
              </span>
              <Link to={`/producto/${flagshipPiece.id}`}>
                <h3 style={{ fontSize: '1.45rem', margin: '0 0 0.4rem' }}>
                  {flagshipPiece.nombre}
                </h3>
              </Link>
              <p style={{ fontSize: '0.9rem', color: 'var(--texto-suave)', margin: 0 }}>
                {flagshipPiece.descripcion}
              </p>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '0.6rem',
                marginInlineStart: 'auto',
              }}
            >
              <strong style={{ fontSize: '1.38rem', color: 'var(--cafe-madera)' }}>
                {formatPrice(flagshipPiece.precio)}
              </strong>
              <button
                type="button"
                className="btn-primary"
                onClick={() => onQuickView(flagshipPiece)}
              >
                Ver detalle rápido
              </button>
            </div>
          </div>
        </article>

        <div className="curated-side-stack">
          {secondaryCurated.map((item) => (
            <article key={item.id} className="curated-side-card card-3d-light">
              <Link
                to={`/producto/${item.id}`}
                className="curated-side-thumb"
                aria-label={item.nombre}
              >
                <OptimizedPicture
                  src={getProductImages(item)[0] || '/uploads/caja.png'}
                  alt={item.nombre}
                  width={320}
                  height={400}
                  loading="lazy"
                />
              </Link>
              <div
                style={{
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.55rem',
                  padding: '0.35rem 0.55rem 0.35rem 0.1rem',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  <span className="product-card-meta">{item.categoria}</span>
                  <Link to={`/producto/${item.id}`}>
                    <h3
                      style={{
                        fontSize: '1.2rem',
                        margin: 0,
                        color: 'var(--verde-bosque)',
                        lineHeight: 1.25,
                      }}
                    >
                      {item.nombre}
                    </h3>
                  </Link>
                  <p
                    style={{
                      fontSize: '0.88rem',
                      color: 'var(--texto-suave)',
                      margin: '0.15rem 0 0',
                      lineHeight: 1.5,
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      lineClamp: 3,
                      overflow: 'clip',
                    }}
                  >
                    {item.descripcion}
                  </p>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '0.65rem',
                    borderTop: '1px solid rgba(168, 131, 64, 0.15)',
                  }}
                >
                  <strong style={{ fontSize: '1.12rem', color: 'var(--cafe-madera)' }}>
                    {formatPrice(item.precio)}
                  </strong>
                  <button
                    type="button"
                    className="btn-add-subtle"
                    onClick={() => onQuickView(item)}
                  >
                    Explorar
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
