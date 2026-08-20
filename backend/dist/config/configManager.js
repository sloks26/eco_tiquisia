"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveConfig = exports.readConfig = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const CONFIG_FILE = path_1.default.join(__dirname, '..', 'config.json');
const DEFAULT_CONFIG = {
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
            imagen: '/uploads/mesa.png'
        },
        {
            id: 'p2',
            nombre: 'Caja Organizadora',
            categoria: 'Cajas decorativas',
            precio: '15000',
            descripcion: 'Caja decorativa ideal para salas o habitaciones.',
            dimensiones: '30cm x 20cm x 15cm',
            tipoMadera: 'Pino',
            imagen: '/uploads/caja.png'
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
            oferta: true
        },
        {
            id: 'p4',
            nombre: 'Tabla de Picar Rústica',
            categoria: 'Cocina',
            precio: '12500',
            descripcion: 'Tabla de picar elaborada a mano, resistente y elegante.',
            dimensiones: '45cm x 30cm x 3cm',
            tipoMadera: 'Guanacaste',
            imagen: '/uploads/tabla.png'
        }
    ],
    textos: {
        heroTitulo: 'Diseños que conectan\nnaturaleza y calidad.',
        heroTexto: 'Productos artesanales costarricenses, elaborados con maderas seleccionadas de forma sostenible.',
        nosotrosTitulo: 'Artesanía y Sostenibilidad.',
        nosotrosTexto: 'En Eco Tiquisia, creemos en crear piezas que sean tanto funcionales como hermosas. Trabajamos de la mano con la naturaleza para llevar lo mejor de la madera a tu hogar.',
        contactoDireccion: 'San José, Costa Rica',
        contactoTelefono: '50688888888',
        contactoEmail: 'info@ecotiquisia.com',
        contactoHorario: 'Lun–Sáb: 8:00 AM – 6:00 PM'
    },
    horarios: { cerrarDomingos: true },
    ordenes: [],
    resenas: [],
    metricas: {}
};
const readConfig = () => {
    try {
        if (!fs_1.default.existsSync(CONFIG_FILE)) {
            fs_1.default.writeFileSync(CONFIG_FILE, JSON.stringify(DEFAULT_CONFIG, null, 2));
            return DEFAULT_CONFIG;
        }
        const data = JSON.parse(fs_1.default.readFileSync(CONFIG_FILE, 'utf8'));
        // Ensure all base structures exist
        if (!data.productos)
            data.productos = DEFAULT_CONFIG.productos;
        if (!data.ordenes)
            data.ordenes = [];
        return data;
    }
    catch {
        return DEFAULT_CONFIG;
    }
};
exports.readConfig = readConfig;
const saveConfig = (data) => {
    fs_1.default.writeFileSync(CONFIG_FILE, JSON.stringify(data, null, 2));
};
exports.saveConfig = saveConfig;
