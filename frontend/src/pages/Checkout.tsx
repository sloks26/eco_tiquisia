import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Minus, Plus, Trash2, Copy, Upload, MessageCircle } from 'lucide-react';
import { formatPrice, getProductImages, getWhatsAppUrl } from '../utils';
import { OptimizedPicture } from '../components/common/OptimizedPicture';

const computeCartTotal = (items: any[]) =>
  items.reduce((acc: number, item: any) => {
    const precioUnit =
      item.cantidad >= 6 && item.precioPorMayor
        ? parseFloat(item.precioPorMayor)
        : parseFloat(item.precio);
    return acc + (isNaN(precioUnit) ? 0 : precioUnit * item.cantidad);
  }, 0);

const Checkout = () => {
  const [cart, setCart] = useState<any[]>([]);
  const [formData, setFormData] = useState({ nombre: '', telefono: '', direccion: '' });
  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [orderError, setOrderError] = useState('');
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
    try {
      const savedCart = JSON.parse(localStorage.getItem('cart') || '[]');
      const items = Array.isArray(savedCart) ? savedCart : [];
      setCart(items);
      setTotal(computeCartTotal(items));
    } catch {
      setCart([]);
      setTotal(0);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    };
  }, [receiptPreview]);

  const syncCart = (nextCart: any[]) => {
    setCart(nextCart);
    setTotal(computeCartTotal(nextCart));
    localStorage.setItem('cart', JSON.stringify(nextCart));
    window.dispatchEvent(new Event('cartUpdated'));
  };

  const updateQuantity = (id: string, delta: number) => {
    const updated = cart
      .map((item) =>
        item.id === id ? { ...item, cantidad: Math.max(0, item.cantidad + delta) } : item
      )
      .filter((item) => item.cantidad > 0);
    syncCart(updated);
  };

  const removeFromCart = (id: string) => {
    syncCart(cart.filter((c) => c.id !== id));
  };

  const handleFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      if (receiptPreview) URL.revokeObjectURL(receiptPreview);
      setReceipt(file);
      setReceiptPreview(URL.createObjectURL(file));
    } else {
      alert('Por favor selecciona una imagen válida (JPG o PNG).');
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
    if (submitting || cart.length === 0) return;
    setOrderError('');
    setSubmitting(true);

    try {
      const orderRes = await fetch('/api/ordenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente: formData,
          productos: cart.map((item) => {
            const precioUnit =
              item.cantidad >= 6 && item.precioPorMayor
                ? parseFloat(item.precioPorMayor)
                : parseFloat(item.precio);
            return {
              id: item.id,
              nombre: item.nombre,
              cantidad: item.cantidad,
              precioUnitario: precioUnit,
            };
          }),
          total,
        }),
      });
      if (!orderRes.ok) throw new Error(`HTTP ${orderRes.status}`);
      const orderData = await orderRes.json();
      if (!orderData || !orderData.id) throw new Error('Orden inválida');

      setCreatedOrder(orderData);
      localStorage.removeItem('cart');
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (err) {
      console.error(err);
      setOrderError(
        'No se pudo procesar tu pedido en este momento. Intenta de nuevo o envíanos tu pedido por WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadReceipt = async () => {
    if (!receipt || !createdOrder?.id || uploadingReceipt) return;
    setUploadingReceipt(true);
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('comprobante', receipt);
      const res = await fetch(`/api/ordenes/${createdOrder.id}/comprobante`, {
        method: 'POST',
        body: formDataUpload,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.dispatchEvent(
        new CustomEvent('showToast', { detail: 'Comprobante enviado exitosamente' })
      );
      navigate('/');
    } catch {
      alert('No se pudo subir el comprobante. Puedes enviarlo directamente por WhatsApp.');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleWhatsApp = () => {
    const msg = `Hola Eco Tiquicia, te envío el comprobante de mi pedido ${createdOrder.id} por ${formatPrice(createdOrder.total)}.`;
    window.open(getWhatsAppUrl(msg), '_blank');
    navigate('/');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    window.dispatchEvent(new CustomEvent('showToast', { detail: '¡Número SINPE copiado!' }));
  };

  if (!createdOrder && cart.length === 0) {
    return (
      <div
        className="container py-2 text-center"
        style={{
          minHeight: '55vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBlock: '4rem',
        }}
      >
        <h1
          style={{
            color: 'var(--verde-bosque)',
            marginBottom: '0.75rem',
            fontSize: 'clamp(1.75rem, 3vw, 2.3rem)',
          }}
        >
          Tu carrito está vacío
        </h1>
        <p style={{ color: 'var(--texto-suave)', marginBottom: '1.5rem', maxWidth: '42ch' }}>
          Explora nuestras cajas, cofres, bandejas y huacales hechos a mano en madera natural.
        </p>
        <Link to="/catalogo" className="btn-primary">
          Ver Catálogo
        </Link>
      </div>
    );
  }

  return (
    <div
      className="container py-2"
      style={{
        paddingBlock: 'clamp(1.5rem, 3vw, 2.5rem)',
        paddingBottom: isMobile && !createdOrder ? '100px' : '3rem',
      }}
    >
      {!createdOrder ? (
        <>
          <h1
            className="text-center"
            style={{ marginBottom: '2rem', fontSize: 'clamp(1.85rem, 3vw, 2.5rem)' }}
          >
            Finalizar Compra
          </h1>

          {orderError && (
            <div
              role="alert"
              style={{
                backgroundColor: '#fde8e8',
                color: '#9e2a2b',
                border: '1px solid rgba(158,42,43,0.3)',
                borderRadius: '8px',
                padding: '1rem 1.25rem',
                marginBottom: '1.5rem',
                fontWeight: 500,
              }}
            >
              {orderError}
            </div>
          )}

          <div className="grid grid-cols-2" style={{ gap: '1.75rem', alignItems: 'start' }}>
            {/* Carrito y Total */}
            <div>
              <h2 style={{ marginBottom: '1rem', fontSize: '1.45rem' }}>Tu Pedido</h2>
              <div
                style={{
                  backgroundColor: 'var(--blanco)',
                  padding: isMobile ? '1.15rem' : '1.75rem',
                  borderRadius: '14px',
                  border: '1px solid var(--borde-suave)',
                  boxShadow: 'var(--sombra-card)',
                }}
              >
                {cart.map((item) => {
                  const precioUnit =
                    item.cantidad >= 6 && item.precioPorMayor
                      ? parseFloat(item.precioPorMayor)
                      : parseFloat(item.precio);
                  const thumb = getProductImages(item)[0];
                  return (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.85rem',
                        marginBottom: '1rem',
                        paddingBottom: '1rem',
                        borderBottom: '1px solid var(--crema-natural)',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.85rem',
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        {thumb && (
                          <OptimizedPicture
                            src={thumb}
                            alt={item.nombre}
                            width={116}
                            height={148}
                            loading="eager"
                            pictureStyle={{
                              width: '58px',
                              height: '74px',
                              flexShrink: 0,
                              borderRadius: '10px',
                              overflow: 'hidden',
                              backgroundColor: 'var(--estudio-fondo)',
                            }}
                            imgStyle={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <Link to={`/producto/${item.id}`}>
                            <h3
                              style={{
                                margin: 0,
                                fontSize: '0.98rem',
                                fontFamily: "'Playfair Display', Georgia, serif",
                              }}
                            >
                              {item.nombre}
                            </h3>
                          </Link>
                          <p
                            style={{
                              margin: '0.2rem 0 0.45rem',
                              fontSize: '0.84rem',
                              color: 'var(--verde-oliva)',
                            }}
                          >
                            {formatPrice(precioUnit)} c/u{' '}
                            {item.cantidad >= 6 && item.precioPorMayor ? '(Por mayor)' : ''}
                          </p>
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              border: '1px solid var(--borde-suave)',
                              borderRadius: '999px',
                              backgroundColor: 'var(--crema-clara)',
                            }}
                          >
                            <button
                              type="button"
                              aria-label={`Disminuir cantidad de ${item.nombre}`}
                              onClick={() => updateQuantity(item.id, -1)}
                              style={{
                                width: '32px',
                                height: '32px',
                                border: 'none',
                                background: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--verde-bosque)',
                              }}
                            >
                              <Minus size={13} />
                            </button>
                            <span
                              style={{
                                minWidth: '24px',
                                textAlign: 'center',
                                fontWeight: 700,
                                fontSize: '0.86rem',
                              }}
                            >
                              {item.cantidad}
                            </span>
                            <button
                              type="button"
                              aria-label={`Aumentar cantidad de ${item.nombre}`}
                              onClick={() => updateQuantity(item.id, 1)}
                              style={{
                                width: '32px',
                                height: '32px',
                                border: 'none',
                                background: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--verde-bosque)',
                              }}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          textAlign: 'right',
                          flexShrink: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-end',
                          gap: '0.45rem',
                        }}
                      >
                        <strong style={{ color: 'var(--cafe-madera)', fontSize: '1rem' }}>
                          {formatPrice(item.cantidad * precioUnit)}
                        </strong>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Eliminar ${item.nombre} del carrito`}
                          style={{
                            color: '#9e2a2b',
                            border: 'none',
                            background: 'none',
                            cursor: 'pointer',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            padding: '0.25rem 0',
                          }}
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          <span>Quitar</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '1.25rem',
                    fontSize: '1.2rem',
                  }}
                >
                  <strong>Total a Pagar:</strong>
                  <strong style={{ color: 'var(--verde-bosque)' }}>{formatPrice(total)}</strong>
                </div>
              </div>
            </div>

            {/* Formulario */}
            <div>
              <h2 style={{ marginBottom: '1rem', fontSize: '1.45rem' }}>Datos de Envío</h2>
              <form
                id="checkout-form"
                onSubmit={handleCreateOrder}
                style={{
                  backgroundColor: 'var(--blanco)',
                  padding: isMobile ? '1.15rem' : '1.75rem',
                  borderRadius: '14px',
                  border: '1px solid var(--borde-suave)',
                  boxShadow: 'var(--sombra-card)',
                }}
              >
                <div style={{ marginBottom: '1rem' }}>
                  <label
                    htmlFor="chk-name"
                    style={{
                      display: 'block',
                      marginBottom: '0.45rem',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                    }}
                  >
                    Nombre Completo
                  </label>
                  <input
                    id="chk-name"
                    required
                    autoComplete="name"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: '6px',
                      border: '1px solid var(--borde-suave)',
                    }}
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  />
                </div>
                <div style={{ marginBottom: '1rem' }}>
                  <label
                    htmlFor="chk-phone"
                    style={{
                      display: 'block',
                      marginBottom: '0.45rem',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                    }}
                  >
                    Teléfono (WhatsApp)
                  </label>
                  <input
                    id="chk-phone"
                    required
                    type="tel"
                    autoComplete="tel"
                    placeholder="Ej: 8888-8888"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: '6px',
                      border: '1px solid var(--borde-suave)',
                    }}
                    value={formData.telefono}
                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                  />
                </div>
                <div style={{ marginBottom: '1.25rem' }}>
                  <label
                    htmlFor="chk-address"
                    style={{
                      display: 'block',
                      marginBottom: '0.45rem',
                      fontWeight: 600,
                      fontSize: '0.9rem',
                    }}
                  >
                    Dirección Exacta de Entrega
                  </label>
                  <textarea
                    id="chk-address"
                    required
                    autoComplete="street-address"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      borderRadius: '6px',
                      border: '1px solid var(--borde-suave)',
                      minHeight: '88px',
                    }}
                    value={formData.direccion}
                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                  />
                </div>

                {!isMobile && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary"
                    style={{ width: '100%', padding: '1rem', fontSize: '1.05rem' }}
                  >
                    {submitting ? 'Generando orden...' : 'Generar Orden'}
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* Botón Flotante de Confirmar en Móvil */}
          {isMobile && (
            <div
              style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: 'var(--blanco)',
                padding: '0.9rem 1.25rem',
                boxShadow: '0 -6px 24px rgba(0,0,0,0.1)',
                zIndex: 95,
              }}
            >
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="btn-primary"
                style={{ width: '100%', padding: '0.95rem', fontSize: '1.02rem', margin: 0 }}
              >
                {submitting ? 'Generando orden...' : `Generar Orden (${formatPrice(total)})`}
              </button>
            </div>
          )}
        </>
      ) : (
        <div
          style={{
            maxWidth: '600px',
            margin: '0 auto',
            textAlign: 'center',
            backgroundColor: 'var(--crema-natural)',
            padding: isMobile ? '2rem 1.15rem' : '3rem',
            borderRadius: '16px',
            border: '1px solid var(--borde-suave)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
          }}
        >
          <div
            style={{
              width: '60px',
              height: '60px',
              backgroundColor: 'var(--verde-bosque)',
              color: 'white',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto',
              fontSize: '1.8rem',
            }}
          >
            ✓
          </div>
          <p
            style={{
              fontWeight: 700,
              letterSpacing: '0.12em',
              color: 'var(--verde-oliva)',
              margin: 0,
              fontSize: '0.82rem',
              textTransform: 'uppercase',
            }}
          >
            ORDEN GENERADA
          </p>
          <h1
            style={{
              fontSize: isMobile ? '1.6rem' : '2.1rem',
              margin: '0.35rem 0 0.85rem',
              color: 'var(--cafe-madera)',
            }}
          >
            ¡Falta un paso más!
          </h1>
          <p style={{ marginBottom: '1.75rem', color: 'var(--texto-suave)', lineHeight: 1.65 }}>
            Tu orden fue creada exitosamente. Realiza el pago por SINPE Móvil y adjunta tu
            comprobante o envíanoslo por WhatsApp.
          </p>

          <div
            style={{
              display: 'inline-block',
              border: '1px dashed var(--verde-oliva)',
              padding: '0.9rem 1.75rem',
              borderRadius: '10px',
              marginBottom: '1.75rem',
              backgroundColor: 'var(--blanco)',
            }}
          >
            <p
              style={{
                margin: '0 0 0.25rem 0',
                fontSize: '0.78rem',
                color: 'var(--verde-oliva)',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
            >
              Número de Orden
            </p>
            <p
              style={{
                margin: 0,
                fontSize: '1.4rem',
                fontWeight: 'bold',
                color: 'var(--negro-carbon)',
              }}
            >
              {createdOrder.id}
            </p>
          </div>

          {/* SINPE Block con Copiado Rápido (sin dependencias externas rotas) */}
          <div
            style={{
              display: 'flex',
              flexDirection: isMobile ? 'column' : 'row',
              gap: '1.25rem',
              marginBottom: '1.75rem',
              backgroundColor: 'var(--blanco)',
              padding: '1.4rem',
              borderRadius: '12px',
              alignItems: 'center',
              textAlign: isMobile ? 'center' : 'left',
              border: '1px solid var(--borde-suave)',
            }}
          >
            <div
              style={{
                width: '82px',
                height: '82px',
                backgroundColor: 'var(--verde-bosque)',
                color: 'var(--beige-arena)',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                fontWeight: 700,
                fontSize: '0.85rem',
                letterSpacing: '0.06em',
              }}
            >
              <span>SINPE</span>
              <span style={{ fontSize: '0.7rem', opacity: 0.9 }}>MÓVIL CR</span>
            </div>
            <div style={{ flex: 1, width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: isMobile ? 'center' : 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.45rem',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: '1.15rem',
                    fontWeight: 'bold',
                    color: 'var(--verde-bosque)',
                  }}
                >
                  SINPE: 6208-6364
                </p>
                <button
                  type="button"
                  onClick={() => copyToClipboard('62086364')}
                  style={{
                    background: 'var(--crema-natural)',
                    border: '1px solid var(--borde-suave)',
                    borderRadius: '6px',
                    padding: '0.35rem 0.7rem',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    color: 'var(--verde-bosque)',
                    fontWeight: 600,
                  }}
                >
                  <Copy size={13} aria-hidden="true" />
                  <span>Copiar</span>
                </button>
              </div>
              <p style={{ margin: '0 0 0.35rem 0', fontSize: '0.92rem' }}>
                A nombre de: <strong>Flor Conejo Castro</strong>
              </p>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--texto-suave)' }}>
                Monto a pagar:{' '}
                <strong style={{ fontSize: '1.05rem', color: 'var(--cafe-madera)' }}>
                  {formatPrice(createdOrder.total)}
                </strong>
              </p>
            </div>
          </div>

          {/* Subir Comprobante */}
          <div style={{ marginBottom: '1.5rem' }}>
            {!receiptPreview ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                }}
                style={{
                  border: isDragging
                    ? '2px dashed var(--verde-bosque)'
                    : '2px dashed var(--borde-fuerte)',
                  backgroundColor: isDragging ? '#e8f0e5' : 'var(--blanco)',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '120px',
                }}
              >
                <Upload
                  size={26}
                  style={{ color: 'var(--verde-oliva)', marginBottom: '0.5rem' }}
                  aria-hidden="true"
                />
                <p
                  style={{
                    margin: 0,
                    fontWeight: 600,
                    color: 'var(--cafe-madera)',
                    fontSize: '1rem',
                  }}
                >
                  {isMobile ? 'Toca aquí para adjuntar comprobante' : 'Adjuntar comprobante SINPE'}
                </p>
                {!isMobile && (
                  <p
                    style={{
                      margin: '0.35rem 0 0 0',
                      fontSize: '0.82rem',
                      color: 'var(--texto-suave)',
                    }}
                  >
                    (O arrastra la imagen aquí)
                  </p>
                )}
              </div>
            ) : (
              <div
                style={{
                  position: 'relative',
                  border: '1px solid var(--borde-suave)',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  backgroundColor: 'var(--blanco)',
                }}
              >
                <img
                  src={receiptPreview}
                  alt="Vista previa de comprobante"
                  style={{ width: '100%', maxHeight: '220px', objectFit: 'contain' }}
                />
                <button
                  type="button"
                  aria-label="Quitar comprobante"
                  onClick={() => {
                    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
                    setReceipt(null);
                    setReceiptPreview(null);
                  }}
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    backgroundColor: 'rgba(255,255,255,0.94)',
                    border: '1px solid var(--borde-suave)',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    color: '#9e2a2b',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.16)',
                  }}
                >
                  ×
                </button>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              style={{ display: 'none' }}
            />
          </div>

          {receiptPreview && (
            <button
              type="button"
              disabled={uploadingReceipt}
              onClick={handleUploadReceipt}
              className="btn-primary"
              style={{
                width: '100%',
                padding: '1rem',
                fontSize: '1.05rem',
                marginBottom: '0.85rem',
              }}
            >
              {uploadingReceipt ? 'Subiendo comprobante...' : 'Subir Comprobante'}
            </button>
          )}

          <button
            type="button"
            onClick={handleWhatsApp}
            className="btn-primary"
            style={{
              width: '100%',
              padding: '1rem',
              fontSize: '1.05rem',
              backgroundColor: '#25D366',
              borderColor: '#25D366',
              marginBottom: '1rem',
            }}
          >
            <MessageCircle size={19} aria-hidden="true" />
            <span>Enviar comprobante por WhatsApp</span>
          </button>

          <Link
            to="/"
            style={{ color: 'var(--verde-bosque)', fontSize: '0.92rem', fontWeight: 600 }}
          >
            Volver al Inicio
          </Link>
        </div>
      )}
    </div>
  );
};

export default Checkout;
