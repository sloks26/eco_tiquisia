import React, { useState } from 'react';
import { API } from '../api';
import { Upload, CheckCircle } from 'lucide-react';

export default function ContenidoWeb({ showToast }) {
  const [heroFile, setHeroFile] = useState(null);
  const [adminBgFile, setAdminBgFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [uploadedBg, setUploadedBg] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setHeroFile(file);
      setUploaded(false);
    }
  };

  const subirHero = async () => {
    if (!heroFile) return showToast('Primero selecciona un archivo');
    setUploading(true);
    const form = new FormData();
    form.append('hero', heroFile);
    try {
      const r = await fetch(`${API}/api/hero`, { method: 'POST', body: form });
      const data = await r.json();
      if (data.success) {
        setUploaded(true);
        showToast('¡Portada actualizada con éxito! Recarga la página principal para verla.');
      } else {
        showToast('Error al subir el archivo');
      }
    } catch {
      showToast('Error de conexión con el servidor');
    }
    setUploading(false);
  };

  const subirAdminBg = async () => {
    if (!adminBgFile) return showToast('Primero selecciona un archivo de fondo');
    setUploadingBg(true);
    const form = new FormData();
    form.append('admin_bg', adminBgFile);
    try {
      const r = await fetch(`${API}/api/admin_bg`, { method: 'POST', body: form });
      const data = await r.json();
      if (data.success) {
        setUploadedBg(true);
        showToast('¡Fondo del Dashboard actualizado! Se aplicará automáticamente.');
      } else {
        showToast('Error al subir el fondo');
      }
    } catch {
      showToast('Error de conexión');
    }
    setUploadingBg(false);
  };

  const [textos, setTextos] = useState({
    heroTitulo: 'La excelencia no es un acto,\nes un hábito.',
    heroTexto: 'Eleva tu estilo con nuestros servicios profesionales. No es solo un corte, es una experiencia diseñada para resaltar tu mejor versión.',
    nosotrosTitulo: 'Más que una barbería, un club de caballeros.',
    nosotrosTexto: 'En Don Cornejo, cada detalle está pensado para ofrecerte la máxima calidad, desde el momento en que cruzas la puerta hasta que te miras al espejo con tu nuevo look.',
    contactoDireccion: '📍 San José, Costa Rica',
    contactoTelefono: '📞 +506 8888-8888',
    contactoEmail: '📧 hola@evolutionsalon.com',
    contactoHorario: '🕐 Lun–Sab: 9:00am – 7:00pm'
  });

  React.useEffect(() => {
    fetch(`${API}/api/config`).then(r => r.json()).then(d => {
      if (d.textos) setTextos(p => ({ ...p, ...d.textos }));
    });
  }, []);

  const guardarTextos = async () => {
    try {
      const r = await fetch(`${API}/api/config/textos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(textos)
      });
      if (r.ok) showToast('Textos guardados exitosamente');
    } catch {
      showToast('Error de conexión con el servidor');
    }
  };

  return (
    <div className="animate-fade-in">

      {/* Hero Upload */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '8px' }}>Portada Principal</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '0.9rem' }}>Sube un video o imagen desde tu celular o PC para el fondo de la página de inicio.</p>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', padding: '24px' }}>
          <label style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '40px', border: `2px dashed ${uploaded ? '#00e676' : heroFile ? 'var(--gold)' : 'var(--border)'}`,
            borderRadius: '4px', cursor: 'pointer', transition: 'all 0.3s', marginBottom: '16px',
            background: uploaded ? 'rgba(0,230,118,0.05)' : heroFile ? 'rgba(188,175,158,0.05)' : 'transparent'
          }}>
            <input type="file" accept="video/mp4,video/webm,image/jpeg,image/png,image/webp" onChange={handleFileChange} style={{ display: 'none' }} />
            {uploaded ? (
              <>
                <CheckCircle size={40} color="#00e676" />
                <span style={{ color: '#00e676', marginTop: '12px', fontSize: '1rem', fontWeight: 600 }}>¡Archivo subido exitosamente!</span>
              </>
            ) : heroFile ? (
              <>
                <Upload size={40} color="var(--gold)" />
                <span style={{ color: '#fff', marginTop: '12px', fontSize: '0.95rem' }}>{heroFile.name}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>{(heroFile.size / 1024 / 1024).toFixed(2)} MB — Listo para subir</span>
              </>
            ) : (
              <>
                <Upload size={40} color="var(--text-muted)" />
                <span style={{ color: '#fff', marginTop: '12px', fontSize: '0.95rem' }}>Toca aquí para seleccionar archivo</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>MP4, WEBM, JPG, PNG (Máx. 100MB)</span>
              </>
            )}
          </label>
          <button onClick={subirHero} disabled={uploading || !heroFile} className="btn btn-gold" style={{ width: '100%', padding: '14px', fontSize: '0.85rem', opacity: (!heroFile || uploading) ? 0.5 : 1 }}>
            {uploading ? 'Subiendo archivo...' : 'Subir y Aplicar a la Portada'}
          </button>
        </div>
      </div>

      {/* Admin Background Upload */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '8px' }}>Fondo del Dashboard</h3>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px', fontSize: '0.9rem' }}>Sube la imagen que quieres ver de fondo cuando inicies sesión en este panel. Se oscurecerá automáticamente para mantener la legibilidad.</p>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', padding: '24px' }}>
          <label style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            padding: '40px', border: `2px dashed ${uploadedBg ? '#00e676' : adminBgFile ? 'var(--gold)' : 'var(--border)'}`,
            borderRadius: '4px', cursor: 'pointer', transition: 'all 0.3s', marginBottom: '16px',
            background: uploadedBg ? 'rgba(0,230,118,0.05)' : adminBgFile ? 'rgba(188,175,158,0.05)' : 'transparent'
          }}>
            <input type="file" accept="image/*" onChange={(e) => { setAdminBgFile(e.target.files[0]); setUploadedBg(false); }} style={{ display: 'none' }} />
            {uploadedBg ? (
              <>
                <CheckCircle size={40} color="#00e676" />
                <span style={{ color: '#00e676', marginTop: '12px', fontSize: '1rem', fontWeight: 600 }}>¡Fondo subido exitosamente!</span>
              </>
            ) : adminBgFile ? (
              <>
                <Upload size={40} color="var(--gold)" />
                <span style={{ color: '#fff', marginTop: '12px', fontSize: '0.95rem' }}>{adminBgFile.name}</span>
              </>
            ) : (
              <>
                <Upload size={40} color="var(--text-muted)" />
                <span style={{ color: '#fff', marginTop: '12px', fontSize: '0.95rem' }}>Toca aquí para seleccionar imagen</span>
              </>
            )}
          </label>
          <button onClick={subirAdminBg} disabled={uploadingBg || !adminBgFile} className="btn btn-gold" style={{ width: '100%', padding: '14px', fontSize: '0.85rem', opacity: (!adminBgFile || uploadingBg) ? 0.5 : 1 }}>
            {uploadingBg ? 'Subiendo...' : 'Aplicar Fondo'}
          </button>
        </div>
      </div>

      {/* Textos del Hero */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '20px' }}>Textos de Portada Principal</h3>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', padding: '24px' }}>
          <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>TÍTULO (Puedes usar saltos de línea)</label>
          <textarea value={textos.heroTitulo} onChange={e => setTextos({...textos, heroTitulo: e.target.value})} rows={3} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px', marginBottom: '16px', resize: 'vertical' }} />
          <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>TEXTO DESCRIPTIVO</label>
          <textarea value={textos.heroTexto} onChange={e => setTextos({...textos, heroTexto: e.target.value})} rows={3} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px', marginBottom: '16px', resize: 'vertical' }} />
          <button onClick={guardarTextos} className="btn btn-gold" style={{ padding: '12px 32px' }}>Guardar Textos</button>
        </div>
      </div>

      {/* Sobre Nosotros */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '20px' }}>Sección: Sobre Nosotros</h3>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', padding: '24px' }}>
          <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>TÍTULO</label>
          <input value={textos.nosotrosTitulo} onChange={e => setTextos({...textos, nosotrosTitulo: e.target.value})} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px', marginBottom: '16px' }} />
          <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>DESCRIPCIÓN</label>
          <textarea value={textos.nosotrosTexto} onChange={e => setTextos({...textos, nosotrosTexto: e.target.value})} rows={4} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px', marginBottom: '16px', resize: 'vertical' }} />
          <button onClick={guardarTextos} className="btn btn-gold" style={{ padding: '12px 32px' }}>Guardar Textos</button>
        </div>
      </div>

      {/* Contacto y Pie de Página */}
      <div style={{ marginBottom: '40px' }}>
        <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', color: '#fff', marginBottom: '20px' }}>Datos de Contacto (Pie de Página)</h3>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '4px', padding: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>DIRECCIÓN</label>
              <input value={textos.contactoDireccion} onChange={e => setTextos({...textos, contactoDireccion: e.target.value})} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>TELÉFONO</label>
              <input value={textos.contactoTelefono} onChange={e => setTextos({...textos, contactoTelefono: e.target.value})} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px' }} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>EMAIL</label>
              <input value={textos.contactoEmail} onChange={e => setTextos({...textos, contactoEmail: e.target.value})} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--gold)', letterSpacing: '0.1em', marginBottom: '8px' }}>HORARIO</label>
              <input value={textos.contactoHorario} onChange={e => setTextos({...textos, contactoHorario: e.target.value})} style={{ width: '100%', background: 'transparent', border: '1px solid var(--border)', color: '#fff', padding: '12px', outline: 'none', borderRadius: '4px' }} />
            </div>
          </div>
          <button onClick={guardarTextos} className="btn btn-gold" style={{ padding: '12px 32px' }}>Guardar Contacto</button>
        </div>
      </div>

    </div>
  );
}
