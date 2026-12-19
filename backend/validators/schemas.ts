import { z } from 'zod';
import { ORDER_STATUSES, REVIEW_STATUSES } from '../constants/orderStatus';

const safeIdRegex = /^[a-zA-Z0-9_-]{1,64}$/;
const mongoObjectIdRegex = /^[a-fA-F0-9]{24}$/;
const isPositiveDecimal = (val: string): boolean => {
  const parts = val.split('.');
  if (parts.length > 2) return false;
  const [intPart, decPart] = parts;
  if (!intPart || !/^\d+$/.test(intPart)) return false;
  if (
    decPart !== undefined &&
    (decPart.length === 0 || decPart.length > 2 || !/^\d+$/.test(decPart))
  ) {
    return false;
  }
  return Number(val) > 0;
};

const positivePriceString = z
  .union([z.string(), z.number()])
  .transform((val) => String(val).trim())
  .refine(isPositiveDecimal, {
    message: 'El precio debe ser un número positivo válido.',
  });

const optionalPriceString = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((val) => (val === null || val === undefined ? '' : String(val).trim()))
  .refine((val) => val === '' || isPositiveDecimal(val), {
    message: 'El precio por mayor debe estar vacío o ser un número positivo válido.',
  });

const safeImageUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val === '') return true;
      if (val.includes('..')) return false;
      if (val.startsWith('/uploads/')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL de imagen no permitida.' }
  );

export const safeIdParamSchema = z.object({
  id: z.string().regex(safeIdRegex, 'Identificador inválido.'),
});

export const mongoIdParamSchema = z.object({
  id: z.string().regex(mongoObjectIdRegex, 'ID de recurso inválido.'),
});

export const loginSchema = z.object({
  usuario: z.string().trim().min(3, 'Usuario inválido.').max(160),
  password: z.string().min(1, 'Contraseña requerida.').max(200),
});

export const createProductSchema = z.object({
  nombre: z.string().trim().min(2, 'Nombre requerido.').max(140),
  categoria: z.string().trim().min(2, 'Categoría requerida.').max(80),
  precio: positivePriceString,
  precioPorMayor: optionalPriceString.optional(),
  descripcion: z.string().trim().min(2, 'Descripción requerida.').max(2000),
  dimensiones: z.string().trim().max(120).optional(),
  tipoMadera: z.string().trim().max(120).optional(),
  imagen: safeImageUrl.optional(),
  imagenes: z.array(safeImageUrl).max(4).optional(),
  oferta: z.boolean().optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const createCategorySchema = z.object({
  nombre: z.string().trim().min(2, 'Nombre demasiado corto.').max(60),
  orden: z.number().int().min(0).max(999).optional(),
});

export const createOrderSchema = z.object({
  cliente: z.object({
    nombre: z.string().trim().min(2, 'Nombre requerido.').max(120),
    telefono: z.string().trim().min(6, 'Teléfono requerido.').max(30),
    email: z.string().trim().email('Email inválido.').max(160).optional().or(z.literal('')),
    direccion: z.string().trim().min(4, 'Dirección requerida.').max(400),
  }),
  productos: z
    .array(
      z.object({
        id: z.string().regex(safeIdRegex, 'ID de producto inválido.'),
        cantidad: z.number().int().min(1).max(500),
      })
    )
    .min(1, 'El pedido debe contener al menos un producto.')
    .max(50),
});

export const updateOrderStatusSchema = z.object({
  estado: z.enum(ORDER_STATUSES),
});

export const createReviewSchema = z.object({
  nombreCliente: z.string().trim().min(2, 'Nombre requerido.').max(100),
  ciudad: z.string().trim().max(80).optional(),
  calificacion: z.coerce.number().int().min(1).max(5),
  comentario: z.string().trim().min(3, 'Comentario requerido.').max(1000),
});

export const updateReviewStatusSchema = z.object({
  estado: z.enum(REVIEW_STATUSES),
});

export const updateSettingsSchema = z.object({
  nombre: z.string().trim().min(2).max(100).optional(),
  horarios: z.record(z.string().max(60), z.union([z.string().max(120), z.boolean()])).optional(),
  textos: z.record(z.string().max(60), z.string().max(1500)).optional(),
});

export const isSafeUploadUrl = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.startsWith('/uploads/') &&
  !value.includes('..') &&
  !value.includes('\\') &&
  !/\/comprobante_/i.test(value);
