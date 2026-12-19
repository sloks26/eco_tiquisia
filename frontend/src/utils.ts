export interface Product {
  id: string;
  nombre: string;
  categoria: string;
  precio: string;
  precioPorMayor?: string;
  descripcion: string;
  dimensiones?: string;
  tipoMadera?: string;
  imagen?: string;
  imagenes?: string[];
  oferta?: boolean;
}

export const WHATSAPP_PHONE = '50662086364';

export const formatPrice = (price: string | number): string => {
  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (isNaN(num)) return '₡0';
  return new Intl.NumberFormat('es-CR', {
    style: 'currency',
    currency: 'CRC',
    minimumFractionDigits: 0,
  }).format(num);
};

export const getProductImages = (product?: Partial<Product> | null): string[] => {
  if (!product) return [];
  const list = [
    ...(Array.isArray(product.imagenes) ? product.imagenes : []),
    product.imagen,
  ].filter((src): src is string =>
    Boolean(src && typeof src === 'string' && src.trim().length > 0)
  );
  return Array.from(new Set(list));
};

export const addProductToCart = (product: Product, cantidad = 1): void => {
  const cart = JSON.parse(localStorage.getItem('cart') || '[]');
  const existing = cart.find((item: any) => item.id === product.id);
  if (existing) {
    existing.cantidad += cantidad;
  } else {
    cart.push({ ...product, cantidad });
  }
  localStorage.setItem('cart', JSON.stringify(cart));
  window.dispatchEvent(new Event('cartUpdated'));
  window.dispatchEvent(
    new CustomEvent('showToast', {
      detail: `${product.nombre} añadido al carrito`,
    })
  );
};

export const getWhatsAppUrl = (message: string): string =>
  `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;

const LEGACY_PLACEHOLDER_IDS = new Set(['p1', 'p2', 'p3', 'p4']);

export const sortProductsForShowcase = <T extends { id: string }>(items: T[]): T[] => {
  const studioItems: T[] = [];
  const legacyItems: T[] = [];
  for (const item of items) {
    if (LEGACY_PLACEHOLDER_IDS.has(item.id)) {
      legacyItems.push(item);
    } else {
      studioItems.push(item);
    }
  }
  return [...studioItems, ...legacyItems];
};

export const countProductsByCategory = (items: Product[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const p of items) {
    counts[p.categoria] = (counts[p.categoria] || 0) + 1;
  }
  return counts;
};

export const filterProducts = (
  items: Product[],
  selectedCategory: string | null,
  searchQuery: string
): Product[] => {
  const q = searchQuery.trim().toLowerCase();
  const filterByCategory = Boolean(selectedCategory && selectedCategory !== 'Todas');
  return items.filter((p) => {
    if (filterByCategory && p.categoria !== selectedCategory) return false;
    if (!q) return true;
    return (
      p.nombre.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q) ||
      (p.tipoMadera || '').toLowerCase().includes(q) ||
      (p.descripcion || '').toLowerCase().includes(q)
    );
  });
};

const apiCache = new Map<string, { data: unknown; ts: number }>();

export const getCachedJson = <T>(url: string): T | null => {
  const entry = apiCache.get(url);
  if (entry) return entry.data as T;
  try {
    const raw = sessionStorage.getItem(`eco_cache:${url}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      apiCache.set(url, parsed);
      return parsed.data as T;
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

export const fetchCachedJson = async <T>(url: string, fallback: T, ttlMs = 45000): Promise<T> => {
  const now = Date.now();
  const existing = apiCache.get(url);
  if (existing && now - existing.ts < ttlMs) {
    return existing.data as T;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as T;
    const record = { data, ts: now };
    apiCache.set(url, record);
    try {
      sessionStorage.setItem(`eco_cache:${url}`, JSON.stringify(record));
    } catch {
      // ignore quota errors
    }
    return data;
  } catch {
    if (existing) return existing.data as T;
    const sessionCached = getCachedJson<T>(url);
    return sessionCached ?? fallback;
  }
};

export const invalidateApiCache = (): void => {
  apiCache.clear();
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('eco_cache:')) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // ignore
  }
};

const OPTIMIZED_WEBP_FILES = new Set([
  'bandeja_cuadrada_pino.png',
  'bandeja_portavasos_1.png',
  'bandeja_portavasos_2.png',
  'bandeja_portavasos_3.png',
  'bandeja_rectangular_asas.png',
  'bandeja_solida_portavasos_asa.png',
  'caja.png',
  'caja_4_divisiones.jpg',
  'caja_almacenamiento_pino_asas.png',
  'caja_especiera_asas_1.png',
  'caja_especiera_asas_2.png',
  'caja_exhibidora_pino_grabada.png',
  'caja_multiusos_abatible.png',
  'caja_organizadora_bicolor.png',
  'caja_plana_corrediza_1.png',
  'caja_plana_corrediza_2.png',
  'caja_rectangular_abierta.png',
  'caja_tapa_corrediza.png',
  'caja_tapa_pivotante.png',
  'caja_tapa_zapato_1.png',
  'caja_tapa_zapato_2.jpg',
  'caja_tapa_zapato_3.jpg',
  'caja_te_6_divisiones.png',
  'caja_te_9_divisiones_abierta.png',
  'caja_te_9_divisiones_cerrada.png',
  'caja_te_grabada.png',
  'cajon.png',
  'cajon_cuadrado_listones.png',
  'cajon_huacal_pino.png',
  'canasta_asa_alta_1.png',
  'canasta_asa_alta_2.png',
  'canasta_asa_alta_3.png',
  'cofre_broche_metalico.png',
  'estuche_teca_broche_1.jpg',
  'estuche_teca_broche_2.jpg',
  'estuche_vino_corredizo_1.png',
  'estuche_vino_corredizo_2.png',
  'estuche_vino_corredizo_3.png',
  'estuche_vino_corredizo_4.png',
  'exhibidor_vino_2_copas.png',
  'hero.png',
  'hero_1787192973290.jpg',
  'hero_female.png',
  'hero_young.png',
  'huacal_grande_pino_1.png',
  'huacal_grande_pino_2.jpg',
  'login_bg.png',
  'mesa.png',
  'nosotros.png',
  'portacervezas_nogal_destapador.jpg',
  'portacervezas_pino_destapador.png',
  'producto_p3_1787274510368.jpg',
  'producto_p3_1787274724747.jpg',
  'producto_p_1787701327321_1787701327470.jpeg',
  'producto_p_1787701327321_1787701327658.jpeg',
  'producto_p_1787701327321_1787701327769.jpeg',
  'tabla.png',
]);

export const getWebpUploadUrl = (src?: string): string | null => {
  if (!src || !src.startsWith('/uploads/')) return null;
  const filename = src.slice('/uploads/'.length);
  if (!OPTIMIZED_WEBP_FILES.has(filename)) return null;
  const dot = filename.lastIndexOf('.');
  if (dot === -1) return null;
  return `/uploads/${filename.slice(0, dot)}.webp`;
};
