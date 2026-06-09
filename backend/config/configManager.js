const fs = require('fs');
const path = require('path');

const CONFIG_FILE = path.join(__dirname, '..', 'config.json');

const DEFAULT_CONFIG = {
  nombre_negocio: 'Don Cornejo Atelier',
  hero_file: null,
  passwords: { admin: 'admin123', alejandro: 'barber1', carlos: 'barber2' },
  barberos: [
    { id: 1, nombre: 'Alejandro', especialidad: 'Master Barber' },
    { id: 2, nombre: 'Carlos', especialidad: 'Especialista en Fades' },
    { id: 3, nombre: 'Miguel', especialidad: 'Asesoría de Imagen' }
  ],
  servicios: [
    { id: 1, nombre: 'Corte Clásico Premium', precio: '15000', duracion: '45 min' },
    { id: 2, nombre: 'Corte + Ritual de Barba', precio: '22000', duracion: '60 min' },
    { id: 3, nombre: 'Afeitado con Navaja', precio: '12000', duracion: '30 min' }
  ],
  citas: [],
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
