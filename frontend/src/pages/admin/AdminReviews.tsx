import React from 'react';

interface AdminReviewsProps {
  reviews: any[];
  updateReviewStatus: (id: string, estado: string) => void;
  deleteReview: (id: string) => void;
}

const AdminReviews: React.FC<AdminReviewsProps> = ({
  reviews,
  updateReviewStatus,
  deleteReview,
}) => {
  return (
    <>
      <h1 style={{ marginBottom: '2rem' }}>Aprobación de Reseñas</h1>
      <div
        style={{
          backgroundColor: 'var(--blanco)',
          borderRadius: '12px',
          padding: '2rem',
          boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
        }}
      >
        {reviews.length === 0 ? (
          <p style={{ color: 'var(--verde-salvia)' }}>No hay reseñas en el sistema.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--crema-natural)' }}>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Cliente / Ciudad</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Calificación</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Comentario</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Fecha</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Estado</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r._id} style={{ borderBottom: '1px solid var(--crema-natural)' }}>
                  <td style={{ padding: '1rem' }}>
                    <strong>{r.nombreCliente}</strong>
                    <br />
                    <small style={{ color: 'var(--verde-salvia)' }}>{r.ciudad}</small>
                  </td>
                  <td style={{ padding: '1rem', color: '#F59E0B' }}>
                    {'★'.repeat(r.calificacion)}
                    {'☆'.repeat(5 - r.calificacion)}
                  </td>
                  <td
                    style={{
                      padding: '1rem',
                      fontStyle: 'italic',
                      maxWidth: '300px',
                      wordWrap: 'break-word',
                    }}
                  >
                    "{r.comentario}"
                  </td>
                  <td style={{ padding: '1rem', fontSize: '0.85rem' }}>
                    {new Date(r.fecha).toLocaleDateString()}
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span
                      style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        backgroundColor:
                          r.estado === 'Aprobada'
                            ? '#e6f4ea'
                            : r.estado === 'Rechazada'
                              ? '#fce8e6'
                              : '#fef7e0',
                        color:
                          r.estado === 'Aprobada'
                            ? '#137333'
                            : r.estado === 'Rechazada'
                              ? '#c5221f'
                              : '#b06000',
                      }}
                    >
                      {r.estado}
                    </span>
                  </td>
                  <td
                    style={{
                      padding: '1rem',
                      display: 'flex',
                      gap: '0.5rem',
                      flexDirection: 'column',
                    }}
                  >
                    {r.estado !== 'Aprobada' && (
                      <button
                        onClick={() => updateReviewStatus(r._id, 'Aprobada')}
                        style={{
                          padding: '0.5rem',
                          backgroundColor: '#e6f4ea',
                          color: '#137333',
                          border: '1px solid #137333',
                          borderRadius: '4px',
                          cursor: 'pointer',
                        }}
                      >
                        Aprobar
                      </button>
                    )}
                    {r.estado !== 'Rechazada' && (
                      <button
                        onClick={() => updateReviewStatus(r._id, 'Rechazada')}
                        style={{
                          padding: '0.5rem',
                          backgroundColor: '#fce8e6',
                          color: '#c5221f',
                          border: '1px solid #c5221f',
                          borderRadius: '4px',
                          cursor: 'pointer',
                        }}
                      >
                        Rechazar
                      </button>
                    )}
                    <button
                      onClick={() => deleteReview(r._id)}
                      style={{
                        padding: '0.5rem',
                        backgroundColor: 'transparent',
                        color: 'red',
                        border: 'none',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                      }}
                    >
                      Borrar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};

export default AdminReviews;
