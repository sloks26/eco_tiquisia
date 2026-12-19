import React, { useEffect, useRef } from 'react';
import { ArrowRight, Ruler } from 'lucide-react';

interface HeroSectionProps {
  heroTitulo?: string;
  heroTexto?: string;
  productCount: number;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  heroTitulo,
  heroTexto,
  productCount,
}) => {
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = heroVideoRef.current;
    const section = heroSectionRef.current;
    if (!video || !section) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          video.pause();
        } else {
          video.play().catch(() => {});
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  const eyebrowLabel =
    productCount > 0
      ? `100% Mano Femenina · ${productCount} piezas hechas a mano`
      : '100% Mano Femenina · Taller artesanal en Costa Rica';

  return (
    <section ref={heroSectionRef} className="hero-photographic">
      <div className="hero-media-stage">
        <video
          ref={heroVideoRef}
          className="hero-bg-video"
          poster="/hero-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          width={1280}
          height={720}
          aria-hidden="true"
        >
          <source src="/hero-atelier.webm" type="video/webm" />
          <source src="/hero-atelier.mp4" type="video/mp4" />
        </video>
        <div className="hero-scrim" aria-hidden="true" />
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 2, width: '100%' }}>
        <div className="hero-content-wrap">
          <span className="hero-eyebrow">{eyebrowLabel}</span>

          <h1 className="hero-title" style={{ whiteSpace: 'pre-line' }}>
            {heroTitulo || 'Diseños que conectan\nnaturaleza y calidad.'}
          </h1>

          <p className="hero-subtitle">
            {heroTexto ||
              'Cajas, cofres, estuches y bandejas elaborados a mano en Costa Rica con maderas seleccionadas y opción de grabado láser de autor.'}
          </p>

          <div className="hero-ctas">
            <a href="#coleccion" className="btn-primary hero-cta-primary">
              <span>Ver Colección</span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
            <a href="#a-medida" className="btn-secondary hero-cta-secondary">
              <Ruler size={17} aria-hidden="true" />
              <span>A Medida</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
