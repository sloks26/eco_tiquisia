import React, { useEffect, useState } from 'react';
import AdminSales from './admin/AdminSales';
import AdminProducts from './admin/AdminProducts';
import AdminConfig from './admin/AdminConfig';
import AdminReviews from './admin/AdminReviews';

const loadAdminData = async () => {
  const token = localStorage.getItem('adminToken');
  const headers = { Authorization: `Bearer ${token}` };
  const [metRes, ordRes, prodRes, revRes] = await Promise.all([
    fetch('/api/config/metricas', { headers }),
    fetch('/api/ordenes', { headers }),
    fetch('/api/productos'),
    fetch('/api/reviews', { headers }),
  ]);
  const [metricas, ordenes, productos, reviews] = await Promise.all([
    metRes.json(),
    ordRes.json(),
    prodRes.json(),
    revRes.json(),
  ]);
  return { metricas, ordenes, productos, reviews };
};

const AdminDashboard = () => {
  const [tab, setTab] = useState<'ventas' | 'productos' | 'config' | 'resenas'>('ventas');
  const [metricas, setMetricas] = useState<any>(null);
  const [ordenes, setOrdenes] = useState<any[]>([]);
  const [productos, setProductos] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);

  // Formulario de productos
  const [formData, setFormData] = useState({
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
    imagenes: [] as string[],
  });
  const [imageFiles, setImageFiles] = useState<(File | null)[]>([null, null, null, null]);

  // Formulario de configuracion
  const [heroImage, setHeroImage] = useState<File | null>(null);
  const [aboutImage, setAboutImage] = useState<File | null>(null);

  // Bot status
  const [botStatus, setBotStatus] = useState<{ status: string; qr: string } | null>(null);

  const fetchData = async () => {
    try {
      const data = await loadAdminData();
      setMetricas(data.metricas);
      setOrdenes(data.ordenes);
      setProductos(data.productos);
      setReviews(data.reviews);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    let active = true;
    loadAdminData()
      .then((data) => {
        if (!active) return;
        setMetricas(data.metricas);
        setOrdenes(data.ordenes);
        setProductos(data.productos);
        setReviews(data.reviews);
      })
      .catch(console.error);

    // Polling del estado del bot cada 5 segundos si no está conectado
    const interval = setInterval(() => {
      const token = localStorage.getItem('adminToken');
      fetch('/api/bot/status', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
        .then((res) => res.json())
        .then((data) => {
          setBotStatus(data);
        })
        .catch(console.error);
    }, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const updateOrderStatus = async (id: string, estado: string) => {
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/ordenes/${id}/estado`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ estado }),
    });
    fetchData();
  };

  const deleteOrder = async (id: string) => {
    if (!confirm('¿Seguro que deseas eliminar este pedido? Esta acción no se puede deshacer.'))
      return;
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/ordenes/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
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
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      const productId = isEdit ? formData.id : data.id;

      const hasFiles = imageFiles.some((f) => f !== null);
      if (hasFiles || isEdit) {
        const fd = new FormData();

        // Always pass the array of existing images exactly as they should be kept
        const existingImagesForBackend = [0, 1, 2, 3].map((i) => {
          if (imageFiles[i] !== null) return null; // A new file is replacing this slot
          return formData.imagenes && formData.imagenes[i]
            ? formData.imagenes[i]
            : i === 0 && formData.imagen
              ? formData.imagen
              : null;
        });

        fd.append('existingImages', JSON.stringify(existingImagesForBackend));

        imageFiles.forEach((file) => {
          if (file) fd.append('media', file);
        });

        // Solo enviamos si hay cambios reales en las imágenes o es nuevo con imágenes
        if (hasFiles) {
          await fetch(`/api/productos/${productId}/media`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: fd,
          });
        }
      }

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
      fetchData();
      window.dispatchEvent(new Event('productsUpdated'));
      window.dispatchEvent(
        new CustomEvent('showToast', { detail: 'Producto guardado correctamente' })
      );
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
        const res = await fetch('/api/config/hero', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        if (!res.ok) {
          alert('Error subiendo la imagen del hero. Intenta de nuevo.');
          return;
        }
      }
      if (aboutImage) {
        alert('La subida de imagen de Nosotros requiere actualización del servidor.');
      }
      window.dispatchEvent(
        new CustomEvent('showToast', {
          detail: '✅ Configuración guardada. Recarga la página principal para ver los cambios.',
        })
      );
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
    await fetch(`/api/productos/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchData();
  };

  const updateReviewStatus = async (id: string, estado: string) => {
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/reviews/${id}/estado`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ estado }),
    });
    fetchData();
  };

  const deleteReview = async (id: string) => {
    if (!confirm('¿Seguro que deseas eliminar esta reseña permanentemente?')) return;
    const token = localStorage.getItem('adminToken');
    await fetch(`/api/reviews/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchData();
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // continuar limpieza local incluso si la red falla
      }
    }
    localStorage.removeItem('adminToken');
    window.location.href = '/';
  };

  if (!metricas)
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Cargando consola de mando...</div>;

  const chartData =
    metricas.chartData && metricas.chartData.length > 0
      ? metricas.chartData
      : [{ fecha: new Date().toISOString().split('T')[0], ingresos: 0 }];

  const isMobile = window.innerWidth <= 768;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        minHeight: '100vh',
        backgroundColor: 'var(--crema-natural)',
      }}
    >
      {/* Sidebar desktop / Tabs móvil */}
      {isMobile ? (
        // MÓVIL: barra de tabs horizontal en la parte superior
        <div
          style={{
            backgroundColor: 'var(--beige-arena)',
            padding: '0.75rem 0.5rem',
            borderBottom: '2px solid rgba(0,0,0,0.08)',
            overflowX: 'auto',
            display: 'flex',
            gap: '0.25rem',
            flexShrink: 0,
          }}
        >
          {[
            { key: 'ventas', label: 'Ventas' },
            { key: 'productos', label: 'Productos' },
            { key: 'resenas', label: 'Reseñas' },
            { key: 'config', label: 'Config' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setTab(key as any)}
              style={{
                padding: '0.6rem 1rem',
                border: 'none',
                borderRadius: '8px',
                background: tab === key ? 'var(--verde-bosque)' : 'transparent',
                color: tab === key ? 'var(--blanco)' : 'var(--cafe-madera)',
                fontWeight: tab === key ? 'bold' : 'normal',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                fontSize: '0.85rem',
              }}
            >
              {label}
            </button>
          ))}
          <button
            onClick={handleLogout}
            style={{
              marginLeft: 'auto',
              padding: '0.6rem 1rem',
              border: 'none',
              borderRadius: '8px',
              background: 'transparent',
              color: 'red',
              fontWeight: 'bold',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              fontSize: '0.85rem',
            }}
          >
            Salir
          </button>
        </div>
      ) : (
        // DESKTOP: sidebar lateral
        <div
          style={{
            width: '280px',
            backgroundColor: 'var(--beige-arena)',
            padding: '2rem 1rem',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
          }}
        >
          <h2
            style={{
              fontSize: '1.2rem',
              color: 'var(--verde-bosque)',
              marginBottom: '3rem',
              paddingLeft: '1rem',
              letterSpacing: '2px',
              textTransform: 'uppercase',
            }}
          >
            Consola de Mando
          </h2>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
            <button
              onClick={() => setTab('ventas')}
              style={{
                textAlign: 'left',
                padding: '1rem',
                border: 'none',
                background: tab === 'ventas' ? 'var(--blanco)' : 'transparent',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: tab === 'ventas' ? 'bold' : 'normal',
                color: 'var(--cafe-madera)',
              }}
            >
              Ventas & Pedidos
            </button>
            <button
              onClick={() => setTab('productos')}
              style={{
                textAlign: 'left',
                padding: '1rem',
                border: 'none',
                background: tab === 'productos' ? 'var(--blanco)' : 'transparent',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: tab === 'productos' ? 'bold' : 'normal',
                color: 'var(--cafe-madera)',
              }}
            >
              Productos
            </button>
            <button
              onClick={() => setTab('resenas')}
              style={{
                textAlign: 'left',
                padding: '1rem',
                border: 'none',
                background: tab === 'resenas' ? 'var(--blanco)' : 'transparent',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: tab === 'resenas' ? 'bold' : 'normal',
                color: 'var(--cafe-madera)',
              }}
            >
              Reseñas
            </button>
            <button
              onClick={() => setTab('config')}
              style={{
                textAlign: 'left',
                padding: '1rem',
                border: 'none',
                background: tab === 'config' ? 'var(--blanco)' : 'transparent',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: tab === 'config' ? 'bold' : 'normal',
                color: 'var(--cafe-madera)',
              }}
            >
              Configuración
            </button>
          </nav>
          <button
            onClick={handleLogout}
            style={{
              marginTop: 'auto',
              textAlign: 'left',
              padding: '1rem',
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: 'red',
              fontWeight: 'bold',
            }}
          >
            Cerrar Sesión
          </button>
        </div>
      )}

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          padding: isMobile ? '1.5rem 1rem' : '3rem',
          overflowX: 'hidden',
          minWidth: 0,
        }}
      >
        {tab === 'ventas' && (
          <AdminSales
            metricas={metricas}
            ordenes={ordenes}
            botStatus={botStatus}
            chartData={chartData}
            updateOrderStatus={updateOrderStatus}
            deleteOrder={deleteOrder}
            fetchData={fetchData}
          />
        )}

        {tab === 'productos' && (
          <AdminProducts
            productos={productos}
            formData={formData}
            setFormData={setFormData}
            imageFiles={imageFiles}
            setImageFiles={setImageFiles}
            handleProductSubmit={handleProductSubmit}
            deleteProduct={deleteProduct}
          />
        )}

        {tab === 'config' && (
          <AdminConfig
            heroImage={heroImage}
            setHeroImage={setHeroImage}
            aboutImage={aboutImage}
            setAboutImage={setAboutImage}
            handleConfigSubmit={handleConfigSubmit}
            isMobile={isMobile}
          />
        )}

        {tab === 'resenas' && (
          <AdminReviews
            reviews={reviews}
            updateReviewStatus={updateReviewStatus}
            deleteReview={deleteReview}
          />
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
