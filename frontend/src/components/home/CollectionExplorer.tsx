import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { Product } from '../../utils';
import ProductCard from '../cards/ProductCard';

interface CollectionExplorerProps {
  totalProductsCount: number;
  categorias: any[];
  categoryCounts: Record<string, number>;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  filteredProducts: Product[];
  visibleProducts: Product[];
  showAllInHome: boolean;
  onToggleShowAll: () => void;
  onQuickView: (product: Product) => void;
}

export const CollectionExplorer: React.FC<CollectionExplorerProps> = ({
  totalProductsCount,
  categorias,
  categoryCounts,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  filteredProducts,
  visibleProducts,
  showAllInHome,
  onToggleShowAll,
  onQuickView,
}) => (
  <section
    id="coleccion"
    className="container"
    style={{ paddingBlock: 'clamp(3.25rem, 6vw, 5.25rem)' }}
  >
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        gap: '1.25rem',
        marginBottom: '1.5rem',
      }}
    >
      <div>
        <span className="atelier-eyebrow">Galería Completa</span>
        <h2 style={{ fontSize: 'clamp(1.85rem, 1.3rem + 1.5vw, 2.55rem)', margin: 0 }}>
          Explora Nuestras Piezas
        </h2>
      </div>

      <div style={{ position: 'relative', minWidth: 'min(100%, 300px)', flex: '0 1 320px' }}>
        <Search
          size={17}
          aria-hidden="true"
          style={{
            position: 'absolute',
            insetBlockStart: '50%',
            insetInlineStart: '0.95rem',
            transform: 'translateY(-50%)',
            color: 'var(--verde-oliva)',
            pointerEvents: 'none',
          }}
        />
        <label
          htmlFor="home-search"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clipPath: 'inset(50%)',
          }}
        >
          Buscar producto
        </label>
        <input
          id="home-search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar caja, cofre, té, vino..."
          style={{
            width: '100%',
            padding: '0.68rem 1rem 0.68rem 2.6rem',
            borderRadius: '4px',
            border: '1px solid var(--borde-suave)',
            backgroundColor: 'var(--blanco)',
            color: 'var(--negro-carbon)',
          }}
        />
      </div>
    </div>

    <div
      className="editorial-tabs"
      role="group"
      aria-label="Filtrar por categoría"
      style={{ marginBottom: '2.25rem' }}
    >
      <button
        type="button"
        className="editorial-tab"
        aria-pressed={selectedCategory === 'Todas'}
        onClick={() => onSelectCategory('Todas')}
      >
        <span>Todas</span>
        <span style={{ opacity: 0.65, fontSize: '0.8rem' }}>({totalProductsCount})</span>
      </button>

      {categorias.map((cat) => (
        <button
          key={cat._id || cat.nombre}
          type="button"
          className="editorial-tab"
          aria-pressed={selectedCategory === cat.nombre}
          onClick={() => onSelectCategory(cat.nombre)}
        >
          <span>{cat.nombre}</span>
          <span style={{ opacity: 0.65, fontSize: '0.8rem' }}>
            ({categoryCounts[cat.nombre] || 0})
          </span>
        </button>
      ))}
    </div>

    {visibleProducts.length === 0 ? (
      <div
        style={{
          textAlign: 'center',
          padding: '3rem 1rem',
          backgroundColor: 'var(--blanco)',
          borderRadius: '6px',
          border: '1px solid var(--borde-suave)',
        }}
      >
        <p style={{ marginBottom: '1rem', color: 'var(--cafe-madera)', fontWeight: 500 }}>
          No encontramos piezas con ese filtro.
        </p>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            onSelectCategory('Todas');
            onSearchChange('');
          }}
        >
          Mostrar toda la colección
        </button>
      </div>
    ) : (
      <>
        <div className="products-grid">
          {visibleProducts.map((product, idx) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={onQuickView}
              priority={idx < 8}
            />
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '1rem',
            marginTop: '2.75rem',
          }}
        >
          {filteredProducts.length > 8 && (
            <button type="button" className="btn-secondary" onClick={onToggleShowAll}>
              {showAllInHome
                ? 'Ver selección destacada'
                : `Ver los ${filteredProducts.length} diseños aquí`}
            </button>
          )}
          <Link
            to={
              selectedCategory === 'Todas'
                ? '/catalogo'
                : `/catalogo?categoria=${encodeURIComponent(selectedCategory)}`
            }
            className="btn-primary"
          >
            <span>Abrir catálogo completo</span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </>
    )}
  </section>
);
