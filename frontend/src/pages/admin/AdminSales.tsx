import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatPrice } from '../../utils';

const ReceiptPreview: React.FC<{ orderId: string; size: number; label?: string }> = ({
  orderId,
  size,
  label,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    const token = localStorage.getItem('adminToken');
    fetch(`/api/ordenes/${encodeURIComponent(orderId)}/comprobante`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: 'no-store',
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [orderId]);

  if (failed) {
    return <span style={{ color: 'var(--verde-salvia)', fontSize: '0.78rem' }}>No disponible</span>;
  }

  if (!blobUrl) {
    return <span style={{ color: 'var(--verde-salvia)', fontSize: '0.78rem' }}>Cargando…</span>;
  }

  return (
    <a
      href={blobUrl}
      target="_blank"
      rel="noreferrer"
      title="Ver Recibo Completo"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.3rem',
        color: 'var(--verde-bosque)',
        fontSize: '0.8rem',
        textDecoration: 'none',
      }}
    >
      <img
        src={blobUrl}
        alt="Recibo"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'cover',
          borderRadius: '4px',
          border: '1px solid var(--beige-arena)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      />
      {label && <span>{label}</span>}
    </a>
  );
};

interface AdminSalesProps {
  metricas: any;
  ordenes: any[];
  botStatus: { status: string; qr: string } | null;
  chartData: any[];
  updateOrderStatus: (id: string, estado: string) => void;
  deleteOrder: (id: string) => void;
  fetchData: () => void;
}

const getEstadoStyle = (estado: string) => {
  switch (estado) {
    case 'Confirmado':
      return { backgroundColor: '#e6f4ea', color: '#137333' };
    case 'Enviado':
      return { backgroundColor: '#e0f2fe', color: '#0369a1' };
    case 'Cancelado':
      return { backgroundColor: '#fce8e6', color: '#c5221f' };
    default:
      return { backgroundColor: '#fff3cd', color: '#856404' };
  }
};

const AdminSales: React.FC<AdminSalesProps> = ({
  metricas,
  ordenes,
  botStatus,
  chartData,
  updateOrderStatus,
  deleteOrder,
  fetchData,
}) => {
  const isMobile = window.innerWidth <= 768;

  return (
    <>
      <h1 style={{ marginBottom: '2rem' }}>Ventas & Pedidos</h1>
      <div className="grid grid-cols-4" style={{ marginBottom: '3rem' }}>
        <div
          style={{
            padding: '1.5rem',
            backgroundColor: 'var(--blanco)',
            borderRadius: '12px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
          }}
        >
          <h3
            style={{
              fontSize: '0.85rem',
              color: 'var(--verde-salvia)',
              textTransform: 'uppercase',
              marginBottom: '0.5rem',
            }}
          >
            Ingresos Totales
          </h3>
          <p
            style={{
              fontSize: '2rem',
              color: 'var(--verde-bosque)',
              fontWeight: 'bold',
              margin: 0,
            }}
          >
            {formatPrice(metricas.ingresosTotales)}
          </p>
        </div>
        <div
          style={{
            padding: '1.5rem',
            backgroundColor: 'var(--blanco)',
            borderRadius: '12px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
          }}
        >
          <h3
            style={{
              fontSize: '0.85rem',
              color: 'var(--verde-salvia)',
              textTransform: 'uppercase',
              marginBottom: '0.5rem',
            }}
          >
            Ingresos Hoy
          </h3>
          <p
            style={{ fontSize: '2rem', color: 'var(--cafe-madera)', fontWeight: 'bold', margin: 0 }}
          >
            {formatPrice(metricas.ingresosHoy)}
          </p>
        </div>
        <div
          style={{
            padding: '1.5rem',
            backgroundColor: 'var(--blanco)',
            borderRadius: '12px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
          }}
        >
          <h3
            style={{
              fontSize: '0.85rem',
              color: 'var(--verde-salvia)',
              textTransform: 'uppercase',
              marginBottom: '0.5rem',
            }}
          >
            Órdenes Totales
          </h3>
          <p
            style={{
              fontSize: '2rem',
              color: 'var(--verde-bosque)',
              fontWeight: 'bold',
              margin: 0,
            }}
          >
            {metricas.ordenesTotales}
          </p>
        </div>
        <div
          style={{
            padding: '1.5rem',
            backgroundColor: 'var(--blanco)',
            borderRadius: '12px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
          }}
        >
          <h3
            style={{
              fontSize: '0.85rem',
              color: 'var(--verde-salvia)',
              textTransform: 'uppercase',
              marginBottom: '0.5rem',
            }}
          >
            Órdenes Pendientes
          </h3>
          <p style={{ fontSize: '2rem', color: 'red', fontWeight: 'bold', margin: 0 }}>
            {metricas.ordenesPendientes}
          </p>
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'var(--blanco)',
          borderRadius: '12px',
          padding: isMobile ? '1rem' : '2rem',
          marginBottom: '3rem',
          boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
        }}
      >
        <h3 style={{ marginBottom: '1.5rem' }}>Flujo de Ingresos Diarios (₡)</h3>
        <div style={{ height: isMobile ? 220 : 350, width: '100%' }}>
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis
                dataKey="fecha"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--verde-oliva)', fontSize: 12 }}
                dy={10}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--verde-oliva)', fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(0,0,0,0.03)' }}
                contentStyle={{
                  borderRadius: '8px',
                  border: 'none',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                }}
              />
              <Bar
                dataKey="ingresos"
                fill="var(--cafe-madera)"
                radius={[4, 4, 0, 0]}
                maxBarSize={50}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'var(--blanco)',
          borderRadius: '12px',
          padding: isMobile ? '1rem' : '2rem',
          boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
        }}
      >
        <h3 style={{ marginBottom: '1.5rem' }}>Gestión de Pedidos</h3>
        {ordenes.length === 0 ? (
          <p style={{ color: 'var(--verde-salvia)' }}>No hay pedidos recientes.</p>
        ) : isMobile ? (
          /* ===== VISTA MÓVIL: Tarjetas ===== */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {ordenes
              .slice()
              .reverse()
              .map((o) => {
                const estadoStyle = getEstadoStyle(o.estado);
                return (
                  <div
                    key={o.id}
                    style={{
                      border: '1px solid var(--beige-arena)',
                      borderRadius: '10px',
                      padding: '1rem',
                      backgroundColor: 'var(--crema-natural)',
                    }}
                  >
                    {/* Cabecera: Estado + ID */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.75rem',
                      }}
                    >
                      <span
                        style={{
                          padding: '0.25rem 0.6rem',
                          borderRadius: '8px',
                          fontSize: '0.7rem',
                          fontWeight: 'bold',
                          textAlign: 'center',
                          lineHeight: '1.2',
                          minWidth: 'max-content',
                          ...estadoStyle,
                        }}
                      >
                        {o.estado}
                      </span>
                      <span
                        style={{
                          fontSize: '0.65rem',
                          color: 'var(--verde-salvia)',
                          fontFamily: 'monospace',
                          wordBreak: 'break-all',
                          textAlign: 'right',
                          maxWidth: '50%',
                        }}
                      >
                        {o.id}
                      </span>
                    </div>

                    {/* Info del cliente y fecha */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '0.5rem',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.95rem' }}>{o.cliente.nombre}</strong>
                        <br />
                        <small style={{ color: 'var(--verde-salvia)' }}>{o.cliente.telefono}</small>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--verde-oliva)' }}>
                          {new Date(o.fecha).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Total y comprobante */}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.75rem',
                        paddingTop: '0.5rem',
                        borderTop: '1px solid rgba(0,0,0,0.06)',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 'bold',
                          color: 'var(--cafe-madera)',
                          fontSize: '1.1rem',
                        }}
                      >
                        {formatPrice(o.total)}
                      </span>
                      {o.comprobanteUrl ? (
                        <ReceiptPreview orderId={o.id} size={35} label="Ver recibo" />
                      ) : (
                        <span style={{ color: 'var(--verde-salvia)', fontSize: '0.8rem' }}>
                          Sin comprobante
                        </span>
                      )}
                    </div>

                    {/* Acciones */}
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <select
                        value={o.estado}
                        onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                        style={{
                          flex: 1,
                          padding: '0.5rem',
                          borderRadius: '6px',
                          border: '1px solid var(--beige-arena)',
                          backgroundColor: 'var(--blanco)',
                          fontSize: '0.8rem',
                        }}
                      >
                        <option value="Pendiente de confirmación">Pendiente</option>
                        <option value="Confirmado">Confirmado (Pago OK)</option>
                        <option value="Enviado">Enviado</option>
                        <option value="Cancelado">Cancelado</option>
                      </select>
                      <button
                        onClick={() => deleteOrder(o.id)}
                        title="Eliminar pedido"
                        style={{
                          padding: '0.5rem 0.75rem',
                          border: '1px solid #e8c4c4',
                          borderRadius: '6px',
                          backgroundColor: '#fef2f2',
                          color: '#c5221f',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          fontWeight: 'bold',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        ) : (
          /* ===== VISTA DESKTOP: Tabla ===== */
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--crema-natural)' }}>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>ID</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Cliente</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Fecha</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Total</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Comprobante</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Estado</th>
                <th style={{ padding: '1rem', color: 'var(--verde-oliva)' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ordenes
                .slice()
                .reverse()
                .map((o) => {
                  const estadoStyle = getEstadoStyle(o.estado);
                  return (
                    <tr key={o.id} style={{ borderBottom: '1px solid var(--crema-natural)' }}>
                      <td style={{ padding: '1rem', fontSize: '0.8rem' }}>{o.id}</td>
                      <td style={{ padding: '1rem' }}>
                        <strong>{o.cliente.nombre}</strong>
                        <br />
                        <small style={{ color: 'var(--verde-salvia)' }}>{o.cliente.telefono}</small>
                      </td>
                      <td style={{ padding: '1rem' }}>{new Date(o.fecha).toLocaleDateString()}</td>
                      <td
                        style={{ padding: '1rem', fontWeight: 'bold', color: 'var(--cafe-madera)' }}
                      >
                        {formatPrice(o.total)}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        {o.comprobanteUrl ? (
                          <ReceiptPreview orderId={o.id} size={45} />
                        ) : (
                          <span style={{ color: 'var(--verde-salvia)' }}>Sin Comprobante</span>
                        )}
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <span
                          style={{
                            padding: '0.25rem 0.75rem',
                            borderRadius: '12px',
                            fontSize: '0.75rem',
                            fontWeight: 'bold',
                            textAlign: 'center',
                            lineHeight: '1.2',
                            minWidth: 'max-content',
                            display: 'inline-block',
                            ...estadoStyle,
                          }}
                        >
                          {o.estado}
                        </span>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <select
                            value={o.estado}
                            onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                            style={{
                              padding: '0.5rem',
                              borderRadius: '4px',
                              border: '1px solid var(--beige-arena)',
                              backgroundColor: 'var(--crema-natural)',
                            }}
                          >
                            <option value="Pendiente de confirmación">Pendiente</option>
                            <option value="Confirmado">Confirmado (Pago OK)</option>
                            <option value="Enviado">Enviado</option>
                            <option value="Cancelado">Cancelado</option>
                          </select>
                          <button
                            onClick={() => deleteOrder(o.id)}
                            title="Eliminar pedido"
                            style={{
                              padding: '0.4rem 0.6rem',
                              border: '1px solid #e8c4c4',
                              borderRadius: '4px',
                              backgroundColor: '#fef2f2',
                              color: '#c5221f',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              fontWeight: 'bold',
                            }}
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </div>

      <div
        style={{
          backgroundColor: 'var(--blanco)',
          borderRadius: '12px',
          padding: '2rem',
          boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
          marginTop: '3rem',
        }}
      >
        <h3 style={{ marginBottom: '1rem', fontSize: '1.2rem', color: 'var(--verde-bosque)' }}>
          Notificaciones de WhatsApp (Bot)
        </h3>
        <p style={{ marginBottom: '1.5rem', color: 'var(--verde-oliva)', fontSize: '0.9rem' }}>
          Vincula tu cuenta de WhatsApp escaneando el código QR para recibir notificaciones
          automáticas cuando un cliente realiza una compra.
        </p>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            backgroundColor: 'var(--crema-natural)',
            padding: '2rem',
            borderRadius: '8px',
          }}
        >
          <div style={{ marginBottom: '1rem', fontWeight: 'bold' }}>
            Estado Actual:{' '}
            <span style={{ color: botStatus?.status === 'CONNECTED' ? '#137333' : '#c5221f' }}>
              {botStatus?.status || 'Desconocido'}
            </span>
          </div>

          {botStatus?.status === 'QR' && botStatus.qr ? (
            <div style={{ textAlign: 'center' }}>
              <img
                src={botStatus.qr}
                alt="Escanea el código QR"
                style={{
                  width: '200px',
                  height: '200px',
                  borderRadius: '8px',
                  border: '2px solid var(--beige-arena)',
                  padding: '0.5rem',
                  backgroundColor: '#fff',
                }}
              />
              <p style={{ marginTop: '1rem', fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>
                Escanea este código con tu WhatsApp (Dispositivos vinculados) para activar las
                notificaciones.
              </p>
            </div>
          ) : botStatus?.status === 'CONNECTED' ? (
            <div style={{ textAlign: 'center', color: '#137333' }}>
              <span style={{ fontSize: '3rem' }}>✅</span>
              <p style={{ marginTop: '0.5rem', fontWeight: 'bold' }}>
                El bot está conectado correctamente.
              </p>
              <p style={{ fontSize: '0.8rem', color: 'var(--verde-salvia)' }}>
                Recibirás una notificación cuando entre un nuevo pedido.
              </p>
            </div>
          ) : (
            <div style={{ textAlign: 'center', color: 'var(--cafe-madera)' }}>
              <span style={{ fontSize: '2rem' }}>⏳</span>
              <p style={{ marginTop: '0.5rem' }}>Esperando código QR o conexión...</p>
              <button onClick={fetchData} className="btn-secondary" style={{ marginTop: '1rem' }}>
                Actualizar Estado
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default AdminSales;
