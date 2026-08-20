import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { formatPrice } from '../utils';

const Catalog = () => {
  const [productos, setProductos] = useState<any[]>([]);
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialCategory = searchParams.get('categoria');

  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory);

  useEffect(() => {
    fetch('/api/productos')
      .then(res => res.json())
      .then(data => setProductos(data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    setSelectedCategory(searchParams.get('categoria'));
  }, [location.search]);

  const categorias = Array.from(new Set(productos.map(p => p.categoria))).filter(Boolean);
  const productosFiltrados = selectedCategory 
    ? productos.filter(p => p.categoria === selectedCategory) 
    : productos;

  return (
    <div className="container py-2">
      <h1 className="text-center" style={{ marginBottom: '3rem' }}>
        {selectedCategory ? `Catálogo: ${selectedCategory}` : 'Catálogo de Productos'}
      </h1>
      
      {productosFiltrados.length === 0 ? (
        <p className="text-center">No hay productos disponibles en esta categoría.</p>
      ) : (
        <div className="grid grid-cols-3">
          {productosFiltrados.map(p => (
            <div key={p.id} style={{
              backgroundColor: 'var(--blanco)',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 15px rgba(0,0,0,0.05)',
              transition: 'transform 0.3s ease',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <img src={p.imagen} alt={p.nombre} style={{ width: '100%', height: '220px', objectFit: 'cover' }} />
              <div style={{ padding: '1.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--verde-oliva)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    {p.categoria}
                  </span>
                  {p.oferta && <span style={{ backgroundColor: '#fce8e6', color: '#c5221f', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold' }}>¡OFERTA!</span>}
                </div>
                <h3 style={{ margin: '0 0 1rem 0', flex: 1, fontSize: '1.1rem' }}>{p.nombre}</h3>
                <p style={{ fontWeight: 'bold', fontSize: '1.3rem', color: 'var(--cafe-madera)', marginBottom: '1rem' }}>
                  {formatPrice(p.precio)}
                </p>
                <Link to={`/producto/${p.id}`} className="btn-secondary" style={{ width: '100%', padding: '0.6rem', textAlign: 'center' }}>Ver Detalles</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Catalog;
