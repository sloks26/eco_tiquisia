import React, { useState, useEffect } from 'react';
import { formatPrice } from '../../utils';

interface AdminProductsProps {
  productos: any[];
  formData: any;
  setFormData: (data: any) => void;
  imageFiles: (File | null)[];
  setImageFiles: (files: (File | null)[]) => void;
  handleProductSubmit: (e: React.FormEvent) => void;
  deleteProduct: (id: string) => void;
}

const loadCategorias = async () => {
  const res = await fetch('/api/categorias');
  return res.json();
};

const AdminProducts: React.FC<AdminProductsProps> = ({
  productos,
  formData,
  setFormData,
  imageFiles,
  setImageFiles,
  handleProductSubmit,
  deleteProduct,
}) => {
  const [categorias, setCategorias] = useState<any[]>([]);
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const fetchCategorias = async () => {
    try {
      const data = await loadCategorias();
      setCategorias(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    let active = true;
    loadCategorias()
      .then((data) => {
        if (active) setCategorias(data);
      })
      .catch(console.error);
    return () => {
      active = false;
    };
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch('/api/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ nombre: newCategoryName.trim() }),
      });

      const data = await res.json();
      if (res.ok) {
        setNewCategoryName('');
        fetchCategorias();
        // Disparar evento para que el menú público también se actualice si está escuchando
        window.dispatchEvent(new Event('productsUpdated'));
      } else {
        alert(data.error || 'Error al crear la categoría');
      }
    } catch (_error) {
      alert('Error de conexión');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (
      !confirm(
        '¿Seguro que deseas eliminar esta categoría? Si tiene productos asignados, no se podrá eliminar.'
      )
    )
      return;

    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(`/api/categorias/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (res.ok) {
        fetchCategorias();
        window.dispatchEvent(new Event('productsUpdated'));
      } else {
        alert(data.error || 'Error al eliminar la categoría');
      }
    } catch (_error) {
      alert('Error de conexión');
    }
  };

  return (
    <>
      <h1 style={{ marginBottom: '2rem' }}>Catálogo de Productos</h1>
      <div className="grid grid-cols-2" style={{ gap: '3rem' }}>
        {/* Formulario de Producto */}
        <div>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>
            {formData.id ? 'Editar Producto' : 'Añadir Nuevo Producto'}
          </h2>
          <form
            onSubmit={handleProductSubmit}
            style={{
              backgroundColor: 'var(--blanco)',
              padding: '2rem',
              borderRadius: '12px',
              boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ marginBottom: '1rem' }}>
              <label
                style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontSize: '0.85rem',
                  fontWeight: 'bold',
                }}
              >
                Nombre del Producto
              </label>
              <input
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--beige-arena)',
                }}
                value={formData.nombre}
                onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3" style={{ gap: '1rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontSize: '0.85rem',
                    fontWeight: 'bold',
                  }}
                >
                  Precio al detalle (₡)
                </label>
                <input
                  required
                  type="number"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '4px',
                    border: '1px solid var(--beige-arena)',
                  }}
                  value={formData.precio}
                  onChange={(e) => setFormData({ ...formData, precio: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontSize: '0.85rem',
                    fontWeight: 'bold',
                  }}
                >
                  Por mayor (&gt;6 uds)
                </label>
                <input
                  type="number"
                  placeholder="Opcional"
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '4px',
                    border: '1px solid var(--beige-arena)',
                  }}
                  value={formData.precioPorMayor || ''}
                  onChange={(e) => setFormData({ ...formData, precioPorMayor: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontSize: '0.85rem',
                    fontWeight: 'bold',
                  }}
                >
                  Categoría
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select
                    required
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '4px',
                      border: '1px solid var(--beige-arena)',
                      backgroundColor: 'white',
                    }}
                    value={formData.categoria}
                    onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                  >
                    <option value="" disabled>
                      Seleccione una categoría
                    </option>
                    {categorias.map((cat: any) => (
                      <option key={cat._id} value={cat.nombre}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowCategoryManager(true)}
                    style={{
                      padding: '0 1rem',
                      backgroundColor: 'var(--verde-bosque)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '0.85rem',
                    }}
                    title="Administrar Categorías"
                  >
                    Gestionar
                  </button>
                </div>
              </div>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label
                style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontSize: '0.85rem',
                  fontWeight: 'bold',
                }}
              >
                Descripción
              </label>
              <textarea
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--beige-arena)',
                  minHeight: '100px',
                }}
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2" style={{ gap: '1rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontSize: '0.85rem',
                    fontWeight: 'bold',
                  }}
                >
                  Dimensiones
                </label>
                <input
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '4px',
                    border: '1px solid var(--beige-arena)',
                  }}
                  placeholder="Ej: 30x20x15 cm"
                  value={formData.dimensiones}
                  onChange={(e) => setFormData({ ...formData, dimensiones: e.target.value })}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontSize: '0.85rem',
                    fontWeight: 'bold',
                  }}
                >
                  Tipo de Madera
                </label>
                <input
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    borderRadius: '4px',
                    border: '1px solid var(--beige-arena)',
                  }}
                  placeholder="Ej: Pino, Guanacaste"
                  value={formData.tipoMadera}
                  onChange={(e) => setFormData({ ...formData, tipoMadera: e.target.value })}
                />
              </div>
            </div>
            <div
              style={{
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: '#fce8e6',
                padding: '1rem',
                borderRadius: '8px',
              }}
            >
              <input
                type="checkbox"
                id="oferta"
                checked={formData.oferta}
                onChange={(e) => setFormData({ ...formData, oferta: e.target.checked })}
                style={{ width: '18px', height: '18px' }}
              />
              <label
                htmlFor="oferta"
                style={{ fontWeight: 'bold', color: '#c5221f', cursor: 'pointer' }}
              >
                Marcar como Oferta / Promoción
              </label>
            </div>
            <div style={{ marginBottom: '2rem' }}>
              <label
                style={{
                  display: 'block',
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  fontWeight: 'bold',
                }}
              >
                Imágenes del Producto (Máximo 4)
              </label>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {[0, 1, 2, 3].map((index) => {
                  const file = imageFiles[index];
                  const existingUrl =
                    formData.imagenes && formData.imagenes[index]
                      ? formData.imagenes[index]
                      : index === 0
                        ? formData.imagen
                        : null;

                  return (
                    <div
                      key={index}
                      style={{ position: 'relative', width: '80px', height: '80px' }}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        id={`file-input-${index}`}
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            const newFiles = [...imageFiles];
                            newFiles[index] = e.target.files[0];
                            setImageFiles(newFiles);
                          }
                        }}
                      />
                      <div
                        onClick={() => document.getElementById(`file-input-${index}`)?.click()}
                        style={{
                          width: '100%',
                          height: '100%',
                          backgroundColor: 'var(--crema-natural)',
                          borderRadius: '8px',
                          border: '2px dashed var(--verde-salvia)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          cursor: 'pointer',
                        }}
                      >
                        {file ? (
                          <img
                            src={URL.createObjectURL(file)}
                            alt={`Preview ${index}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : existingUrl ? (
                          <img
                            src={existingUrl}
                            alt={`Actual ${index}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <span style={{ fontSize: '1.5rem', color: 'var(--verde-salvia)' }}>
                            +
                          </span>
                        )}
                      </div>
                      {(file || existingUrl) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();

                            const newFiles = [...imageFiles];
                            newFiles[index] = null;
                            setImageFiles(newFiles);

                            const newImagenes = formData.imagenes ? [...formData.imagenes] : [];
                            if (newImagenes.length === 0 && formData.imagen) {
                              newImagenes[0] = formData.imagen;
                            }

                            while (newImagenes.length < 4) newImagenes.push(null);
                            newImagenes[index] = '';

                            const update: any = { imagenes: newImagenes };
                            if (index === 0) update.imagen = '';

                            setFormData({ ...formData, ...update });
                          }}
                          style={{
                            position: 'absolute',
                            top: '-5px',
                            right: '-5px',
                            background: '#c5221f',
                            color: 'white',
                            border: 'none',
                            borderRadius: '50%',
                            width: '20px',
                            height: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: 'bold',
                            zIndex: 10,
                            padding: 0,
                            lineHeight: 1,
                          }}
                          title="Eliminar imagen"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--verde-oliva)', marginTop: '0.5rem' }}>
                Haz clic en cada recuadro para subir o cambiar la imagen individualmente.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="submit" className="btn-primary" style={{ flex: 1, padding: '1rem' }}>
                {formData.id ? 'Guardar Cambios' : 'Añadir Producto'}
              </button>
              {formData.id && (
                <button
                  type="button"
                  onClick={() => {
                    setFormData({
                      id: '',
                      nombre: '',
                      categoria: '',
                      precio: '',
                      precioPorMayor: '',
                      descripcion: '',
                      dimensiones: '',
                      tipoMadera: '',
                      oferta: false,
                      imagen: '',
                      imagenes: [],
                    });
                    setImageFiles([null, null, null, null]);
                  }}
                  className="btn-secondary"
                  style={{ padding: '1rem' }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        <div>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Lista de Productos</h2>
          <div
            style={{
              backgroundColor: 'var(--blanco)',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: 'rgba(0,0,0,0.02)', textAlign: 'left' }}>
                  <th style={{ padding: '1rem', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    Imagen
                  </th>
                  <th style={{ padding: '1rem', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    Nombre
                  </th>
                  <th style={{ padding: '1rem', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    Categoría
                  </th>
                  <th style={{ padding: '1rem', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    Precio
                  </th>
                  <th style={{ padding: '1rem', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {productos.map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    <td style={{ padding: '1rem' }}>
                      <img
                        src={p.imagen}
                        alt={p.nombre}
                        style={{
                          width: '50px',
                          height: '50px',
                          objectFit: 'cover',
                          borderRadius: '4px',
                        }}
                      />
                    </td>
                    <td style={{ padding: '1rem', fontWeight: 'bold' }}>
                      {p.nombre}{' '}
                      {p.oferta && (
                        <span
                          style={{
                            fontSize: '0.7rem',
                            backgroundColor: '#c5221f',
                            color: 'white',
                            padding: '0.1rem 0.3rem',
                            borderRadius: '4px',
                            marginLeft: '0.5rem',
                          }}
                        >
                          OFERTA
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '1rem', color: 'var(--verde-salvia)' }}>{p.categoria}</td>
                    <td style={{ padding: '1rem' }}>{formatPrice(p.precio)}</td>
                    <td style={{ padding: '1rem' }}>
                      <button
                        onClick={() => {
                          setFormData({
                            id: p.id,
                            nombre: p.nombre,
                            categoria: p.categoria,
                            precio: p.precio,
                            precioPorMayor: p.precioPorMayor || '',
                            descripcion: p.descripcion,
                            dimensiones: p.dimensiones || '',
                            tipoMadera: p.tipoMadera || '',
                            oferta: p.oferta || false,
                            imagen: p.imagen,
                            imagenes: p.imagenes || [],
                          });
                          setImageFiles([null, null, null, null]);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        style={{
                          marginRight: '0.5rem',
                          padding: '0.4rem 0.8rem',
                          backgroundColor: 'var(--beige-arena)',
                          color: 'var(--negro-carbon)',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: '0.85rem',
                        }}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => deleteProduct(p.id)}
                        style={{
                          padding: '0.4rem 0.8rem',
                          backgroundColor: '#ffeceb',
                          color: '#c5221f',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: '0.85rem',
                        }}
                      >
                        Borrar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal / Panel de Administración de Categorías */}
      {showCategoryManager && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              padding: '2rem',
              borderRadius: '12px',
              width: '90%',
              maxWidth: '500px',
              maxHeight: '80vh',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.5rem',
              }}
            >
              <h2 style={{ fontSize: '1.25rem', color: 'var(--verde-bosque)' }}>
                Administrar Categorías
              </h2>
              <button
                onClick={() => setShowCategoryManager(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleAddCategory}
              style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}
            >
              <input
                required
                type="text"
                placeholder="Nueva categoría..."
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--beige-arena)',
                }}
              />
              <button
                type="submit"
                style={{
                  padding: '0 1rem',
                  backgroundColor: 'var(--verde-bosque)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Agregar
              </button>
            </form>

            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {categorias.map((cat: any) => (
                <li
                  key={cat._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem',
                    borderBottom: '1px solid rgba(0,0,0,0.05)',
                  }}
                >
                  <span>{cat.nombre}</span>
                  <button
                    onClick={() => handleDeleteCategory(cat._id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#c5221f',
                      cursor: 'pointer',
                      padding: '0.25rem',
                    }}
                    title="Eliminar categoría"
                  >
                    🗑️
                  </button>
                </li>
              ))}
              {categorias.length === 0 && (
                <li style={{ textAlign: 'center', padding: '1rem', color: 'var(--cafe-madera)' }}>
                  No hay categorías.
                </li>
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminProducts;
