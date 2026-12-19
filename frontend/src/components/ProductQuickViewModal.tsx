import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ShoppingBag, MessageCircle, ArrowRight, Minus, Plus } from 'lucide-react';
import { Product, addProductToCart, formatPrice, getProductImages, getWhatsAppUrl } from '../utils';
import { OptimizedPicture } from './common/OptimizedPicture';

interface ProductQuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

const ProductQuickViewModal: React.FC<ProductQuickViewModalProps> = ({ product, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [trackedProductId, setTrackedProductId] = useState<string | null>(product?.id ?? null);
  const [activeImage, setActiveImage] = useState<string>(() =>
    product ? getProductImages(product)[0] || '' : ''
  );
  const [cantidad, setCantidad] = useState(1);
  const pressedOutsideRef = useRef(false);

  const currentProductId = product?.id ?? null;
  if (currentProductId !== trackedProductId) {
    setTrackedProductId(currentProductId);
    setActiveImage(product ? getProductImages(product)[0] || '' : '');
    setCantidad(1);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (product) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [product]);

  const handleClose = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    onClose();
  };

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  if (!product) {
    return <dialog ref={dialogRef} className="app-dialog" aria-hidden="true" />;
  }

  const images = getProductImages(product);
  const isWholesale = Boolean(product.precioPorMayor && cantidad >= 6);
  const unitPrice = isWholesale && product.precioPorMayor ? product.precioPorMayor : product.precio;

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="quickview-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutside(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutside(e)) {
          handleClose();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
          maxHeight: '90dvh',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            backgroundColor: 'var(--estudio-fondo)',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem',
          }}
        >
          <div
            style={{
              aspectRatio: '3 / 4',
              borderRadius: '6px',
              overflow: 'hidden',
              backgroundColor: 'var(--blanco)',
            }}
          >
            {activeImage && (
              <OptimizedPicture
                src={activeImage}
                alt={product.nombre}
                loading="eager"
                imgStyle={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            )}
          </div>
          {images.length > 1 && (
            <div
              style={{
                display: 'flex',
                gap: '0.5rem',
                overflowX: 'auto',
                padding: '0.2rem 0.15rem 0.35rem',
              }}
            >
              {images.map((img, idx) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  aria-label={`Ver foto ${idx + 1} de ${product.nombre}`}
                  style={{
                    width: '62px',
                    height: '78px',
                    padding: 0,
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border:
                      activeImage === img
                        ? '2.5px solid var(--verde-bosque)'
                        : '2px solid transparent',
                    cursor: 'pointer',
                    flexShrink: 0,
                    background: 'var(--blanco)',
                  }}
                >
                  <OptimizedPicture
                    src={img}
                    alt=""
                    loading="eager"
                    imgStyle={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            padding: 'clamp(1.25rem, 3vw, 2rem)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            position: 'relative',
          }}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar vista rápida"
            autoFocus
            style={{
              position: 'absolute',
              insetBlockStart: '1rem',
              insetInlineEnd: '1rem',
              width: '40px',
              height: '40px',
              borderRadius: '999px',
              border: '1px solid var(--borde-suave)',
              backgroundColor: 'var(--crema-clara)',
              color: 'var(--verde-bosque)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>

          <div style={{ paddingInlineEnd: '2.5rem' }}>
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--verde-oliva)',
              }}
            >
              {product.categoria}
            </span>
            <h2
              id="quickview-title"
              style={{ fontSize: '1.65rem', marginTop: '0.35rem', color: 'var(--verde-bosque)' }}
            >
              {product.nombre}
            </h2>
          </div>

          <div
            style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap' }}
          >
            <span style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--cafe-madera)' }}>
              {formatPrice(unitPrice)}
            </span>
            {product.precioPorMayor && (
              <span
                style={{
                  fontSize: '0.82rem',
                  backgroundColor: '#e6f4ea',
                  color: 'var(--verde-bosque)',
                  padding: '0.25rem 0.65rem',
                  borderRadius: '999px',
                  fontWeight: 600,
                }}
              >
                {isWholesale
                  ? '¡Precio por mayor aplicado!'
                  : `6+ uds: ${formatPrice(product.precioPorMayor)} c/u`}
              </span>
            )}
          </div>

          <p style={{ color: '#424840', lineHeight: 1.65, fontSize: '0.96rem' }}>
            {product.descripcion}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            {product.tipoMadera && (
              <span
                style={{
                  backgroundColor: 'var(--crema-natural)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  color: 'var(--cafe-madera)',
                }}
              >
                <strong>Madera:</strong> {product.tipoMadera}
              </span>
            )}
            {product.dimensiones && (
              <span
                style={{
                  backgroundColor: 'var(--crema-natural)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  color: 'var(--verde-bosque)',
                }}
              >
                <strong>Medidas:</strong> {product.dimensiones}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--verde-bosque)' }}>
              Cantidad:
            </span>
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
                aria-label="Reducir cantidad"
                onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                style={{
                  width: '40px',
                  height: '40px',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--verde-bosque)',
                }}
              >
                <Minus size={15} />
              </button>
              <span style={{ minWidth: '32px', textAlign: 'center', fontWeight: 700 }}>
                {cantidad}
              </span>
              <button
                type="button"
                aria-label="Aumentar cantidad"
                onClick={() => setCantidad((c) => c + 1)}
                style={{
                  width: '40px',
                  height: '40px',
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--verde-bosque)',
                }}
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
              marginTop: 'auto',
              paddingTop: '0.5rem',
            }}
          >
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                addProductToCart(product, cantidad);
                handleClose();
              }}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              <span>Añadir al Carrito · {formatPrice(parseFloat(unitPrice) * cantidad)}</span>
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              <a
                href={getWhatsAppUrl(
                  `Hola Eco Tiquisia, me interesa el producto: ${product.nombre}. ¿Me brindan información o cotización?`
                )}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
                style={{ fontSize: '0.86rem', padding: '0.65rem 1rem' }}
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <Link
                to={`/producto/${product.id}`}
                onClick={handleClose}
                className="btn-secondary"
                style={{ fontSize: '0.86rem', padding: '0.65rem 1rem' }}
              >
                <span>Ficha completa</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default ProductQuickViewModal;
