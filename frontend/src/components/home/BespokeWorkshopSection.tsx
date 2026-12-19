import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { getWhatsAppUrl } from '../../utils';
import { OptimizedPicture } from '../common/OptimizedPicture';

const BESPOKE_STYLES = [
  'Caja con tapa corrediza',
  'Cofre con broche metálico',
  'Caja de té / divisiones',
  'Estuche para vino',
  'Bandeja o huacal',
];

const BESPOKE_FINISHES = [
  'Madera natural sin teñir',
  'Tinte nogal cálido',
  'Madera veteada barnizada',
];

const BESPOKE_ENGRAVINGS = ['Sin grabado', 'Grabado láser con logotipo', 'Iniciales o dedicatoria'];

const BESPOKE_QUANTITIES = [
  '1 pieza (regalo especial)',
  '6 a 24 uds (por mayor)',
  '25+ uds (corporativo / evento)',
];

const BESPOKE_GALLERY = [
  { src: '/uploads/estuche_teca_broche_1.jpg', alt: 'Estuche personalizado J&M en madera veteada' },
  { src: '/uploads/caja_te_9_divisiones_cerrada.png', alt: 'Caja de té grabada para marca' },
  {
    src: '/uploads/caja_exhibidora_pino_grabada.png',
    alt: 'Caja exhibidora comercial grabada a láser',
  },
];

const CRAFT_STEPS = [
  { step: '01 · SELECCIÓN', desc: 'Maderas con veta limpia y proporciones exactas.' },
  { step: '02 · ENSAMBLE', desc: 'Tapas corredizas, pines ocultos y broches metálicos.' },
  { step: '03 · ACABADO', desc: 'Lijado fino, sellado natural y grabado láser preciso.' },
];

export const BespokeWorkshopSection: React.FC = () => {
  const [bespokeStyle, setBespokeStyle] = useState(BESPOKE_STYLES[0]);
  const [bespokeFinish, setBespokeFinish] = useState(BESPOKE_FINISHES[0]);
  const [bespokeEngraving, setBespokeEngraving] = useState(BESPOKE_ENGRAVINGS[1]);
  const [bespokeQty, setBespokeQty] = useState(BESPOKE_QUANTITIES[1]);
  const [bespokeMeasure, setBespokeMeasure] = useState('');
  const laserVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = laserVideoRef.current;
    if (!video) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const bespokeWhatsAppUrl = useMemo(() => {
    const measuresNote = bespokeMeasure.trim()
      ? `\n- Medidas estimadas: ${bespokeMeasure.trim()}`
      : '';
    return getWhatsAppUrl(
      `Hola Eco Tiquisia, me gustaría cotizar una pieza a medida:\n` +
        `- Estilo: ${bespokeStyle}\n` +
        `- Acabado: ${bespokeFinish}\n` +
        `- Personalización: ${bespokeEngraving}\n` +
        `- Cantidad: ${bespokeQty}${measuresNote}`
    );
  }, [bespokeStyle, bespokeFinish, bespokeEngraving, bespokeQty, bespokeMeasure]);

  return (
    <>
      <section className="laser-feature-section" aria-labelledby="laser-showcase-title">
        <div className="container laser-feature-grid">
          <div>
            <span className="atelier-eyebrow">Taller de Grabado</span>
            <h2
              id="laser-showcase-title"
              style={{
                color: 'var(--crema-natural)',
                fontSize: 'clamp(1.85rem, 1.3rem + 1.5vw, 2.65rem)',
                marginBottom: '0.85rem',
              }}
            >
              Grabado Láser de Precisión
            </h2>
            <p
              style={{
                color: 'rgba(244, 241, 234, 0.84)',
                fontSize: '0.96rem',
                lineHeight: 1.65,
                maxWidth: '46ch',
              }}
            >
              Personalizamos cada pieza con tu logotipo, monograma de boda o dedicatoria
              directamente sobre madera seleccionada, con acabado limpio y duradero.
            </p>

            <div className="laser-steps-list">
              {CRAFT_STEPS.map((s) => (
                <div key={s.step} className="laser-step-row">
                  <span className="laser-step-label">{s.step}</span>
                  <p className="laser-step-desc">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <figure className="bespoke-video-figure">
            <div className="bespoke-video-frame">
              <video
                ref={laserVideoRef}
                className="bespoke-video-media"
                poster="/laser-poster.jpg"
                muted
                loop
                playsInline
                preload="metadata"
                width={1280}
                height={720}
                aria-label="Demostración de grabado láser de precisión sobre madera"
              >
                <source src="/laser-engraving.webm" type="video/webm" />
                <source src="/laser-engraving.mp4" type="video/mp4" />
              </video>
            </div>
            <figcaption className="bespoke-video-caption">
              Grabado láser sobre madera natural — Ideal para regalos ejecutivos, bodas y empaque de
              marca.
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="a-medida" className="bespoke-section">
        <div className="container bespoke-grid">
          <div>
            <span className="atelier-eyebrow">Pedidos a Medida · Detalle y Corporativos</span>
            <h2
              style={{
                color: 'var(--crema-natural)',
                fontSize: 'clamp(1.9rem, 1.3rem + 1.6vw, 2.7rem)',
                marginBottom: '0.85rem',
              }}
            >
              Diseña tu Caja Personalizada
            </h2>
            <p
              style={{
                color: 'rgba(244, 241, 234, 0.85)',
                marginBottom: '1.75rem',
                maxWidth: '52ch',
              }}
            >
              Configura el estilo, acabado y grabado láser para bodas, regalos ejecutivos o empaque
              de tu marca, y envíanos tu solicitud en un clic.
            </p>

            <div
              className="bespoke-builder-card card-3d-dark card-3d-no-lift"
              style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
            >
              {[
                {
                  label: '1. Estilo de caja',
                  aria: 'Estilo de caja',
                  options: BESPOKE_STYLES,
                  value: bespokeStyle,
                  setter: setBespokeStyle,
                },
                {
                  label: '2. Acabado en madera',
                  aria: 'Acabado en madera',
                  options: BESPOKE_FINISHES,
                  value: bespokeFinish,
                  setter: setBespokeFinish,
                },
                {
                  label: '3. Grabado láser',
                  aria: 'Personalización con grabado',
                  options: BESPOKE_ENGRAVINGS,
                  value: bespokeEngraving,
                  setter: setBespokeEngraving,
                },
              ].map((group) => (
                <div key={group.label}>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: 'var(--beige-arena)',
                      marginBottom: '0.55rem',
                    }}
                  >
                    {group.label}
                  </span>
                  <div className="bespoke-option-grid" role="group" aria-label={group.aria}>
                    {group.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className="bespoke-chip"
                        aria-pressed={group.value === opt}
                        onClick={() => group.setter(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '1rem',
                }}
              >
                <div>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: 'var(--beige-arena)',
                      marginBottom: '0.55rem',
                    }}
                  >
                    4. Cantidad
                  </span>
                  <div className="bespoke-option-grid" role="group" aria-label="Volumen del pedido">
                    {BESPOKE_QUANTITIES.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className="bespoke-chip"
                        aria-pressed={bespokeQty === opt}
                        onClick={() => setBespokeQty(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="bespoke-measures"
                    style={{
                      display: 'block',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: 'var(--beige-arena)',
                      marginBottom: '0.55rem',
                    }}
                  >
                    Medidas aproximadas (opcional)
                  </label>
                  <input
                    id="bespoke-measures"
                    type="text"
                    value={bespokeMeasure}
                    onChange={(e) => setBespokeMeasure(e.target.value)}
                    placeholder="Ej: 25 x 20 x 10 cm"
                    style={{
                      width: '100%',
                      padding: '0.68rem 0.9rem',
                      borderRadius: '4px',
                      border: '1px solid rgba(220, 201, 166, 0.3)',
                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                      color: 'var(--crema-natural)',
                    }}
                  />
                </div>
              </div>

              <div style={{ paddingTop: '0.5rem' }}>
                <a
                  href={bespokeWhatsAppUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-atelier-sand"
                >
                  <MessageCircle size={18} aria-hidden="true" />
                  <span>Enviar Especificación por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="bespoke-gallery-col">
            <div>
              <span className="atelier-eyebrow">Encargos Realizados</span>
              <h3
                style={{
                  color: 'var(--crema-natural)',
                  fontSize: '1.65rem',
                  marginBottom: '0.5rem',
                }}
              >
                Piezas Grabadas para Marcas y Eventos
              </h3>
              <p style={{ color: 'rgba(244, 241, 234, 0.8)', fontSize: '0.92rem' }}>
                Desde estuches con monogramas de boda hasta exhibidores comerciales y cajas de té
                personalizadas.
              </p>
            </div>

            <div className="bespoke-gallery-grid">
              {BESPOKE_GALLERY.map((item) => (
                <div key={item.src} className="bespoke-gallery-tile">
                  <OptimizedPicture
                    src={item.src}
                    alt={item.alt}
                    width={768}
                    height={1024}
                    loading="lazy"
                    imgStyle={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default BespokeWorkshopSection;
