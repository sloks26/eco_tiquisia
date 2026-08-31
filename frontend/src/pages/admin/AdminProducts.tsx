import React from 'react';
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

const AdminProducts: React.FC<AdminProductsProps> = ({ productos, formData, setFormData, imageFiles, setImageFiles, handleProductSubmit, deleteProduct }) => {
  return (
    <>
      <h1 style={{ marginBottom: '2rem' }}>Catálogo de Productos</h1>
      <div className="grid grid-cols-2" style={{ gap: '3rem' }}>
        {/* Formulario de Producto */}
        <div>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>{formData.id ? 'Editar Producto' : 'Añadir Nuevo Producto'}</h2>
          <form onSubmit={handleProductSubmit} style={{ backgroundColor: 'var(--blanco)', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Nombre del Producto</label>
              <input required style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} />
            </div>
            <div className="grid grid-cols-3" style={{ gap: '1rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Precio al detalle (₡)</label>
                <input required type="number" style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={formData.precio} onChange={e => setFormData({...formData, precio: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Por mayor (&gt;6 uds)</label>
                <input type="number" placeholder="Opcional" style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={formData.precioPorMayor || ''} onChange={e => setFormData({...formData, precioPorMayor: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Categoría</label>
                <input required style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={formData.categoria} onChange={e => setFormData({...formData, categoria: e.target.value})} />
              </div>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Descripción</label>
              <textarea required style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)', minHeight: '100px' }} value={formData.descripcion} onChange={e => setFormData({...formData, descripcion: e.target.value})} />
            </div>
            <div className="grid grid-cols-2" style={{ gap: '1rem' }}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Dimensiones</label>
                <input style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} placeholder="Ej: 30x20x15 cm" value={formData.dimensiones} onChange={e => setFormData({...formData, dimensiones: e.target.value})} />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Tipo de Madera</label>
                <input style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} placeholder="Ej: Pino, Guanacaste" value={formData.tipoMadera} onChange={e => setFormData({...formData, tipoMadera: e.target.value})} />
              </div>
            </div>
            <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#fce8e6', padding: '1rem', borderRadius: '8px' }}>
              <input type="checkbox" id="oferta" checked={formData.oferta} onChange={e => setFormData({...formData, oferta: e.target.checked})} style={{ width: '18px', height: '18px' }} />
              <label htmlFor="oferta" style={{ fontWeight: 'bold', color: '#c5221f', cursor: 'pointer' }}>Marcar como Oferta / Promoción</label>
            </div>
            <div style={{ marginBottom: '2rem' }}>
              <label style={{ display: 'block', marginBottom: '1rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Imágenes del Producto (Máximo 4)</label>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {[0, 1, 2, 3].map(index => {
                  const file = imageFiles[index];
                  const existingUrl = formData.imagenes && formData.imagenes[index] ? formData.imagenes[index] : (index === 0 ? formData.imagen : null);
                  
                  return (
                    <div key={index} style={{ position: 'relative', width: '80px', height: '80px' }}>
                      <input 
                        type="file" 
                        accept="image/*" 
                        id={`file-input-${index}`} 
                        style={{ display: 'none' }} 
                        onChange={e => {
                          if (e.target.files && e.target.files.length > 0) {
                            const newFiles = [...imageFiles];
                            newFiles[index] = e.target.files[0];
                            setImageFiles(newFiles);
                          }
                        }} 
                      />
                      <div 
                        onClick={() => document.getElementById(`file-input-${index}`)?.click()}
                        style={{ width: '100%', height: '100%', backgroundColor: 'var(--crema-natural)', borderRadius: '8px', border: '2px dashed var(--verde-salvia)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer' }}
                      >
                        {file ? (
                          <img src={URL.createObjectURL(file)} alt={`Preview ${index}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : existingUrl ? (
                          <img src={existingUrl} alt={`Actual ${index}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span style={{ fontSize: '1.5rem', color: 'var(--verde-salvia)' }}>+</span>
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
                            
                            let newImagenes = formData.imagenes ? [...formData.imagenes] : [];
                            if (newImagenes.length === 0 && formData.imagen) {
                              newImagenes[0] = formData.imagen;
                            }
                            
                            while(newImagenes.length < 4) newImagenes.push(null);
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
                            lineHeight: 1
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
              <p style={{ fontSize: '0.8rem', color: 'var(--verde-oliva)', marginTop: '0.5rem' }}>Haz clic en cada recuadro para subir o cambiar la imagen individualmente.</p>
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button type="submit" className="btn-primary" style={{ flex: 1, padding: '1rem' }}>{formData.id ? 'Guardar Cambios' : 'Añadir Producto'}</button>
              {formData.id && (
                <button type="button" onClick={() => { setFormData({ id: '', nombre: '', categoria: '', precio: '', precioPorMayor: '', descripcion: '', dimensiones: '', tipoMadera: '', oferta: false, imagen: '', imagenes: [] }); setImageFiles([null, null, null, null]); }} className="btn-secondary" style={{ padding: '1rem' }}>Cancelar</button>
              )}
            </div>
          </form>
        </div>

        {/* Listado de Productos */}
        <div>
          <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Productos Guardados</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '800px', overflowY: 'auto', paddingRight: '0.5rem' }}>
            {productos.slice().reverse().map(p => (
              <div key={p.id} style={{ display: 'flex', gap: '1rem', backgroundColor: 'var(--blanco)', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  <img src={p.imagen || 'https://via.placeholder.com/80'} alt={p.nombre} style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }} />
                  {p.imagenes && p.imagenes.length > 1 && <span style={{ fontSize: '0.7rem', color: 'var(--verde-salvia)', textAlign: 'center' }}>+{p.imagenes.length - 1} fotos</span>}
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem' }}>{p.nombre}</h4>
                  <p style={{ margin: '0', fontSize: '0.9rem', color: 'var(--verde-oliva)', fontWeight: 'bold' }}>{p.categoria} | {formatPrice(p.precio)}</p>
                  {p.oferta && <span style={{ backgroundColor: '#fce8e6', color: '#c5221f', padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 'bold', display: 'inline-block', marginTop: '0.5rem' }}>¡OFERTA!</span>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <button onClick={() => { setImageFiles([null, null, null, null]); setFormData(p); }} style={{ padding: '0.5rem 1rem', cursor: 'pointer', borderRadius: '4px', border: '1px solid var(--beige-arena)', background: 'var(--crema-natural)' }}>Editar</button>
                  <button onClick={() => deleteProduct(p.id)} style={{ padding: '0.5rem 1rem', cursor: 'pointer', color: 'red', border: 'none', background: 'transparent' }}>Borrar</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminProducts;
