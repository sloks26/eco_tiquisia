import express from 'express';
import { SiteConfigModel, OrderModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { upload } from '../config/multerConfig';

const router = express.Router();

// GET público (para renderizar frontend)
router.get('/', async (req, res) => {
  try {
    const config = await SiteConfigModel.findOne({});
    // Fallback hero image if not set or config missing
    const fallbackHero = '/uploads/hero.png';
    if (!config) {
      return res.json({ hero_file: fallbackHero });
    }
    // IMPORTANTE: Recortar la respuesta (Práctica #17). NO enviar passwords ni datos sensibles.
    // Solo enviamos datos necesarios para el frontend público.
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
router.get('/metricas', authMiddleware, async (req, res) => {
  try {
    const ordenes = await OrderModel.find({});
    const today = new Date().toISOString().split('T')[0];

    let ingresosTotales = 0;
    let ordenesPendientes = 0;
    let ingresosHoy = 0;
    const ingresosPorDia: Record<string, number> = {};

    ordenes.forEach((o: any) => {
      const fecha = o.fecha ? new Date(o.fecha).toISOString().split('T')[0] : today;
      if (!ingresosPorDia[fecha]) ingresosPorDia[fecha] = 0;

      if (['Confirmado', 'Enviado', 'Completado'].includes(o.estado)) {
        ingresosTotales += o.total || 0;
        ingresosPorDia[fecha] += o.total || 0;
        if (fecha === today) ingresosHoy += o.total || 0;
      }
      if (o.estado === 'Pendiente de confirmación') {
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
router.post('/hero', authMiddleware, upload.single('hero'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió archivo' });
  try {
    const fileUrl = `/uploads/${req.file.filename}`;
    await SiteConfigModel.findOneAndUpdate({}, { hero_file: fileUrl }, { upsert: true });
    res.json({ success: true, fileUrl });
  } catch (_err) {
    res.status(500).json({ error: 'Error actualizando hero' });
  }
});

// PUT settings (Protegido)
router.put('/settings', authMiddleware, async (req, res) => {
  try {
    const updateData: any = {};
    if (req.body.nombre) updateData.nombre_negocio = req.body.nombre;
    if (req.body.horarios) updateData.horarios = req.body.horarios;
    if (req.body.textos) updateData.textos = req.body.textos;

    await SiteConfigModel.findOneAndUpdate({}, updateData, { upsert: true });
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error actualizando configuración' });
  }
});

export default router;
