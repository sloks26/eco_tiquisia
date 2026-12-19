import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ShoppingBag } from 'lucide-react';
import { Product, addProductToCart, formatPrice, getProductImages } from '../../utils';
import { OptimizedPicture } from '../common/OptimizedPicture';

export interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  priority?: boolean;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView, priority = false }) => {
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [hoveredOnce, setHoveredOnce] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);

  const images = getProductImages(product);
  const primaryImg = images[0] || '/uploads/caja.png';
  const secondaryImg = images.length > 1 ? images[1] : null;

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addProductToCart(product, 1);
    setAddedFeedback(true);
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setAddedFeedback(false), 1200);
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || !secondaryImg || hoveredOnce) return;
    if (window.matchMedia?.('(any-hover: hover) and (any-pointer: fine)').matches) {
      setHoveredOnce(true);
    }
  };

  const woodLabel = product.tipoMadera
    ? product.tipoMadera.charAt(0).toUpperCase() + product.tipoMadera.slice(1)
    : '';

  return (
    <article className="product-card card-3d-light" onPointerEnter={handlePointerEnter}>

      <div className="product-card-media">
        {product.oferta && (
          <div className="product-card-badges">
            <span className="badge-oferta">OFERTA</span>
          </div>
        )}

        <Link
          to={`/producto/${product.id}`}
          aria-label={`Ver detalles de ${product.nombre}`}
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          <OptimizedPicture
            src={primaryImg}
            alt={product.nombre}
            width={768}
            height={1024}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            className={`primary-img ${secondaryImg && hoveredOnce ? 'has-secondary' : ''}`}
          />
          {secondaryImg && hoveredOnce && (
            <OptimizedPicture
              src={secondaryImg}
              alt={`${product.nombre} — vista alternativa`}
              width={768}
              height={1024}
              className="secondary-img"
            />
          )}
        </Link>

        {onQuickView && (
          <div className="product-hover-bar">
            <button
              type="button"
              className="hover-bar-btn"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickView(product);
              }}
              aria-label={`Vista rápida de ${product.nombre}`}
            >
              <Eye size={14} aria-hidden="true" />
              <span>Vista rápida</span>
            </button>
            <button
              type="button"
              className="hover-bar-btn"
              onClick={handleQuickAdd}
              aria-label={`Añadir ${product.nombre} al carrito`}
            >
              <ShoppingBag size={14} aria-hidden="true" />
              <span>{addedFeedback ? '¡Listo!' : '+ Carrito'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="product-card-body">
        <div className="product-card-meta">{product.categoria}</div>

        <Link to={`/producto/${product.id}`}>
          <h3 className="product-card-title">{product.nombre}</h3>
        </Link>

        {woodLabel && (
          <span className="product-card-wood">
            {woodLabel}
            {images.length > 1 ? ` · ${images.length} vistas` : ''}
          </span>
        )}

        <div className="product-card-footer">
          <div>
            <span className="product-price">{formatPrice(product.precio)}</span>
            {product.precioPorMayor && (
              <span className="product-wholesale-hint">
                Mayor: {formatPrice(product.precioPorMayor)}
              </span>
            )}
          </div>

          <div className="product-card-actions">
            {onQuickView && (
              <button
                type="button"
                className="btn-quickview-mobile"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onQuickView(product);
                }}
                aria-label={`Vista rápida de ${product.nombre}`}
              >
                <Eye size={14} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className="btn-add-subtle"
              onClick={handleQuickAdd}
              aria-label={`Añadir ${product.nombre} al carrito`}
            >
              <ShoppingBag size={14} aria-hidden="true" />
              <span>{addedFeedback ? '¡Listo!' : 'Añadir'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
