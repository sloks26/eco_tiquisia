import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Product,
  fetchCachedJson,
  getCachedJson,
  getProductImages,
  sortProductsForShowcase,
} from '../utils';
import { HeroSection } from '../components/home/HeroSection';
import { AtelierTrustBar } from '../components/home/AtelierTrustBar';
import { CuratedShowcase } from '../components/home/CuratedShowcase';
import { CollectionExplorer } from '../components/home/CollectionExplorer';
import type { CategoryCardItem } from '../components/home/CategoriesGrid';
import ProductQuickViewModal from '../components/ProductQuickViewModal';

const CategoriesGrid = lazy(() => import('../components/home/CategoriesGrid'));
const BespokeWorkshopSection = lazy(() => import('../components/home/BespokeWorkshopSection'));
const AboutAndReviewsSection = lazy(() => import('../components/home/AboutAndReviewsSection'));

const CURATED_IDS = [
  'p_estuche_teca_broche',
  'p_cofre_broche_metalico',
  'p_caja_te_9_divisiones',
  'p_portacervezas_nogal_destapador',
];

const CATEGORY_SUBTITLES: Record<string, string> = {
  'Cajas Decorativas': 'Cofres, tapas corredizas y organizadores',
  Cocina: 'Té, vino, bandejas y portacervezas',
  'Cajas para Verduras': 'Huacales ventilados en pino natural',
  Muebles: 'Piezas funcionales en madera sólida',
};

const Home = () => {
  const [config, setConfig] = useState<any>(
    () => getCachedJson<any>('/api/config') || { textos: {} }
  );
  const [productos, setProductos] = useState<Product[]>(
    () => getCachedJson<Product[]>('/api/productos') || []
  );
  const [categorias, setCategorias] = useState<any[]>(
    () => getCachedJson<any[]>('/api/categorias') || []
  );
  const [reviews, setReviews] = useState<any[]>(
    () => getCachedJson<any[]>('/api/reviews/aprobadas') || []
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllInHome, setShowAllInHome] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCachedJson<any>('/api/config', { textos: {} }),
      fetchCachedJson<Product[]>('/api/productos', []),
      fetchCachedJson<any[]>('/api/reviews/aprobadas', []),
      fetchCachedJson<any[]>('/api/categorias', []),
    ]).then(([cfgData, prodData, revData, catData]) => {
      if (!active) return;
      setConfig(cfgData || { textos: {} });
      setProductos(Array.isArray(prodData) ? prodData : []);
      setReviews(Array.isArray(revData) ? revData : []);
      setCategorias(Array.isArray(catData) ? catData : []);
    });
    return () => {
      active = false;
    };
  }, []);

  const orderedProducts = useMemo(() => sortProductsForShowcase(productos), [productos]);

  const curatedPieces = useMemo(() => {
    if (orderedProducts.length === 0) return [];
    const selected: Product[] = [];
    for (const id of CURATED_IDS) {
      const found = orderedProducts.find((p) => p.id === id);
      if (found) selected.push(found);
    }
    for (const p of orderedProducts) {
      if (selected.length >= 4) break;
      if (!selected.some((s) => s.id === p.id)) selected.push(p);
    }
    return selected;
  }, [orderedProducts]);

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

  const visibleProducts = showAllInHome ? filteredProducts : filteredProducts.slice(0, 8);

  const categoryCards: CategoryCardItem[] = useMemo(() => {
    return categorias.map((cat) => {
      const catProds = orderedProducts.filter((p) => p.categoria === cat.nombre);
      const img = getProductImages(catProds[0])[0] || '/uploads/caja.png';
      return {
        nombre: cat.nombre,
        subtitle: CATEGORY_SUBTITLES[cat.nombre] || 'Piezas artesanales de madera',
        count: catProds.length,
        imagen: img,
      };
    });
  }, [categorias, orderedProducts]);

  const flagshipPiece = curatedPieces[0];
  const secondaryCurated = curatedPieces.slice(1, 4);

  return (
    <div>
      <HeroSection
        heroTitulo={config.textos?.heroTitulo}
        heroTexto={config.textos?.heroTexto}
        productCount={productos.length}
      />

      <AtelierTrustBar />

      <CuratedShowcase
        flagshipPiece={flagshipPiece}
        secondaryCurated={secondaryCurated}
        onQuickView={setQuickViewProduct}
      />

      <Suspense fallback={null}>
        <CategoriesGrid categoryCards={categoryCards} />
      </Suspense>

      <CollectionExplorer
        totalProductsCount={productos.length}
        categorias={categorias}
        categoryCounts={categoryCounts}
        selectedCategory={selectedCategory}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setShowAllInHome(false);
        }}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setShowAllInHome(false);
        }}
        filteredProducts={filteredProducts}
        visibleProducts={visibleProducts}
        showAllInHome={showAllInHome}
        onToggleShowAll={() => setShowAllInHome((v) => !v)}
        onQuickView={setQuickViewProduct}
      />

      <Suspense
        fallback={
          <section id="a-medida" className="bespoke-section" style={{ minHeight: '420px' }} />
        }
      >
        <BespokeWorkshopSection />
      </Suspense>

      <Suspense fallback={null}>
        <AboutAndReviewsSection config={config} reviews={reviews} />
      </Suspense>

      <ProductQuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};

export default Home;
