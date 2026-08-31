import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { formatPrice } from '../utils';

const Checkout = () => {
  const [cart, setCart] = useState<any[]>([]);
  const [formData, setFormData] = useState({ nombre: '', telefono: '', email: '', direccion: '' });
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const savedCart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCart(savedCart);
    const sum = savedCart.reduce((acc: number, item: any) => {
      const precioUnit = (item.cantidad >= 6 && item.precioPorMayor) ? parseFloat(item.precioPorMayor) : parseFloat(item.precio);
      return acc + (precioUnit * item.cantidad);
    }, 0);
    setTotal(sum);
  }, []);

  const handleFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setReceipt(file);
      setReceiptPreview(URL.createObjectURL(file));
    } else {
      alert('Por favor selecciona una imagen válida.');
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // 1. Crear Orden
      const orderRes = await fetch('/api/ordenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente: formData,
          productos: cart.map(item => {
            const precioUnit = (item.cantidad >= 6 && item.precioPorMayor) ? parseFloat(item.precioPorMayor) : parseFloat(item.precio);
            return { id: item.id, cantidad: item.cantidad, precioUnitario: precioUnit };
          }),
          total
        })
      });
      const orderData = await orderRes.json();
      setCreatedOrder(orderData);
      
      localStorage.removeItem('cart');
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      console.error(err);
      alert('Hubo un error procesando la orden.');
    }
  };

  const handleUploadReceipt = async () => {
    if (!receipt) return alert('Debes adjuntar el comprobante de pago.');
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('comprobante', receipt);
      await fetch(`/api/ordenes/${createdOrder.id}/comprobante`, {
        method: 'POST',
        body: formDataUpload
      });
      window.dispatchEvent(new CustomEvent('showToast', { detail: 'Comprobante enviado exitosamente' }));
      navigate('/');
    } catch(err) {
      alert('Error subiendo el comprobante.');
    }
  };

  const handleWhatsApp = () => {
    const msg = `Hola, te envío el comprobante de mi pedido ${createdOrder.id}.`;
    window.open(`https://wa.me/50688888888?text=${encodeURIComponent(msg)}`, '_blank');
    navigate('/');
  };

  const removeFromCart = (id: string) => {
    const newCart = cart.filter(c => c.id !== id);
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
    window.dispatchEvent(new Event('cartUpdated'));
    setTotal(newCart.reduce((acc: number, item: any) => {
      const precioUnit = (item.cantidad >= 6 && item.precioPorMayor) ? parseFloat(item.precioPorMayor) : parseFloat(item.precio);
      return acc + (precioUnit * item.cantidad);
    }, 0));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    window.dispatchEvent(new CustomEvent('showToast', { detail: '¡Copiado!' }));
  };

  if (!createdOrder && cart.length === 0) return (
    <div className="container py-2 text-center" style={{ minHeight: '50vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <h2 style={{ color: 'var(--verde-bosque)', marginBottom: '1rem' }}>Tu carrito está vacío</h2>
      <Link to="/catalogo" className="btn-primary">Ver Catálogo</Link>
    </div>
  );

  return (
    <div className="container py-2" style={{ paddingBottom: isMobile && !createdOrder ? '80px' : '2rem' }}>
      {!createdOrder ? (
        <>
          <h1 className="text-center" style={{ marginBottom: '2rem' }}>Finalizar Compra</h1>
          
          <div className="grid grid-cols-2">
            {/* Carrito y Total */}
            <div>
              <h2 style={{ marginBottom: '1rem' }}>Tu Pedido</h2>
              <div style={{ backgroundColor: 'var(--blanco)', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                {cart.map(item => {
                  const precioUnit = (item.cantidad >= 6 && item.precioPorMayor) ? parseFloat(item.precioPorMayor) : parseFloat(item.precio);
                  return (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--crema-natural)' }}>
                    <div>
                      <h4 style={{ margin: 0 }}>{item.nombre}</h4>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--verde-salvia)' }}>Cant: {item.cantidad} x {formatPrice(precioUnit)} {item.cantidad >= 6 && item.precioPorMayor ? '(Por mayor)' : ''}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: 0, fontWeight: 'bold' }}>{formatPrice(item.cantidad * precioUnit)}</p>
                      <button onClick={() => removeFromCart(item.id)} style={{ color: '#c5221f', border: 'none', background: 'none', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold', padding: '0.5rem 0' }}>Eliminar</button>
                    </div>
                  </div>
                )})}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem', fontSize: '1.2rem' }}>
                  <strong>Total a Pagar:</strong>
                  <strong style={{ color: 'var(--verde-bosque)' }}>{formatPrice(total)}</strong>
                </div>
              </div>
            </div>

            {/* Formulario */}
            <div>
              <h2 style={{ marginBottom: '1rem' }}>Datos de Envío</h2>
              <form id="checkout-form" onSubmit={handleCreateOrder} style={{ backgroundColor: 'var(--blanco)', padding: '2rem', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Nombre Completo</label>
                  <input required autoComplete="name" style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Teléfono (WhatsApp)</label>
                  <input required type="tel" autoComplete="tel" style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)' }} value={formData.telefono} onChange={e => setFormData({...formData, telefono: e.target.value})} />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Dirección Exacta de Entrega</label>
                  <textarea required autoComplete="street-address" style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--beige-arena)', minHeight: '80px' }} value={formData.direccion} onChange={e => setFormData({...formData, direccion: e.target.value})} />
                </div>

                {!isMobile && (
                  <button type="submit" form="checkout-form" className="btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', marginTop: '1rem' }}>
                    Generar Orden
                  </button>
                )}
              </form>
            </div>
          </div>
          
          {/* Botón Flotante de Confirmar en Móvil */}
          {isMobile && (
            <div style={{ 
              position: 'fixed', 
              bottom: 0, left: 0, right: 0, 
              backgroundColor: 'var(--blanco)', 
              padding: '1rem 1.5rem', 
              boxShadow: '0 -4px 20px rgba(0,0,0,0.1)', 
              zIndex: 1000
            }}>
              <button type="submit" form="checkout-form" className="btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', margin: 0 }}>
                Generar Orden ({formatPrice(total)})
              </button>
            </div>
          )}
        </>
      ) : (
        <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center', backgroundColor: 'var(--crema-natural)', padding: isMobile ? '2rem 1rem' : '3rem', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}>
          <div style={{ width: '60px', height: '60px', backgroundColor: 'var(--verde-bosque)', color: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto', fontSize: '2rem' }}>
            ✓
          </div>
          <p style={{ fontWeight: 600, letterSpacing: '2px', color: 'var(--verde-oliva)', margin: 0, fontSize: '0.9rem' }}>ORDEN GENERADA</p>
          <h2 style={{ fontSize: isMobile ? '1.5rem' : '2rem', marginBottom: '1rem', color: 'var(--cafe-madera)' }}>¡Falta un paso más!</h2>
          <p style={{ marginBottom: '2rem', color: 'var(--verde-salvia)', lineHeight: 1.6 }}>Tu orden fue creada exitosamente. Ahora realiza el pago por SINPE Móvil y adjunta tu comprobante para procesar el pedido.</p>
          
          <div style={{ display: 'inline-block', border: '1px dashed var(--verde-oliva)', padding: '1rem 2rem', borderRadius: '8px', marginBottom: '2rem' }}>
            <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--verde-oliva)', textTransform: 'uppercase' }}>Número de Orden</p>
            <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--negro-carbon)' }}>{createdOrder.id}</p>
          </div>

          {/* SINPE Block con Botones Copiar */}
          <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: '1.5rem', marginBottom: '2rem', backgroundColor: 'var(--blanco)', padding: '1.5rem', borderRadius: '8px', alignItems: 'center', textAlign: isMobile ? 'center' : 'left', border: '1px solid var(--beige-arena)' }}>
            <div style={{ width: '100px', height: '100px', backgroundColor: '#fff', padding: '0.5rem', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)', flexShrink: 0 }}>
              <img src="/uploads/qr_sinpe_placeholder.png" alt="QR SINPE" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={(e) => { (e.target as HTMLImageElement).src = 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=62086364' }} />
            </div>
            <div style={{ flex: 1, width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: isMobile ? 'center' : 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: 'var(--verde-bosque)' }}>SINPE: 6208-6364</p>
                <button type="button" onClick={() => copyToClipboard('62086364')} style={{ background: 'var(--crema-natural)', border: '1px solid var(--beige-arena)', borderRadius: '4px', padding: '0.3rem 0.6rem', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.2rem', color: 'var(--verde-bosque)', marginLeft: '1rem' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                  Copiar
                </button>
              </div>
              <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem' }}>A nombre de: <strong>Flor Conejo Castro</strong></p>
              <p style={{ margin: '0', fontSize: '0.85rem', color: 'var(--verde-oliva)' }}>Monto a pagar: <strong style={{ fontSize: '1rem', color: 'var(--cafe-madera)' }}>{formatPrice(createdOrder.total)}</strong></p>
            </div>
          </div>

          {/* Subir Comprobante (Botón optimizado para móvil) */}
          <div style={{ marginBottom: '2rem' }}>
            {!receiptPreview ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                style={{ 
                  border: isDragging ? '2px dashed var(--verde-bosque)' : '2px dashed var(--verde-salvia)', 
                  backgroundColor: isDragging ? '#e8f0e5' : 'var(--blanco)',
                  borderRadius: '8px', padding: '1.5rem', textAlign: 'center', cursor: 'pointer', transition: 'all 0.3s',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '120px'
                }}
              >
                <div style={{ fontSize: '2rem', color: 'var(--verde-salvia)', marginBottom: '0.5rem' }}>📷</div>
                <p style={{ margin: 0, fontWeight: '500', color: 'var(--cafe-madera)', fontSize: '1.1rem' }}>
                  {isMobile ? 'Toca aquí para subir comprobante' : 'Adjuntar comprobante SINPE'}
                </p>
                {!isMobile && <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>(O arrastra la imagen aquí)</p>}
              </div>
            ) : (
              <div style={{ position: 'relative', border: '1px solid var(--beige-arena)', borderRadius: '8px', overflow: 'hidden' }}>
                <img src={receiptPreview} alt="Comprobante" style={{ width: '100%', maxHeight: '200px', objectFit: 'contain', backgroundColor: '#f0f0f0' }} />
                <button 
                  type="button" 
                  onClick={() => { setReceipt(null); setReceiptPreview(null); }}
                  style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', fontWeight: 'bold', color: 'red', boxShadow: '0 2px 5px rgba(0,0,0,0.2)' }}
                >
                  ×
                </button>
              </div>
            )}
            <input type="file" accept="image/*" ref={fileInputRef} onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} style={{ display: 'none' }} />
          </div>

          {receiptPreview ? (
            <button onClick={handleUploadReceipt} className="btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', marginBottom: '1rem' }}>
              Subir Comprobante
            </button>
          ) : null}

          <button onClick={handleWhatsApp} style={{ width: '100%', padding: '1rem', fontSize: '1.1rem', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: 'bold', marginBottom: '1rem', transition: 'background 0.3s' }} onMouseOver={e => e.currentTarget.style.backgroundColor = '#128C7E'} onMouseOut={e => e.currentTarget.style.backgroundColor = '#25D366'}>
            <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24"><path d="M12.031 0C5.385 0 0 5.385 0 12.031c0 2.115.549 4.181 1.591 6.002L.004 24l6.111-1.603c1.758.956 3.743 1.464 5.916 1.464 6.646 0 12.031-5.385 12.031-12.031S18.677 0 12.031 0zm0 21.86c-1.782 0-3.526-.479-5.053-1.385l-.362-.215-3.754.985.996-3.664-.236-.376C2.652 15.7 2.17 13.91 2.17 12.031c0-5.438 4.423-9.861 9.861-9.861s9.861 4.423 9.861 9.861-4.423 9.861-9.861 9.861zm5.414-7.394c-.297-.149-1.758-.868-2.031-.967-.272-.1-.471-.149-.669.149-.198.297-.768.967-.942 1.165-.174.198-.348.223-.645.074-.297-.149-1.255-.462-2.39-1.474-.882-.788-1.478-1.761-1.652-2.058-.174-.297-.018-.458.13-.606.134-.133.297-.348.446-.52.149-.174.198-.297.297-.496.1-.198.05-.371-.025-.52-.074-.149-.669-1.611-.916-2.206-.241-.579-.486-.501-.669-.51-.174-.008-.371-.01-.57-.01-.198 0-.52.074-.793.371-.272.297-1.041 1.016-1.041 2.477 0 1.461 1.065 2.873 1.214 3.071.149.198 2.096 3.197 5.076 4.484.709.307 1.263.491 1.694.629.712.227 1.36.195 1.872.118.574-.086 1.758-.718 2.006-1.413.248-.694.248-1.289.174-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
            También puedes enviar por WhatsApp
          </button>
          
          <Link to="/" style={{ color: 'var(--verde-salvia)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 'bold' }}>Volver al Inicio</Link>
        </div>
      )}
    </div>
  );
};

export default Checkout;
