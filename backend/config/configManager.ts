import fs from 'fs';
import path from 'path';

const CONFIG_FILE = path.join(__dirname, '..', 'config.json');

export interface Product {
  id: string;
  nombre: string;
  categoria: string;
  precio: string;
  descripcion: string;
  dimensiones?: string;
  tipoMadera?: string;
  imagen: string;
  imagenes?: string[];
  oferta?: boolean;
}

export interface Order {
  id: string;
  fecha: string;
  cliente: {
    nombre: string;
    telefono: string;
    email: string;
    direccion: string;
  };
  productos: { id: string; cantidad: number; precioUnitario: number }[];
  total: number;
  estado: string;
  comprobanteUrl?: string;
}

export interface ConfigData {
  nombre_negocio: string;
  hero_file: string | null;
  nosotros_file?: string | null;
  passwords: Record<string, string>;
  productos: Product[];
  textos: Record<string, string>;
  horarios: Record<string, any>;
  ordenes: Order[];
  resenas: any[];
  metricas: any;
}

const DEFAULT_CONFIG: ConfigData = {
  nombre_negocio: 'Eco Tiquisia',
  hero_file: '/uploads/hero.png',
  nosotros_file: '/uploads/nosotros.png',
  passwords: { 'admin@ecotiquisia.com': '2026' },
  productos: [
    {
      id: 'p1',
      nombre: 'Mesa de Centro Rústica',
      categoria: 'Muebles',
      precio: '85000',
      descripcion: 'Mesa de centro elaborada con madera recuperada, acabado natural.',
      dimensiones: '100cm x 60cm x 45cm',
      tipoMadera: 'Guanacaste',
      imagen: '/uploads/mesa.png',
    },
    {
      id: 'p2',
      nombre: 'Caja Organizadora',
      categoria: 'Cajas decorativas',
      precio: '15000',
      descripcion: 'Caja decorativa ideal para salas o habitaciones.',
      dimensiones: '30cm x 20cm x 15cm',
      tipoMadera: 'Pino',
      imagen: '/uploads/caja.png',
    },
    {
      id: 'p3',
      nombre: 'Cajón para Verduras',
      categoria: 'Cajas para verduras',
      precio: '22000',
      descripcion: 'Cajón robusto para almacenar vegetales frescos, diseño apilable.',
      dimensiones: '40cm x 30cm x 25cm',
      tipoMadera: 'Teca',
      imagen: '/uploads/cajon.png',
      oferta: true,
    },
    {
      id: 'p4',
      nombre: 'Tabla de Picar Rústica',
      categoria: 'Cocina',
      precio: '12500',
      descripcion: 'Tabla de picar elaborada a mano, resistente y elegante.',
      dimensiones: '45cm x 30cm x 3cm',
      tipoMadera: 'Guanacaste',
      imagen: '/uploads/tabla.png',
    },
  ],
  textos: {
    heroTitulo: 'Diseños que conectan\nnaturaleza y calidad.',
    heroTexto:
      'Productos artesanales costarricenses, elaborados con maderas seleccionadas de forma sostenible.',
    nosotrosTitulo: 'Artesanía y Sostenibilidad.',
    nosotrosTexto:
      'En Eco Tiquisia, creemos en crear piezas que sean tanto funcionales como hermosas. Trabajamos de la mano con la naturaleza para llevar lo mejor de la madera a tu hogar.',
    contactoDireccion: 'San José, Costa Rica',
    contactoTelefono: '50688888888',
    contactoEmail: 'info@ecotiquisia.com',
    contactoHorario: 'Lun–Sáb: 8:00 AM – 6:00 PM',
  },
  horarios: { cerrarDomingos: true },
  ordenes: [],
  resenas: [],
  metricas: {},
};

export const readConfig = (): ConfigData => {
  try {
    if (!fs.existsSync(CONFIG_FILE)) {
      fs.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2));
      return DEFAULT_CONFIG;
    }
    const data = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    // Ensure all base structures exist
    if (!data.productos) data.productos = DEFAULT_CONFIG.productos;
    if (!data.ordenes) data.ordenes = [];
    return data;
  } catch {
    return DEFAULT_CONFIG;
  }
};

export const saveConfig = (data: ConfigData): void => {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(data, null, 2));
};
