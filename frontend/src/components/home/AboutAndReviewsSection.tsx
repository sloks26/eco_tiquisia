import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { OptimizedPicture } from '../common/OptimizedPicture';

const CountUp = ({
  end,
  duration = 900,
  suffix = '',
  decimals = 0,
}: {
  end: number;
  duration?: number;
  suffix?: string;
  decimals?: number;
}) => {
  const [count, setCount] = useState(end);
  const [prevEnd, setPrevEnd] = useState(end);
  const domRef = useRef<HTMLSpanElement>(null);
  const [hasAnimated, setHasAnimated] = useState(false);

  if (end !== prevEnd) {
    setPrevEnd(end);
    setCount(end);
  }

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasAnimated) {
            setHasAnimated(true);
            let startTimestamp: number | null = null;
            const startValue = end * 0.5;
            const step = (timestamp: number) => {
              if (!startTimestamp) startTimestamp = timestamp;
              const progress = Math.min((timestamp - startTimestamp) / duration, 1);
              const easeOutProgress = progress * (2 - progress);
              setCount(startValue + easeOutProgress * (end - startValue));
              if (progress < 1) {
                window.requestAnimationFrame(step);
              }
            };
            window.requestAnimationFrame(step);
          }
        });
      },
      { threshold: 0.1 }
    );
    if (domRef.current) observer.observe(domRef.current);
    return () => observer.disconnect();
  }, [end, duration, hasAnimated]);

  return (
    <span ref={domRef}>
      {count.toFixed(decimals)}
      {suffix}
    </span>
  );
};

const FAQS = [
  {
    q: '¿Realizan envíos a todo Costa Rica?',
    a: 'Sí, enviamos a todo el país mediante Correos de Costa Rica o encomienda según la zona y el volumen del pedido.',
  },
  {
    q: '¿Hacen grabado láser personalizado o pedidos al por mayor?',
    a: 'Sí. Personalizamos cajas de té, estuches de vino, bandejas y exhibidores con logotipos, iniciales o frases, y ofrecemos precio especial por mayor a partir de 6 unidades.',
  },
  {
    q: '¿Cuáles son los métodos de pago aceptados?',
    a: 'Aceptamos pagos por SINPE Móvil y transferencia bancaria. Al finalizar tu pedido en el carrito, recibirás los datos para adjuntar tu comprobante fácilmente.',
  },
  {
    q: '¿Cómo cuidar las piezas de madera natural?',
    a: 'Límpialas con un paño seco o ligeramente húmedo, evita la exposición directa prolongada al sol o humedad excesiva y aplica cera o aceite mineral cada 6 meses.',
  },
];

interface AboutAndReviewsSectionProps {
  config: any;
  reviews: any[];
}

export const AboutAndReviewsSection: React.FC<AboutAndReviewsSectionProps> = ({
  config,
  reviews,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    nombreCliente: '',
    ciudad: '',
    calificacion: 5,
    comentario: '',
  });
  const reviewDialogRef = useRef<HTMLDialogElement>(null);
  const reviewPressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = reviewDialogRef.current;
    if (!dialog) return;
    if (showReviewModal && !dialog.open) {
      dialog.showModal();
    } else if (!showReviewModal && dialog.open) {
      dialog.close();
    }
  }, [showReviewModal]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewForm),
      });
      if (!res.ok) throw new Error('Error enviando reseña');
      setShowReviewModal(false);
      setReviewForm({ nombreCliente: '', ciudad: '', calificacion: 5, comentario: '' });
      window.dispatchEvent(
        new CustomEvent('showToast', {
          detail: '¡Gracias por tu reseña! Está en revisión para ser publicada.',
        })
      );
    } catch {
      alert('No se pudo enviar la reseña. Por favor intenta de nuevo.');
    }
  };

  return (
    <>
      <section
        id="nosotros"
        style={{
          backgroundColor: 'var(--crema-natural)',
          paddingBlock: 'clamp(3.25rem, 6vw, 5rem)',
          borderBottom: '1px solid var(--borde-suave)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
            gap: 'clamp(2rem, 4vw, 4.5rem)',
            alignItems: 'center',
          }}
        >
          <div>
            <span className="atelier-eyebrow">Nuestro Taller</span>
            <h2
              style={{ fontSize: 'clamp(1.85rem, 1.3rem + 1.5vw, 2.55rem)', marginBottom: '1rem' }}
            >
              {config.textos?.nosotrosTitulo || 'Artesanía y Sostenibilidad'}
            </h2>
            <p
              style={{
                fontSize: '1.04rem',
                lineHeight: 1.75,
                color: 'var(--texto-suave)',
                marginBottom: '2rem',
                maxWidth: '54ch',
              }}
            >
              {config.textos?.nosotrosTexto ||
                'En Eco Tiquicia creamos piezas funcionales, duraderas y elegantes en madera seleccionada. Cada caja, huacal y mueble refleja dedicación artesanal costarricense.'}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '1.25rem',
                paddingTop: '1.5rem',
                borderTop: '1px solid var(--borde-suave)',
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: '2rem',
                    color: 'var(--cafe-madera)',
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  <CountUp end={5} suffix="+" />
                </div>
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--verde-oliva)',
                    fontWeight: 600,
                    marginTop: '0.35rem',
                  }}
                >
                  Años creando en madera
                </p>
              </div>
              <div>
                <div
                  style={{
                    fontSize: '2rem',
                    color: 'var(--cafe-madera)',
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  <CountUp end={1000} suffix="+" />
                </div>
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--verde-oliva)',
                    fontWeight: 600,
                    marginTop: '0.35rem',
                  }}
                >
                  Clientes satisfechos
                </p>
              </div>
              <div>
                <div
                  style={{
                    fontSize: '2rem',
                    color: 'var(--cafe-madera)',
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  <CountUp end={4.9} decimals={1} suffix=" ★" />
                </div>
                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--verde-oliva)',
                    fontWeight: 600,
                    marginTop: '0.35rem',
                  }}
                >
                  Valoración promedio
                </p>
              </div>
            </div>
          </div>

          <div>
            <OptimizedPicture
              src={config.nosotros_file || '/uploads/nosotros.png'}
              alt="Acabado artesanal en madera en el taller Eco Tiquicia"
              loading="lazy"
              pictureStyle={{ height: 'auto' }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/uploads/nosotros.png';
              }}
              imgStyle={{
                width: '100%',
                aspectRatio: '4 / 3',
                objectFit: 'cover',
                borderRadius: '8px',
                border: '1px solid var(--borde-suave)',
                boxShadow: 'var(--sombra-card-hover)',
              }}
            />
          </div>
        </div>
      </section>

      <section className="container" style={{ paddingBlock: 'clamp(3rem, 5vw, 4.5rem)' }}>
        {reviews.length > 0 ? (
          <div style={{ marginBottom: '4rem' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
                marginBottom: '2rem',
              }}
            >
              <div>
                <span className="atelier-eyebrow">Testimonios</span>
                <h2 style={{ fontSize: 'clamp(1.65rem, 1.2rem + 1.2vw, 2.25rem)', margin: 0 }}>
                  Lo que dicen nuestros clientes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowReviewModal(true)}
                className="btn-secondary"
              >
                Dejar una reseña
              </button>
            </div>

            <div className="grid grid-cols-3" style={{ gap: '1.5rem' }}>
              {reviews.slice(0, 6).map((r, i) => (
                <div key={i} className="review-card card-3d-light">
                  <div
                    style={{
                      color: 'var(--dorado-laton)',
                      fontSize: '1.1rem',
                      letterSpacing: '2px',
                    }}
                    aria-label={`${r.calificacion} de 5 estrellas`}
                  >
                    {'★'.repeat(r.calificacion)}
                    {'☆'.repeat(5 - r.calificacion)}
                  </div>
                  <p style={{ fontStyle: 'italic', color: 'var(--texto-suave)', flex: 1 }}>
                    "{r.comentario}"
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--verde-bosque)',
                        color: 'var(--blanco)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                      }}
                    >
                      {r.nombreCliente.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.95rem' }}>{r.nombreCliente}</h4>
                      <span style={{ fontSize: '0.8rem', color: 'var(--verde-oliva)' }}>
                        {r.ciudad}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: 'var(--blanco)',
              border: '1px solid var(--borde-suave)',
              borderRadius: '6px',
              padding: '1.75rem 2rem',
              marginBottom: '3.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <div>
              <h3 style={{ margin: 0, fontSize: '1.35rem' }}>¿Ya compraste con nosotros?</h3>
              <p
                style={{ margin: '0.25rem 0 0', color: 'var(--texto-suave)', fontSize: '0.95rem' }}
              >
                Comparte tu experiencia y ayuda a más clientes en Costa Rica.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowReviewModal(true)}
              className="btn-secondary"
            >
              Escribir una reseña
            </button>
          </div>
        )}

        <div style={{ maxWidth: '820px', marginInline: 'auto' }}>
          <div className="text-center" style={{ marginBottom: '2rem' }}>
            <span className="atelier-eyebrow">Información útil</span>
            <h2 style={{ fontSize: 'clamp(1.65rem, 1.2rem + 1.2vw, 2.25rem)', margin: 0 }}>
              Preguntas Frecuentes
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {FAQS.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={faq.q}
                  style={{
                    backgroundColor: 'var(--blanco)',
                    borderRadius: '6px',
                    border: '1px solid var(--borde-suave)',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    style={{
                      width: '100%',
                      padding: '1.25rem 1.5rem',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: 'var(--verde-bosque)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '1rem',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      style={{
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0)',
                        transition: 'transform 0.25s ease',
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {isOpen && (
                    <div
                      style={{
                        padding: '0 1.5rem 1.25rem',
                        color: 'var(--texto-suave)',
                        lineHeight: 1.65,
                      }}
                    >
                      <p style={{ margin: 0 }}>{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <dialog
        ref={reviewDialogRef}
        className="app-dialog"
        aria-labelledby="review-dialog-title"
        style={{ maxWidth: '520px' }}
        onCancel={(e) => {
          e.preventDefault();
          setShowReviewModal(false);
        }}
        onPointerDown={(e) => {
          const rect = reviewDialogRef.current?.getBoundingClientRect();
          if (!rect) return;
          reviewPressedOutsideRef.current =
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom;
        }}
        onPointerUp={(e) => {
          const rect = reviewDialogRef.current?.getBoundingClientRect();
          if (
            rect &&
            reviewPressedOutsideRef.current &&
            (e.clientX < rect.left ||
              e.clientX > rect.right ||
              e.clientY < rect.top ||
              e.clientY > rect.bottom)
          ) {
            setShowReviewModal(false);
          }
          reviewPressedOutsideRef.current = false;
        }}
      >
        <div style={{ padding: '2rem', position: 'relative' }}>
          <button
            type="button"
            onClick={() => setShowReviewModal(false)}
            aria-label="Cerrar formulario de reseña"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              width: '40px',
              height: '40px',
              borderRadius: '999px',
              border: '1px solid var(--borde-suave)',
              background: 'var(--crema-clara)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={18} />
          </button>
          <h2 id="review-dialog-title" style={{ marginBottom: '1.25rem' }}>
            Dejar una reseña
          </h2>
          <form
            onSubmit={handleReviewSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div>
              <label
                htmlFor="rev-name"
                style={{
                  display: 'block',
                  marginBottom: '0.35rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                Tu Nombre
              </label>
              <input
                id="rev-name"
                autoFocus
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--borde-suave)',
                }}
                value={reviewForm.nombreCliente}
                onChange={(e) => setReviewForm({ ...reviewForm, nombreCliente: e.target.value })}
              />
            </div>
            <div>
              <label
                htmlFor="rev-city"
                style={{
                  display: 'block',
                  marginBottom: '0.35rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                Ciudad / Provincia
              </label>
              <input
                id="rev-city"
                required
                placeholder="Ej: San José"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--borde-suave)',
                }}
                value={reviewForm.ciudad}
                onChange={(e) => setReviewForm({ ...reviewForm, ciudad: e.target.value })}
              />
            </div>
            <div>
              <label
                htmlFor="rev-rating"
                style={{
                  display: 'block',
                  marginBottom: '0.35rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                Calificación
              </label>
              <select
                id="rev-rating"
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--borde-suave)',
                  background: 'var(--blanco)',
                }}
                value={reviewForm.calificacion}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, calificacion: Number(e.target.value) })
                }
              >
                <option value={5}>5 Estrellas (Excelente)</option>
                <option value={4}>4 Estrellas (Muy Bueno)</option>
                <option value={3}>3 Estrellas (Bueno)</option>
                <option value={2}>2 Estrellas (Regular)</option>
                <option value={1}>1 Estrella (Malo)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="rev-comment"
                style={{
                  display: 'block',
                  marginBottom: '0.35rem',
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                Tu Comentario
              </label>
              <textarea
                id="rev-comment"
                required
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: '4px',
                  border: '1px solid var(--borde-suave)',
                  minHeight: '96px',
                }}
                value={reviewForm.comentario}
                onChange={(e) => setReviewForm({ ...reviewForm, comentario: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                Enviar Reseña
              </button>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="btn-secondary"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </dialog>
    </>
  );
};

export default AboutAndReviewsSection;
