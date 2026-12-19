"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CategoryModel = exports.ReviewModel = exports.AdminUserModel = exports.SiteConfigModel = exports.OrderModel = exports.ProductModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const ProductSchema = new mongoose_1.default.Schema({
    id: { type: String, required: true, unique: true },
    nombre: { type: String, required: true },
    categoria: { type: String, required: true },
    precio: { type: String, required: true },
    precioPorMayor: { type: String },
    descripcion: { type: String, required: true },
    dimensiones: { type: String },
    tipoMadera: { type: String },
    imagen: { type: String },
    imagenes: [{ type: String }],
    oferta: { type: Boolean, default: false }
});
const OrderSchema = new mongoose_1.default.Schema({
    id: { type: String, required: true, unique: true },
    fecha: { type: Date, default: Date.now },
    cliente: {
        nombre: String,
        telefono: String,
        email: String,
        direccion: String
    },
    productos: [{
            id: String,
            cantidad: Number,
            precioUnitario: Number
        }],
    total: { type: Number, required: true },
    estado: { type: String, default: 'Pendiente de confirmación' },
    comprobanteUrl: { type: String }
});
const SiteConfigSchema = new mongoose_1.default.Schema({
    nombre_negocio: { type: String, default: 'Eco Tiquisia' },
    hero_file: { type: String, default: '/uploads/hero.png' },
    nosotros_file: { type: String, default: '/uploads/nosotros.png' },
    textos: { type: Object, default: {} },
    horarios: { type: Object, default: {} },
});
const AdminUserSchema = new mongoose_1.default.Schema({
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
});
const ReviewSchema = new mongoose_1.default.Schema({
    nombreCliente: { type: String, required: true },
    ciudad: { type: String, default: 'Costa Rica' },
    calificacion: { type: Number, required: true, min: 1, max: 5 },
    comentario: { type: String, required: true },
    estado: { type: String, default: 'Pendiente' }, // Pendiente, Aprobada, Rechazada
    fecha: { type: Date, default: Date.now }
});
const CategorySchema = new mongoose_1.default.Schema({
    nombre: { type: String, required: true, unique: true },
    orden: { type: Number, default: 0 }
});
exports.ProductModel = mongoose_1.default.model('Product', ProductSchema);
exports.OrderModel = mongoose_1.default.model('Order', OrderSchema);
exports.SiteConfigModel = mongoose_1.default.model('SiteConfig', SiteConfigSchema);
exports.AdminUserModel = mongoose_1.default.model('AdminUser', AdminUserSchema);
exports.ReviewModel = mongoose_1.default.model('Review', ReviewSchema);
exports.CategoryModel = mongoose_1.default.model('Category', CategorySchema);
