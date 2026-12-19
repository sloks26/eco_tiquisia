import React from 'react';

export const Wordmark: React.FC<{ inverted?: boolean }> = ({ inverted = false }) =>
  inverted ? (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        backgroundColor: 'var(--crema-clara)',
        padding: '0.6rem 1rem',
        borderRadius: '6px',
        border: '1px solid rgba(220, 201, 166, 0.35)',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
      }}
    >
      <img
        src="/logo-mark.png"
        alt="Eco Tiquicia — 100% Mano Femenina"
        width={152}
        height={70}
        style={{ height: '48px', width: 'auto', display: 'block', objectFit: 'contain' }}
      />
    </span>
  ) : (
    <img
      src="/logo-mark.png"
      alt="Eco Tiquicia — 100% Mano Femenina"
      width={152}
      height={70}
      style={{
        height: '42px',
        width: 'auto',
        display: 'block',
        objectFit: 'contain',
      }}
    />
  );
