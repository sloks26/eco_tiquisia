import React from 'react';
import { useObjectUrl } from '../../hooks/useObjectUrl';

interface ImageUploadFieldProps {
  title: string;
  alt: string;
  file: File | null;
  onChange: (file: File | null) => void;
  hint?: string;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  title,
  alt,
  file,
  onChange,
  hint,
}) => {
  const previewUrl = useObjectUrl(file);

  return (
    <div style={{ marginBottom: '2rem' }}>
      <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--verde-bosque)' }}>
        {title}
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
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={alt}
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
          onChange={(e) => onChange(e.target.files?.[0] || null)}
          style={{ width: '100%', maxWidth: '100%', fontSize: '0.85rem' }}
        />
      </div>
      {hint && (
        <p style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)', marginTop: '0.5rem' }}>
          {hint}
        </p>
      )}
    </div>
  );
};
