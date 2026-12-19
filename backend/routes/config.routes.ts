import express from 'express';
import { SiteConfigModel, OrderModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { upload } from '../config/multerConfig';
import { uploadLimiter } from '../middlewares/rateLimiters';
import { validateBody } from '../middlewares/validate';
import { updateSettingsSchema } from '../validators/schemas';
import {
  INITIAL_ORDER_STATUS,
  OrderStatus,
  REVENUE_ORDER_STATUSES,
} from '../constants/orderStatus';
import { validateUploadedImageFiles } from '../utils/fileValidation';
import { logAdminAction } from '../utils/auditLog';

const router = express.Router();

// GET público (para renderizar frontend)
router.get('/', async (_req, res) => {
  try {
    const config = await SiteConfigModel.findOne({});
    const fallbackHero = '/uploads/hero.png';
    if (!config) {
      return res.json({ hero_file: fallbackHero });
    }
    res.json({
      nombre_negocio: config.nombre_negocio,
      hero_file: config.hero_file || fallbackHero,
      nosotros_file: config.nosotros_file,
      textos: config.textos,
      horarios: config.horarios,
    });
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo configuración' });
  }
});

// GET Métricas (Protegido - Solo admin)
router.get('/metricas', authMiddleware, async (_req, res) => {
  try {
    const ordenes = await OrderModel.find({}, { total: 1, estado: 1, fecha: 1 }).lean();
    const today = new Date().toISOString().split('T')[0];

    let ingresosTotales = 0;
    let ordenesPendientes = 0;
    let ingresosHoy = 0;
    const ingresosPorDia: Record<string, number> = {};

    ordenes.forEach((o) => {
      const fecha = o.fecha ? new Date(o.fecha).toISOString().split('T')[0] : today;
      if (!ingresosPorDia[fecha]) ingresosPorDia[fecha] = 0;

      if (REVENUE_ORDER_STATUSES.includes(o.estado as OrderStatus)) {
        ingresosTotales += o.total || 0;
        ingresosPorDia[fecha] += o.total || 0;
        if (fecha === today) ingresosHoy += o.total || 0;
      }
      if (o.estado === INITIAL_ORDER_STATUS) {
        ordenesPendientes++;
      }
    });

    const chartData = Object.keys(ingresosPorDia)
      .sort()
      .map((date) => ({
        fecha: date,
        ingresos: ingresosPorDia[date],
      }));

    res.json({
      ingresosTotales,
      ingresosHoy,
      ordenesTotales: ordenes.length,
      ordenesPendientes,
      chartData,
    });
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo métricas' });
  }
});

// POST hero_file (Protegido)
router.post('/hero', authMiddleware, uploadLimiter, upload.single('hero'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  if (!validateUploadedImageFiles([req.file])) {
    return res.status(400).json({ error: 'El archivo no es una imagen válida.' });
  }

  try {
    const fileUrl = `/uploads/${req.file.filename}`;
    await SiteConfigModel.findOneAndUpdate({}, { $set: { hero_file: fileUrl } }, { upsert: true });
    await logAdminAction(req, 'config_hero_update', 'site', { fileUrl });
    res.json({ success: true, fileUrl });
  } catch (_err) {
    res.status(500).json({ error: 'Error actualizando hero' });
  }
});

// PUT settings (Protegido)
router.put('/settings', authMiddleware, validateBody(updateSettingsSchema), async (req, res) => {
  try {
    const updateData: Record<string, unknown> = {};
    if (req.body.nombre !== undefined) updateData.nombre_negocio = req.body.nombre;
    if (req.body.horarios !== undefined) updateData.horarios = req.body.horarios;
    if (req.body.textos !== undefined) updateData.textos = req.body.textos;

    await SiteConfigModel.findOneAndUpdate({}, { $set: updateData }, { upsert: true });
    await logAdminAction(req, 'config_settings_update', 'site');
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error actualizando configuración' });
  }
});

export default router;
