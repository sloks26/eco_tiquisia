import mongoose from 'mongoose';
import { INITIAL_ORDER_STATUS, ORDER_STATUSES, REVIEW_STATUSES } from '../constants/orderStatus';

const ProductSchema = new mongoose.Schema({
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
  oferta: { type: Boolean, default: false },
});
ProductSchema.index({ categoria: 1 });

const OrderSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  fecha: { type: Date, default: Date.now },
  cliente: {
    nombre: String,
    telefono: String,
    email: String,
    direccion: String,
  },
  productos: [
    {
      id: String,
      nombre: String,
      cantidad: Number,
      precioUnitario: Number,
    },
  ],
  total: { type: Number, required: true },
  estado: {
    type: String,
    enum: ORDER_STATUSES,
    default: INITIAL_ORDER_STATUS,
  },
  comprobanteUrl: { type: String },
  comprobanteFilename: { type: String, select: false },
  receiptTokenHash: { type: String, select: false },
});
OrderSchema.index({ estado: 1, fecha: -1 });

const SiteConfigSchema = new mongoose.Schema({
  nombre_negocio: { type: String, default: 'Eco Tiquisia' },
  hero_file: { type: String, default: '/uploads/hero.png' },
  nosotros_file: { type: String, default: '/uploads/nosotros.png' },
  textos: { type: Object, default: {} },
  horarios: { type: Object, default: {} },
});

const AdminUserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
});

const ReviewSchema = new mongoose.Schema({
  nombreCliente: { type: String, required: true },
  ciudad: { type: String, default: 'Costa Rica' },
  calificacion: { type: Number, required: true, min: 1, max: 5 },
  comentario: { type: String, required: true },
  estado: { type: String, enum: REVIEW_STATUSES, default: 'Pendiente' },
  fecha: { type: Date, default: Date.now },
});
ReviewSchema.index({ estado: 1, fecha: -1 });

const CategorySchema = new mongoose.Schema({
  nombre: { type: String, required: true, unique: true },
  orden: { type: Number, default: 0 },
});

const RevokedTokenSchema = new mongoose.Schema({
  jti: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
});
RevokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const AdminAuditLogSchema = new mongoose.Schema({
  actorId: { type: String, required: true },
  actorEmail: { type: String, required: true },
  action: { type: String, required: true },
  targetId: { type: String },
  meta: { type: Object },
  createdAt: { type: Date, default: Date.now },
});

export const ProductModel = mongoose.model('Product', ProductSchema);
export const OrderModel = mongoose.model('Order', OrderSchema);
export const SiteConfigModel = mongoose.model('SiteConfig', SiteConfigSchema);
export const AdminUserModel = mongoose.model('AdminUser', AdminUserSchema);
export const ReviewModel = mongoose.model('Review', ReviewSchema);
export const CategoryModel = mongoose.model('Category', CategorySchema);
export const RevokedTokenModel = mongoose.model('RevokedToken', RevokedTokenSchema);
export const AdminAuditLogModel = mongoose.model('AdminAuditLog', AdminAuditLogSchema);
