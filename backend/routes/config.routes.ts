import express from 'express';
import { SiteConfigModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { upload, uploadNosotros } from '../config/multerConfig';
import { uploadLimiter } from '../middlewares/rateLimiters';
import { validateBody } from '../middlewares/validate';
import { updateSettingsSchema } from '../validators/schemas';
import { validateUploadedImageFiles } from '../utils/fileValidation';
import { logAdminAction } from '../utils/auditLog';
import { getDashboardMetrics } from '../services/metrics.service';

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

// GET Métricas (Protegido - agregación en MongoDB)
router.get('/metricas', authMiddleware, async (_req, res) => {
  try {
    const metrics = await getDashboardMetrics();
    res.json(metrics);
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

// POST nosotros_file (Protegido)
router.post(
  '/nosotros',
  authMiddleware,
  uploadLimiter,
  uploadNosotros.single('nosotros'),
  async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
    if (!validateUploadedImageFiles([req.file])) {
      return res.status(400).json({ error: 'El archivo no es una imagen válida.' });
    }

    try {
      const fileUrl = `/uploads/${req.file.filename}`;
      await SiteConfigModel.findOneAndUpdate(
        {},
        { $set: { nosotros_file: fileUrl } },
        { upsert: true }
      );
      await logAdminAction(req, 'config_nosotros_update', 'site', { fileUrl });
      res.json({ success: true, fileUrl });
    } catch (_err) {
      res.status(500).json({ error: 'Error actualizando imagen Sobre Nosotros' });
    }
  }
);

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
