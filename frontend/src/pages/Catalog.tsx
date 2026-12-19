import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductQuickViewModal from '../components/ProductQuickViewModal';
import { Product, fetchCachedJson, getCachedJson, sortProductsForShowcase } from '../utils';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

const Catalog = () => {
  const [productos, setProductos] = useState<Product[]>(
    () => getCachedJson<Product[]>('/api/productos') || []
  );
  const [categoriasApi, setCategoriasApi] = useState<string[]>(() => {
    const cached = getCachedJson<any[]>('/api/categorias');
    return Array.isArray(cached) ? cached.map((c: any) => c.nombre) : [];
  });
  const [loading, setLoading] = useState(() => !getCachedJson<Product[]>('/api/productos'));
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const searchParams = new URLSearchParams(location.search);
  const selectedCategory = searchParams.get('categoria');
  const shouldFocusSearch = searchParams.get('buscar') === '1';

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCachedJson<Product[]>('/api/productos', []),
      fetchCachedJson<any[]>('/api/categorias', []),
    ]).then(([prodData, catData]) => {
      if (!active) return;
      setProductos(Array.isArray(prodData) ? prodData : []);
      setCategoriasApi(Array.isArray(catData) ? catData.map((c: any) => c.nombre) : []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (shouldFocusSearch && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [shouldFocusSearch, loading]);

  const categorias = useMemo(() => {
    if (categoriasApi.length > 0) return categoriasApi;
    return Array.from(new Set(productos.map((p) => p.categoria))).filter(Boolean);
  }, [categoriasApi, productos]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of productos) {
      counts[p.categoria] = (counts[p.categoria] || 0) + 1;
    }
    return counts;
  }, [productos]);

  const handleSelectCategory = (cat: string | null) => {
    if (!cat) {
      navigate('/catalogo');
    } else {
      navigate(`/catalogo?categoria=${encodeURIComponent(cat)}`);
    }
  };

  const productosFiltrados = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = sortProductsForShowcase(productos).filter((p) => {
      const matchCat = !selectedCategory || p.categoria === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q) ||
        (p.tipoMadera || '').toLowerCase().includes(q) ||
        (p.descripcion || '').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...base].sort((a, b) => parseFloat(a.precio) - parseFloat(b.precio));
    }
    if (sortBy === 'price-desc') {
      return [...base].sort((a, b) => parseFloat(b.precio) - parseFloat(a.precio));
    }
    if (sortBy === 'name-asc') {
      return [...base].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }
    return base;
  }, [productos, selectedCategory, searchQuery, sortBy]);

  return (
    <div>
      {/* Editorial Category Header */}
      <section
        style={{
          background: 'linear-gradient(135deg, #F4EFE4 0%, #FAF8F4 100%)',
          borderBottom: '1px solid var(--borde-suave)',
          paddingBlock: 'clamp(2rem, 4vw, 3rem)',
        }}
      >
        <div className="container">
          <p
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'var(--verde-oliva)',
              marginBottom: '0.4rem',
            }}
          >
            Eco Tiquisia · Catálogo Artesanal
          </p>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              gap: '1rem',
            }}
          >
            <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', margin: 0 }}>
              {selectedCategory || 'Todos los Productos'}
            </h1>
            <span style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--cafe-madera)' }}>
              {loading
                ? 'Cargando...'
                : `${productosFiltrados.length} ${productosFiltrados.length === 1 ? 'pieza disponible' : 'piezas disponibles'}`}
            </span>
          </div>
        </div>
      </section>

      <div className="container" style={{ paddingBlock: '2rem 3rem' }}>
        {/* Filter Toolbar */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1.35rem',
            marginBottom: '2.25rem',
          }}
        >
          <div className="editorial-tabs" role="group" aria-label="Filtrar catálogo por categoría">
            <button
              type="button"
              className="editorial-tab"
              aria-pressed={!selectedCategory}
              onClick={() => handleSelectCategory(null)}
            >
              <span>Todas</span>
              <span style={{ opacity: 0.65, fontSize: '0.8rem' }}>({productos.length})</span>
            </button>
            {categorias.map((cat) => (
              <button
                key={cat}
                type="button"
                className="editorial-tab"
                aria-pressed={selectedCategory === cat}
                onClick={() => handleSelectCategory(cat)}
              >
                <span>{cat}</span>
                <span style={{ opacity: 0.65, fontSize: '0.8rem' }}>
                  ({categoryCounts[cat] || 0})
                </span>
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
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
                htmlFor="catalog-search"
                style={{
                  position: 'absolute',
                  width: 1,
                  height: 1,
                  overflow: 'hidden',
                  clipPath: 'inset(50%)',
                }}
              >
                Buscar en el catálogo
              </label>
              <input
                ref={searchInputRef}
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, madera o uso..."
                style={{
                  width: '100%',
                  padding: '0.68rem 1rem 0.68rem 2.6rem',
                  borderRadius: '4px',
                  border: '1px solid var(--borde-suave)',
                  backgroundColor: 'var(--blanco)',
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <SlidersHorizontal
                size={16}
                aria-hidden="true"
                style={{ color: 'var(--dorado-laton)' }}
              />
              <label
                htmlFor="catalog-sort"
                style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--verde-bosque)' }}
              >
                Ordenar:
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                style={{
                  padding: '0.55rem 0.9rem',
                  borderRadius: '4px',
                  border: '1px solid var(--borde-suave)',
                  backgroundColor: 'var(--blanco)',
                  color: 'var(--negro-carbon)',
                  cursor: 'pointer',
                }}
              >
                <option value="featured">Destacados</option>
                <option value="price-asc">Precio: menor a mayor</option>
                <option value="price-desc">Precio: mayor a menor</option>
                <option value="name-asc">Nombre: A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid / Loading / Empty */}
        {loading ? (
          <div className="products-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                style={{
                  backgroundColor: 'var(--blanco)',
                  borderRadius: '6px',
                  padding: '0.75rem',
                  border: '1px solid var(--borde-suave)',
                }}
              >
                <div className="skeleton-img" style={{ marginBottom: '0.9rem' }} />
                <div className="skeleton-text" style={{ width: '45%' }} />
                <div className="skeleton-text" style={{ width: '85%', height: '1.3rem' }} />
                <div className="skeleton-text" style={{ width: '35%' }} />
              </div>
            ))}
          </div>
        ) : productosFiltrados.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '4rem 1.5rem',
              backgroundColor: 'var(--blanco)',
              borderRadius: '6px',
              border: '1px solid var(--borde-suave)',
            }}
          >
            <h2 style={{ fontSize: '1.5rem', marginBottom: '0.6rem' }}>
              Sin resultados para tu búsqueda
            </h2>
            <p style={{ color: '#4B5048', marginBottom: '1.5rem' }}>
              Prueba con otro término o revisa todas las categorías disponibles.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setSearchQuery('');
                handleSelectCategory(null);
              }}
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <div className="products-grid">
            {productosFiltrados.map((product, idx) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
                priority={idx < 8}
              />
            ))}
          </div>
        )}
      </div>

      <ProductQuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default Catalog;
