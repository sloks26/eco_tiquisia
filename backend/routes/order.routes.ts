import crypto from 'crypto';
import path from 'path';
import express from 'express';
import mongoose from 'mongoose';
import { OrderModel, ProductModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { PRIVATE_COMPROBANTES, uploadComprobante } from '../config/multerConfig';
import { orderCreateLimiter, uploadLimiter } from '../middlewares/rateLimiters';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  createOrderSchema,
  safeIdParamSchema,
  updateOrderStatusSchema,
} from '../validators/schemas';
import {
  ALLOWED_ORDER_TRANSITIONS,
  INITIAL_ORDER_STATUS,
  OrderStatus,
} from '../constants/orderStatus';
import { safeUnlink, validateUploadedImageFiles } from '../utils/fileValidation';
import { logAdminAction } from '../utils/auditLog';
import { notifyAdminNewOrder } from '../bot/whatsappBot';

const router = express.Router();

const hashToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex');

const verifyTokenTimingSafe = (provided: string, expectedHash: string): boolean => {
  const providedBuf = Buffer.from(hashToken(provided), 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
};

// GET protegido (sólo admin ve órdenes)
router.get('/', authMiddleware, async (_req, res) => {
  try {
    const ordenes = await OrderModel.find({}).sort({ fecha: -1 });
    res.json(ordenes);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo órdenes' });
  }
});

// POST público: calcula precios y total exclusivamente en el servidor
router.post('/', orderCreateLimiter, validateBody(createOrderSchema), async (req, res) => {
  try {
    const { cliente, productos } = req.body as {
      cliente: { nombre: string; telefono: string; email?: string; direccion: string };
      productos: { id: string; cantidad: number }[];
    };

    const uniqueIds = Array.from(new Set(productos.map((p) => p.id)));
    const dbProducts = await ProductModel.find({
      id: mongoose.trusted({ $in: uniqueIds }),
    }).lean();
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let serverTotal = 0;
    const normalizedItems: {
      id: string;
      nombre: string;
      cantidad: number;
      precioUnitario: number;
    }[] = [];

    for (const item of productos) {
      const dbProd = productMap.get(item.id);
      if (!dbProd) {
        return res.status(400).json({
          success: false,
          error: `Producto no encontrado o no disponible: ${item.id}`,
        });
      }

      const regularPrice = parseFloat(String(dbProd.precio));
      const wholesalePrice = dbProd.precioPorMayor
        ? parseFloat(String(dbProd.precioPorMayor))
        : NaN;
      const unitPrice =
        item.cantidad >= 6 && Number.isFinite(wholesalePrice) && wholesalePrice > 0
          ? wholesalePrice
          : regularPrice;

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        return res.status(400).json({
          success: false,
          error: `Precio inválido para el producto: ${dbProd.nombre}`,
        });
      }

      serverTotal += unitPrice * item.cantidad;
      normalizedItems.push({
        id: dbProd.id,
        nombre: dbProd.nombre,
        cantidad: item.cantidad,
        precioUnitario: unitPrice,
      });
    }

    const receiptUploadToken = crypto.randomBytes(24).toString('hex');
    const orderId = `ord_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    const nuevaOrden = new OrderModel({
      id: orderId,
      cliente: {
        nombre: cliente.nombre,
        telefono: cliente.telefono,
        email: cliente.email || '',
        direccion: cliente.direccion,
      },
      productos: normalizedItems,
      total: Math.round(serverTotal * 100) / 100,
      estado: INITIAL_ORDER_STATUS,
      receiptTokenHash: hashToken(receiptUploadToken),
    });

    await nuevaOrden.save();

    return res.status(201).json({
      id: nuevaOrden.id,
      fecha: nuevaOrden.fecha,
      cliente: nuevaOrden.cliente,
      productos: nuevaOrden.productos,
      total: nuevaOrden.total,
      estado: nuevaOrden.estado,
      receiptUploadToken,
    });
  } catch (_err) {
    return res.status(500).json({ error: 'Error creando orden' });
  }
});

// POST Comprobante (protegido por token único de la orden recién creada)
router.post(
  '/:id/comprobante',
  uploadLimiter,
  validateParams(safeIdParamSchema),
  uploadComprobante.single('comprobante'),
  async (req, res) => {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No se recibió comprobante o tipo no permitido' });
    }

    if (!validateUploadedImageFiles([file])) {
      return res.status(400).json({
        success: false,
        error: 'El comprobante no es una imagen válida.',
      });
    }

    try {
      const id = String(req.params.id);
      const tokenHeader = req.headers['x-receipt-token'];
      if (typeof tokenHeader !== 'string' || tokenHeader.length < 16) {
        safeUnlink(file.path);
        return res.status(403).json({ error: 'Token de carga de comprobante inválido.' });
      }

      const order = await OrderModel.findOne({ id }).select(
        '+receiptTokenHash +comprobanteFilename'
      );
      if (!order || !order.receiptTokenHash) {
        safeUnlink(file.path);
        return res.status(404).json({ error: 'Orden no encontrada.' });
      }

      if (!verifyTokenTimingSafe(tokenHeader, order.receiptTokenHash)) {
        safeUnlink(file.path);
        return res.status(403).json({ error: 'No autorizado para adjuntar comprobante.' });
      }

      if (order.estado !== INITIAL_ORDER_STATUS || order.comprobanteFilename) {
        safeUnlink(file.path);
        return res.status(409).json({
          error: 'Esta orden ya tiene un comprobante registrado o no acepta cambios.',
        });
      }

      const privateUrl = `/api/ordenes/${order.id}/comprobante`;
      order.comprobanteUrl = privateUrl;
      order.comprobanteFilename = file.filename;
      await order.save();

      void notifyAdminNewOrder(order);
      return res.json({ success: true, url: privateUrl });
    } catch (_err) {
      safeUnlink(file.path);
      return res.status(500).json({ error: 'Error subiendo comprobante' });
    }
  }
);

// GET Comprobante (privado: solo administrador autenticado)
router.get(
  '/:id/comprobante',
  authMiddleware,
  validateParams(safeIdParamSchema),
  async (req, res) => {
    try {
      const id = String(req.params.id);
      const order = await OrderModel.findOne({ id }).select('+comprobanteFilename').lean();
      if (!order || !order.comprobanteFilename) {
        return res.status(404).json({ error: 'Comprobante no encontrado.' });
      }

      const baseDir = path.resolve(PRIVATE_COMPROBANTES);
      const targetPath = path.resolve(baseDir, path.basename(order.comprobanteFilename));
      if (!targetPath.startsWith(baseDir + path.sep)) {
        return res.status(403).json({ error: 'Acceso denegado.' });
      }

      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.sendFile(targetPath, (err) => {
        if (err && !res.headersSent) {
          res.status(404).json({ error: 'Archivo de comprobante no disponible.' });
        }
      });
    } catch (_err) {
      return res.status(500).json({ error: 'Error leyendo comprobante.' });
    }
  }
);

// PUT Estado (protegido + validación de transiciones)
router.put(
  '/:id/estado',
  authMiddleware,
  validateParams(safeIdParamSchema),
  validateBody(updateOrderStatusSchema),
  async (req, res) => {
    try {
      const id = String(req.params.id);
      const nextEstado = req.body.estado as OrderStatus;
      const order = await OrderModel.findOne({ id });
      if (!order) {
        return res.status(404).json({ error: 'Orden no encontrada.' });
      }

      const currentEstado = order.estado as OrderStatus;
      if (
        nextEstado !== currentEstado &&
        !ALLOWED_ORDER_TRANSITIONS[currentEstado]?.includes(nextEstado)
      ) {
        return res.status(409).json({
          error: `Transición no permitida: ${currentEstado} → ${nextEstado}`,
        });
      }

      order.estado = nextEstado;
      await order.save();
      await logAdminAction(req, 'order_status_update', id, {
        from: currentEstado,
        to: nextEstado,
      });
      res.json({ success: true, estado: order.estado });
    } catch (_err) {
      res.status(500).json({ error: 'Error actualizando estado de orden' });
    }
  }
);

// DELETE Orden (protegido + limpieza de comprobante privado)
router.delete('/:id', authMiddleware, validateParams(safeIdParamSchema), async (req, res) => {
  try {
    const id = String(req.params.id);
    const deleted = await OrderModel.findOneAndDelete({ id }).select('+comprobanteFilename');
    if (!deleted) return res.status(404).json({ error: 'Orden no encontrada.' });

    if (deleted.comprobanteFilename) {
      const baseDir = path.resolve(PRIVATE_COMPROBANTES);
      const targetPath = path.resolve(baseDir, path.basename(deleted.comprobanteFilename));
      if (targetPath.startsWith(baseDir + path.sep)) {
        safeUnlink(targetPath);
      }
    }

    await logAdminAction(req, 'order_delete', id);
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error eliminando orden' });
  }
});

export default router;
