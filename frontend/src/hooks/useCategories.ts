import { useEffect, useState } from 'react';
import { fetchCachedJson, getCachedJson, invalidateApiCache } from '../utils';

interface CategoryRecord {
  nombre: string;
}

const mapCategoryNames = (data: unknown): string[] =>
  Array.isArray(data)
    ? data
        .map((c) => (c as CategoryRecord)?.nombre)
        .filter((name): name is string => typeof name === 'string' && name.length > 0)
    : [];

export const useCategories = (listenForUpdates = false): string[] => {
  const [categorias, setCategorias] = useState<string[]>(() =>
    mapCategoryNames(getCachedJson<CategoryRecord[]>('/api/categorias'))
  );

  useEffect(() => {
    let active = true;
    const loadCategorias = async (force = false) => {
      if (force) invalidateApiCache();
      const data = await fetchCachedJson<CategoryRecord[]>('/api/categorias', []);
      if (active) {
        setCategorias(mapCategoryNames(data));
      }
    };

    void loadCategorias();

    if (!listenForUpdates) {
      return () => {
        active = false;
      };
    }

    const onUpdate = () => {
      void loadCategorias(true);
    };
    window.addEventListener('productsUpdated', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('productsUpdated', onUpdate);
    };
  }, [listenForUpdates]);

  return categorias;
};
