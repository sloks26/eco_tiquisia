import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { OptimizedPicture } from '../common/OptimizedPicture';

export interface CategoryCardItem {
  nombre: string;
  subtitle: string;
  count: number;
  imagen: string;
}

interface CategoriesGridProps {
  categoryCards: CategoryCardItem[];
}

export const CategoriesGrid: React.FC<CategoriesGridProps> = ({ categoryCards }) => (
  <section
    style={{
      backgroundColor: 'var(--crema-natural)',
      paddingBlock: 'clamp(3rem, 5.5vw, 4.75rem)',
      borderBlock: '1px solid var(--borde-suave)',
    }}
  >
    <div className="container">
      <div
        style={{
          textAlign: 'center',
          maxWidth: '58ch',
          marginInline: 'auto',
          marginBottom: '2.5rem',
        }}
      >
        <span className="atelier-eyebrow">Especialidades</span>
        <h2 style={{ fontSize: 'clamp(1.85rem, 1.3rem + 1.5vw, 2.55rem)', marginBottom: '0.6rem' }}>
          Compra por Categoría
        </h2>
        <p style={{ color: 'var(--texto-suave)' }}>
          Cada línea combina maderas nobles y ensamble limpio para el hogar, la mesa o regalos
          corporativos.
        </p>
      </div>

      <div className="categories-grid">
        {categoryCards.map((cat) => (
          <Link
            key={cat.nombre}
            to={`/catalogo?categoria=${encodeURIComponent(cat.nombre)}`}
            className="category-card card-3d-dark"
          >
            <OptimizedPicture
              src={cat.imagen}
              alt={cat.nombre}
              width={768}
              height={1024}
              loading="lazy"
            />
            <div className="category-card-overlay">
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.12em',
                  color: 'var(--beige-arena)',
                }}
              >
                {cat.count} {cat.count === 1 ? 'diseño' : 'diseños'}
              </span>
              <h3
                style={{ color: 'var(--blanco)', fontSize: '1.45rem', margin: '0.25rem 0 0.35rem' }}
              >
                {cat.nombre}
              </h3>
              <p
                style={{
                  fontSize: '0.82rem',
                  color: 'rgba(244, 241, 234, 0.85)',
                  margin: '0 0 0.75rem',
                }}
              >
                {cat.subtitle}
              </p>
              <span
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  color: 'var(--beige-arena)',
                }}
              >
                Explorar <ArrowRight size={15} aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  </section>
);

export default CategoriesGrid;
