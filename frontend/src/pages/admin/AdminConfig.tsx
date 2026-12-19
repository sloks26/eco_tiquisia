import React from 'react';

interface AdminConfigProps {
  heroImage: File | null;
  setHeroImage: (file: File | null) => void;
  aboutImage: File | null;
  setAboutImage: (file: File | null) => void;
  handleConfigSubmit: (e: React.FormEvent) => void;
  isMobile: boolean;
}

const AdminConfig: React.FC<AdminConfigProps> = ({
  heroImage,
  setHeroImage,
  aboutImage,
  setAboutImage,
  handleConfigSubmit,
  isMobile,
}) => {
  return (
    <>
      <h1 style={{ marginBottom: '2rem' }}>Configuración del Sitio</h1>
      <div
        style={{
          backgroundColor: 'var(--blanco)',
          borderRadius: '12px',
          padding: isMobile ? '1.25rem' : '2rem',
          boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
          maxWidth: '600px',
          overflow: 'hidden',
        }}
      >
        <form onSubmit={handleConfigSubmit}>
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--verde-bosque)' }}>
              Imagen Principal (Hero)
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div
                style={{
                  width: '100%',
                  height: '120px',
                  backgroundColor: 'var(--crema-natural)',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  border: '1px dashed var(--verde-salvia)',
                }}
              >
                {heroImage ? (
                  <img
                    src={URL.createObjectURL(heroImage)}
                    alt="Hero"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>
                    Previsualización
                  </span>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setHeroImage(e.target.files?.[0] || null)}
                style={{ width: '100%', maxWidth: '100%', fontSize: '0.85rem' }}
              />
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)', marginTop: '0.5rem' }}>
              Recomendado: Imagen horizontal de alta calidad.
            </p>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--verde-bosque)' }}>
              Imagen "Sobre Nosotros"
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div
                style={{
                  width: '100%',
                  height: '120px',
                  backgroundColor: 'var(--crema-natural)',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  border: '1px dashed var(--verde-salvia)',
                }}
              >
                {aboutImage ? (
                  <img
                    src={URL.createObjectURL(aboutImage)}
                    alt="About"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>
                    Previsualización
                  </span>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setAboutImage(e.target.files?.[0] || null)}
                style={{ width: '100%', maxWidth: '100%', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ padding: '1rem 2rem', width: '100%' }}
          >
            Guardar Configuración
          </button>
        </form>
      </div>
    </>
  );
};

export default AdminConfig;
