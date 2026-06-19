const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, '..', 'config.json');

const DEFAULT_CONFIG = {
  nombre_negocio: 'Cozy Salon & Spa',
  hero_file: null,
  passwords: { admin: 'admin123', sofia: 'stylist1', valentina: 'stylist2' },
  barberos: [
    { id: 1, nombre: 'Sofía', especialidad: 'Estilista Senior', sede: 'Principal' },
    { id: 2, nombre: 'Valentina', especialidad: 'Especialista en Color', sede: 'Principal' },
    { id: 3, nombre: 'Camila', especialidad: 'Tratamientos Spa', sede: 'Principal' }
  ],
  servicios: [
    { id: 1, nombre: 'Corte & Estilo Premium', precio: '18000', duracion: '60 min', descripcion: 'Corte profesional\nLavado y secado\nEstilo personalizado' },
    { id: 2, nombre: 'Coloración Completa', precio: '45000', duracion: '120 min', descripcion: 'Diagnóstico de color\nAplicación premium\nMáscara de brillo\nSellado de cutícula' },
    { id: 3, nombre: 'Ritual de Spa Facial', precio: '25000', duracion: '60 min', descripcion: 'Limpieza profunda\nExfoliación\nMáscara hidratante\nMasaje facial' },
    { id: 4, nombre: 'Manicure & Pedicure Deluxe', precio: '22000', duracion: '90 min', descripcion: 'Tratamiento de manos y pies\nExfoliación\nHidratación\nEsmalte permanente' },
    { id: 5, nombre: 'Tratamiento Capilar', precio: '30000', duracion: '90 min', descripcion: 'Diagnóstico capilar\nAplicación de proteínas\nHidratación profunda\nBrillo de keratina' }
  ],
  textos: {
    heroTitulo: 'Tu belleza,\nnuestra pasión.',
    heroTexto: 'Descubrí una experiencia de bienestar diseñada para vos. Nuestro equipo de expertos te cuida con los mejores tratamientos de belleza y spa.',
    nosotrosTitulo: 'Más que un salón,\nun refugio de bienestar.',
    nosotrosTexto: 'En Cozy Salon & Spa, cada visita es un momento para reconectar con vos misma. Usamos productos premium y técnicas avanzadas para que salgas sintiéndote radiante.',
    contactoDireccion: 'San José, Costa Rica',
    contactoTelefono: '50688888888',
    contactoEmail: 'info@cozysalon.cr',
    contactoHorario: 'Lun–Sáb: 8:00 AM – 7:00 PM'
  },
  horarios: { cerrarDomingos: true },
  citas: [],
  resenas: [],
  boutique: [
    { id: 'b1', nombre: 'Sérum de Vitamina C', precio: '14500', descripcion: 'Ilumina y unifica el tono de la piel.\nFormula con 20% de vitamina C pura.', imagen: '' },
    { id: 'b2', nombre: 'Mascarilla Hidratante', precio: '9800', descripcion: 'Hidratación profunda de 24 horas.\nIdeal para pieles sensibles y deshidratadas.', imagen: '' },
    { id: 'b3', nombre: 'Aceite Capilar Repair', precio: '11200', descripcion: 'Restaura y nutre el cabello dañado.\nEnriquecido con aceite de argán y keratina.', imagen: '' }
  ],
  metricas: {}
};

const readConfig = () => {
  try {
    if (!fs.existsSync(CONFIG_FILE)) {
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2));
      return DEFAULT_CONFIG;
    }
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  } catch { return DEFAULT_CONFIG; }
};

const saveConfig = (data) => {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(data, null, 2));
};

module.exports = { readConfig, saveConfig };
