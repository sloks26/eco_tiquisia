import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatPrice } from '../utils';

const AdminDashboard = () => {
  const [tab, setTab] = useState<'ventas' | 'productos' | 'config' | 'resenas'>('ventas');
  const [metricas, setMetricas] = useState<any>(null);
  const [ordenes, setOrdenes] = useState<any[]>([]);
  const [productos, setProductos] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  
  // Formulario de productos
  const [formData, setFormData] = useState({
    id: '', nombre: '', categoria: '', precio: '', descripcion: '', dimensiones: '', tipoMadera: '', oferta: false, imagen: '', imagenes: [] as string[]
  });
  const [imageFiles, setImageFiles] = useState<FileList | null>(null);

  // Formulario de configuracion
  const [heroImage, setHeroImage] = useState<File | null>(null);
  const [aboutImage, setAboutImage] = useState<File | null>(null);
  
  // Bot status
  const [botStatus, setBotStatus] = useState<{status: string, qr: string} | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('adminToken');
    const headers = { 'Authorization': `Bearer ${token}` };
    try {
      const [metRes, ordRes, prodRes, botRes, revRes] = await Promise.all([
        fetch('/api/config/metricas', { headers }),
        fetch('/api/ordenes', { headers }),
        fetch('/api/productos'),
        fetch('/api/bot/status'),
        fetch('/api/reviews', { headers })
      ]);
      setMetricas(await metRes.json());
      setOrdenes(await ordRes.json());
      setProductos(await prodRes.json());
      setBotStatus(await botRes.json());
      setReviews(await revRes.json());
    } catch (e) {
      console.error(e);
    }
  };

  const updateOrderStatus = async (id: string, estado: string) => {
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/ordenes/${id}/estado`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ estado })
    });
    fetchData();
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = !!formData.id;
    const url = isEdit ? `/api/productos/${formData.id}` : `/api/productos`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const token = localStorage.getItem('adminToken');
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      const productId = isEdit ? formData.id : data.id;

      if (imageFiles && imageFiles.length > 0) {
        const fd = new FormData();
        Array.from(imageFiles).forEach(file => {
          fd.append('media', file);
        });
        await fetch(`/api/productos/${productId}/media`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: fd
        });
      }

      setFormData({ id: '', nombre: '', categoria: '', precio: '', descripcion: '', dimensiones: '', tipoMadera: '', oferta: false, imagen: '', imagenes: [] });
      setImageFiles(null);
      fetchData();
      window.dispatchEvent(new CustomEvent('showToast', { detail: 'Producto guardado correctamente' }));
    } catch (err) {
      console.error(err);
      alert('Error guardando producto');
    }
  };

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('adminToken');
    try {
      if (heroImage) {
        const fd = new FormData();
        fd.append('hero', heroImage);
        const res = await fetch('/api/config/hero', { method: 'POST', headers: { 'Authorization': `Bearer ${token}` }, body: fd });
        if (!res.ok) {
          alert('Error subiendo la imagen del hero. Intenta de nuevo.');
          return;
        }
      }
      if (aboutImage) {
        alert('La subida de imagen de Nosotros requiere actualización del servidor.');
      }
      window.dispatchEvent(new CustomEvent('showToast', { detail: '✅ Configuración guardada. Recarga la página principal para ver los cambios.' }));
      setHeroImage(null);
      setAboutImage(null);
    } catch (err) {
      console.error(err);
      alert('Error guardando configuración');
    }
  };

  const deleteProduct = async (id: string) => {
    if (!confirm('¿Seguro que deseas eliminar este producto?')) return;
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/productos/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    fetchData();
  };

  const updateReviewStatus = async (id: string, estado: string) => {
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/reviews/${id}/estado`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ estado })
    });
    fetchData();
  };

  const deleteReview = async (id: string) => {
    if (!confirm('¿Seguro que deseas eliminar esta reseña permanentemente?')) return;
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/reviews/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    fetchData();
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    window.location.href = '/';
  };

  if (!metricas) return <div style={{ padding: '2rem', textAlign: 'center' }}>Cargando consola de mando...</div>;

  const chartData = metricas.chartData && metricas.chartData.length > 0 ? metricas.chartData : [
    { fecha: new Date().toISOString().split('T')[0], ingresos: 0 } // dummy data for empty state
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--crema-natural)' }}>
      {/* Sidebar */}
      <div style={{ width: '280px', backgroundColor: 'var(--beige-arena)', padding: '2rem 1rem', display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ fontSize: '1.2rem', color: 'var(--verde-bosque)', marginBottom: '3rem', paddingLeft: '1rem', letterSpacing: '2px', textTransform: 'uppercase' }}>
          Consola de Mando
        </h2>
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          <button 
            onClick={() => setTab('ventas')} 
            style={{ textAlign: 'left', padding: '1rem', border: 'none', background: tab === 'ventas' ? 'var(--blanco)' : 'transparent', borderRadius: '8px', cursor: 'pointer', fontWeight: tab === 'ventas' ? 'bold' : 'normal', color: 'var(--cafe-madera)' }}
          >
            Ventas & Pedidos
          </button>
          <button 
            onClick={() => setTab('productos')} 
            style={{ textAlign: 'left', padding: '1rem', border: 'none', background: tab === 'productos' ? 'var(--blanco)' : 'transparent', borderRadius: '8px', cursor: 'pointer', fontWeight: tab === 'productos' ? 'bold' : 'normal', color: 'var(--cafe-madera)' }}
          >
            Productos
          </button>
          <button 
            onClick={() => setTab('resenas')} 
            style={{ textAlign: 'left', padding: '1rem', border: 'none', background: tab === 'resenas' ? 'var(--blanco)' : 'transparent', borderRadius: '8px', cursor: 'pointer', fontWeight: tab === 'resenas' ? 'bold' : 'normal', color: 'var(--cafe-madera)' }}
          >
            Reseñas
          </button>
          <button 
            onClick={() => setTab('config')} 
            style={{ textAlign: 'left', padding: '1rem', border: 'none', background: tab === 'config' ? 'var(--blanco)' : 'transparent', borderRadius: '8px', cursor: 'pointer', fontWeight: tab === 'config' ? 'bold' : 'normal', color: 'var(--cafe-madera)' }}
          >
            Configuración
          </button>
        </nav>
        <button 
          onClick={handleLogout}
          style={{ marginTop: 'auto', textAlign: 'left', padding: '1rem', border: 'none', background: 'transparent', cursor: 'pointer', color: 'red', fontWeight: 'bold' }}
        >
          Cerrar Sesión
        </button>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, padding: '3rem' }}>
        {tab === 'ventas' && (
          <>
            <h1 style={{ marginBottom: '2rem' }}>Ventas & Pedidos</h1>
            <div className="grid grid-cols-4" style={{ marginBottom: '3rem' }}>
              <div style={{ padding: '1.5rem', backgroundColor: 'var(--blanco)', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--verde-salvia)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Ingresos Totales</h3>
                <p style={{ fontSize: '2rem', color: 'var(--verde-bosque)', fontWeight: 'bold', margin: 0 }}>{formatPrice(metricas.ingresosTotales)}</p>
              </div>
              <div style={{ padding: '1.5rem', backgroundColor: 'var(--blanco)', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--verde-salvia)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Ingresos Hoy</h3>
                <p style={{ fontSize: '2rem', color: 'var(--cafe-madera)', fontWeight: 'bold', margin: 0 }}>{formatPrice(metricas.ingresosHoy)}</p>
              </div>
              <div style={{ padding: '1.5rem', backgroundColor: 'var(--blanco)', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--verde-salvia)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Órdenes Totales</h3>
                <p style={{ fontSize: '2rem', color: 'var(--verde-bosque)', fontWeight: 'bold', margin: 0 }}>{metricas.ordenesTotales}</p>
              </div>
              <div style={{ padding: '1.5rem', backgroundColor: 'var(--blanco)', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--verde-salvia)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Órdenes Pendientes</h3>
                <p style={{ fontSize: '2rem', color: 'red', fontWeight: 'bold', margin: 0 }}>{metricas.ordenesPendientes}</p>
              </div>
            </div>

            <div style={{ backgroundColor: 'var(--blanco)', borderRadius: '12px', padding: '2rem', marginBottom: '3rem', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Flujo de Ingresos Diarios (₡)</h3>
              <div style={{ height: 350, width: '100%' }}>
                <ResponsiveContainer>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="fecha" axisLine={false} tickLine={false} tick={{fill: 'var(--verde-oliva)', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: 'var(--verde-oliva)', fontSize: 12}} />
                    <Tooltip cursor={{fill: 'rgba(0,0,0,0.03)'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="ingresos" fill="var(--cafe-madera)" radius={[4, 4, 0, 0]} maxBarSize={50} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ backgroundColor: 'var(--blanco)', borderRadius: '12px', padding: '2rem', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
              <h3 style={{ marginBottom: '1.5rem' }}>Gestión de Pedidos</h3>
              {ordenes.length === 0 ? <p style={{ color: 'var(--verde-salvia)' }}>No hay pedidos recientes.</p> : (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--crema-natural)' }}>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>ID</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Cliente</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Fecha</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Total</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Comprobante</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Estado</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenes.slice().reverse().map(o => (
                      <tr key={o.id} style={{ borderBottom: '1px solid var(--crema-natural)' }}>
                        <td style={{ padding: '1rem', fontSize: '0.8rem' }}>{o.id}</td>
                        <td style={{ padding: '1rem' }}>
                          <strong>{o.cliente.nombre}</strong><br/>
                          <small style={{ color: 'var(--verde-salvia)' }}>{o.cliente.telefono}</small>
                        </td>
                        <td style={{ padding: '1rem' }}>{new Date(o.fecha).toLocaleDateString()}</td>
                        <td style={{ padding: '1rem', fontWeight: 'bold', color: 'var(--cafe-madera)' }}>{formatPrice(o.total)}</td>
                        <td style={{ padding: '1rem' }}>
                          {o.comprobanteUrl ? (
                            <a href={o.comprobanteUrl} target="_blank" rel="noreferrer" title="Ver Recibo Completo">
                              <img src={o.comprobanteUrl} alt="Recibo" style={{ width: '45px', height: '45px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--beige-arena)', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }} />
                            </a>
                          ) : <span style={{ color: 'var(--verde-salvia)' }}>Sin Comprobante</span>}
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ 
                            padding: '0.25rem 0.75rem', 
                            borderRadius: '12px', 
                            fontSize: '0.75rem',
                            fontWeight: 'bold',
                            backgroundColor: o.estado === 'Confirmado' ? '#e6f4ea' : '#fce8e6',
                            color: o.estado === 'Confirmado' ? '#137333' : '#c5221f'
                          }}>
                            {o.estado}
                          </span>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <select 
                            value={o.estado} 
                            onChange={e => updateOrderStatus(o.id, e.target.value)}
                            style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--beige-arena)', backgroundColor: 'var(--crema-natural)' }}
                          >
                            <option value="Pendiente de confirmación">Pendiente</option>
                            <option value="Confirmado">Confirmado (Pago OK)</option>
                            <option value="Enviado">Enviado</option>
                            <option value="Cancelado">Cancelado</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* BOT STATUS WIDGET MOVIDO A VENTAS */}
            <div style={{ backgroundColor: 'var(--blanco)', borderRadius: '12px', padding: '2rem', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', marginTop: '3rem' }}>
              <h3 style={{ marginBottom: '1rem', fontSize: '1.2rem', color: 'var(--verde-bosque)' }}>Notificaciones de WhatsApp (Bot)</h3>
              <p style={{ marginBottom: '1.5rem', color: 'var(--verde-oliva)', fontSize: '0.9rem' }}>Vincula tu cuenta de WhatsApp escaneando el código QR para recibir notificaciones automáticas cuando un cliente realiza una compra.</p>
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', backgroundColor: 'var(--crema-natural)', padding: '2rem', borderRadius: '8px' }}>
                <div style={{ marginBottom: '1rem', fontWeight: 'bold' }}>
                  Estado Actual: <span style={{ color: botStatus?.status === 'CONNECTED' ? '#137333' : '#c5221f' }}>{botStatus?.status || 'Desconocido'}</span>
                </div>
                
                {botStatus?.status === 'QR' && botStatus.qr ? (
                  <div style={{ textAlign: 'center' }}>
                    <img src={botStatus.qr} alt="Escanea el código QR" style={{ width: '200px', height: '200px', borderRadius: '8px', border: '2px solid var(--beige-arena)', padding: '0.5rem', backgroundColor: '#fff' }} />
                    <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>Escanea este código con tu WhatsApp (Dispositivos vinculados) para activar las notificaciones.</p>
                  </div>
                ) : botStatus?.status === 'CONNECTED' ? (
                  <div style={{ textAlign: 'center', color: '#137333' }}>
                    <span style={{ fontSize: '3rem' }}>✅</span>
                    <p style={{ marginTop: '0.5rem', fontWeight: 'bold' }}>El bot está conectado correctamente.</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>Recibirás una notificación cuando entre un nuevo pedido.</p>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--cafe-madera)' }}>
                    <span style={{ fontSize: '2rem' }}>⏳</span>
                    <p style={{ marginTop: '0.5rem' }}>Esperando código QR o conexión...</p>
                    <button onClick={fetchData} className="btn-secondary" style={{ marginTop: '1rem' }}>Actualizar Estado</button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === 'productos' && (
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
                  <div className="grid grid-cols-2" style={{ gap: '1rem' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 'bold' }}>Precio (₡)</label>
                      <input required type="number" style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={formData.precio} onChange={e => setFormData({...formData, precio: e.target.value})} />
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
                        const file = imageFiles && imageFiles[index];
                        const existingUrl = formData.imagenes && formData.imagenes[index] ? formData.imagenes[index] : (index === 0 ? formData.imagen : null);
                        
                        return (
                          <div key={index} style={{ position: 'relative', width: '80px', height: '80px' }}>
                            <div style={{ width: '100%', height: '100%', backgroundColor: 'var(--crema-natural)', borderRadius: '8px', border: '2px dashed var(--verde-salvia)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer' }}>
                              {file ? (
                                <img src={URL.createObjectURL(file)} alt={`Preview ${index}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : existingUrl ? (
                                <img src={existingUrl} alt={`Actual ${index}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <span style={{ fontSize: '1.5rem', color: 'var(--verde-salvia)' }}>+</span>
                              )}
                            </div>
                            {/* We just use one multi-select input hidden, but visual boxes trigger it, or they can just use the input below */}
                          </div>
                        );
                      })}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--verde-oliva)', marginTop: '0.5rem' }}>Haz clic en "Seleccionar archivos" para subir varias imágenes a la vez.</p>
                    <input type="file" accept="image/*" multiple max="4" onChange={e => {
                      if (e.target.files && e.target.files.length > 4) {
                        alert('Solo puedes seleccionar un máximo de 4 imágenes');
                        e.target.value = '';
                      } else {
                        setImageFiles(e.target.files);
                      }
                    }} style={{ marginTop: '0.5rem' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="submit" className="btn-primary" style={{ flex: 1, padding: '1rem' }}>{formData.id ? 'Guardar Cambios' : 'Añadir Producto'}</button>
                    {formData.id && (
                      <button type="button" onClick={() => { setFormData({ id: '', nombre: '', categoria: '', precio: '', descripcion: '', dimensiones: '', tipoMadera: '', oferta: false, imagen: '', imagenes: [] }); setImageFiles(null); }} className="btn-secondary" style={{ padding: '1rem' }}>Cancelar</button>
                    )}
                  </div>
                </form>
              </div>

              {/* Listado de Productos */}
              <div>
                <h2 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>Productos Guardados</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '800px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                  {productos.map(p => (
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
                        <button onClick={() => setFormData(p)} style={{ padding: '0.5rem 1rem', cursor: 'pointer', borderRadius: '4px', border: '1px solid var(--beige-arena)', background: 'var(--crema-natural)' }}>Editar</button>
                        <button onClick={() => deleteProduct(p.id)} style={{ padding: '0.5rem 1rem', cursor: 'pointer', color: 'red', border: 'none', background: 'transparent' }}>Borrar</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'config' && (
          <>
            <h1 style={{ marginBottom: '2rem' }}>Configuración del Sitio</h1>
            <div style={{ backgroundColor: 'var(--blanco)', borderRadius: '12px', padding: '2rem', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', maxWidth: '600px' }}>
              <form onSubmit={handleConfigSubmit}>
                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--verde-bosque)' }}>Imagen Principal (Hero)</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: '120px', height: '80px', backgroundColor: 'var(--crema-natural)', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px dashed var(--verde-salvia)' }}>
                      {heroImage ? (
                        <img src={URL.createObjectURL(heroImage)} alt="Hero" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span style={{ fontSize: '0.7rem', color: 'var(--verde-salvia)' }}>Previsualización</span>
                      )}
                    </div>
                    <input type="file" accept="image/*" onChange={e => setHeroImage(e.target.files?.[0] || null)} />
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)', marginTop: '0.5rem' }}>Recomendado: Imagen horizontal de alta calidad.</p>
                </div>

                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--verde-bosque)' }}>Imagen "Sobre Nosotros"</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ width: '80px', height: '100px', backgroundColor: 'var(--crema-natural)', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '1px dashed var(--verde-salvia)' }}>
                      {aboutImage ? (
                        <img src={URL.createObjectURL(aboutImage)} alt="About" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span style={{ fontSize: '0.7rem', color: 'var(--verde-salvia)' }}>Previsualización</span>
                      )}
                    </div>
                    <input type="file" accept="image/*" onChange={e => setAboutImage(e.target.files?.[0] || null)} />
                  </div>
                </div>

                <button type="submit" className="btn-primary" style={{ padding: '1rem 2rem' }}>Guardar Configuración</button>
              </form>
            </div>
          </>
        )}

        {tab === 'resenas' && (
          <>
            <h1 style={{ marginBottom: '2rem' }}>Aprobación de Reseñas</h1>
            <div style={{ backgroundColor: 'var(--blanco)', borderRadius: '12px', padding: '2rem', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
              {reviews.length === 0 ? <p style={{ color: 'var(--verde-salvia)' }}>No hay reseñas en el sistema.</p> : (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--crema-natural)' }}>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Cliente / Ciudad</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Calificación</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Comentario</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Fecha</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Estado</th>
                      <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.map(r => (
                      <tr key={r._id} style={{ borderBottom: '1px solid var(--crema-natural)' }}>
                        <td style={{ padding: '1rem' }}>
                          <strong>{r.nombreCliente}</strong><br/>
                          <small style={{ color: 'var(--verde-salvia)' }}>{r.ciudad}</small>
                        </td>
                        <td style={{ padding: '1rem', color: '#F59E0B' }}>
                          {'★'.repeat(r.calificacion)}{'☆'.repeat(5 - r.calificacion)}
                        </td>
                        <td style={{ padding: '1rem', fontStyle: 'italic', maxWidth: '300px', wordWrap: 'break-word' }}>"{r.comentario}"</td>
                        <td style={{ padding: '1rem', fontSize: '0.85rem' }}>{new Date(r.fecha).toLocaleDateString()}</td>
                        <td style={{ padding: '1rem' }}>
                          <span style={{ 
                            padding: '0.25rem 0.75rem', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold',
                            backgroundColor: r.estado === 'Aprobada' ? '#e6f4ea' : r.estado === 'Rechazada' ? '#fce8e6' : '#fef7e0',
                            color: r.estado === 'Aprobada' ? '#137333' : r.estado === 'Rechazada' ? '#c5221f' : '#b06000'
                          }}>
                            {r.estado}
                          </span>
                        </td>
                        <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                          {r.estado !== 'Aprobada' && <button onClick={() => updateReviewStatus(r._id, 'Aprobada')} style={{ padding: '0.5rem', backgroundColor: '#e6f4ea', color: '#137333', border: '1px solid #137333', borderRadius: '4px', cursor: 'pointer' }}>Aprobar</button>}
                          {r.estado !== 'Rechazada' && <button onClick={() => updateReviewStatus(r._id, 'Rechazada')} style={{ padding: '0.5rem', backgroundColor: '#fce8e6', color: '#c5221f', border: '1px solid #c5221f', borderRadius: '4px', cursor: 'pointer' }}>Rechazar</button>}
                          <button onClick={() => deleteReview(r._id)} style={{ padding: '0.5rem', backgroundColor: 'transparent', color: 'red', border: 'none', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.8rem' }}>Borrar</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default AdminDashboard;
