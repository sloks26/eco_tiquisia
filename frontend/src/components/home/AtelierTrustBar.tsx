import React from 'react';
import { Award, Layers, ShieldCheck, Truck } from 'lucide-react';

const TRUST_ITEMS = [
  { icon: Award, title: 'Madera Seleccionada', subtitle: 'Vetas naturales y acabado suave' },
  { icon: Layers, title: 'Grabado Láser', subtitle: 'Logos, iniciales y corporativos' },
  { icon: Truck, title: 'Envíos a Todo CR', subtitle: 'Correos de CR y encomiendas' },
  { icon: ShieldCheck, title: 'Detalle y Mayor', subtitle: 'Pago seguro SINPE Móvil' },
];

export const AtelierTrustBar: React.FC = () => (
  <div className="atelier-bar">
    <div className="container atelier-bar-grid">
      {TRUST_ITEMS.map(({ icon: Icon, title, subtitle }) => (
        <div key={title} className="atelier-bar-item card-3d-light">
          <div style={{ minWidth: 0 }}>
            <strong
              style={{
                display: 'block',
                fontSize: '0.94rem',
                color: 'var(--verde-bosque)',
                lineHeight: 1.25,
              }}
            >
              {title}
            </strong>
            <span
              style={{
                fontSize: '0.78rem',
                color: 'var(--texto-suave)',
                display: 'block',
                marginTop: '0.18rem',
              }}
            >
              {subtitle}
            </span>
          </div>
          <span className="atelier-icon-pill" aria-hidden="true">
            <Icon size={20} strokeWidth={1.85} />
          </span>
        </div>
      ))}
    </div>
  </div>
);
