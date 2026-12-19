import React from 'react';
import { ImageUploadField } from '../../components/admin/ImageUploadField';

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
          <ImageUploadField
            title="Imagen Principal (Hero)"
            alt="Hero"
            file={heroImage}
            onChange={setHeroImage}
            hint="Recomendado: Imagen horizontal de alta calidad."
          />

          <ImageUploadField
            title='Imagen "Sobre Nosotros"'
            alt="About"
            file={aboutImage}
            onChange={setAboutImage}
          />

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
