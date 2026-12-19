import express from 'express';
import { ReviewModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { reviewCreateLimiter } from '../middlewares/rateLimiters';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  createReviewSchema,
  mongoIdParamSchema,
  updateReviewStatusSchema,
} from '../validators/schemas';
import { logAdminAction } from '../utils/auditLog';

const router = express.Router();

// GET público: Obtener solo las aprobadas (para el frontend)
router.get('/aprobadas', async (_req, res) => {
  try {
    const reviews = await ReviewModel.find({ estado: 'Aprobada' }).sort({ fecha: -1 });
    res.json(reviews);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo reseñas' });
  }
});

// POST público: Enviar una nueva reseña (siempre inicia Pendiente)
router.post('/', reviewCreateLimiter, validateBody(createReviewSchema), async (req, res) => {
  try {
    const { nombreCliente, ciudad, calificacion, comentario } = req.body;
    const nuevaReview = new ReviewModel({
      nombreCliente,
      ciudad: ciudad || 'Costa Rica',
      calificacion,
      comentario,
      estado: 'Pendiente',
    });
    await nuevaReview.save();
    res.status(201).json(nuevaReview);
  } catch (_err) {
    res.status(500).json({ error: 'Error creando reseña' });
  }
});

// GET protegido: Obtener TODAS las reseñas (para el Admin Dashboard)
router.get('/', authMiddleware, async (_req, res) => {
  try {
    const reviews = await ReviewModel.find({}).sort({ fecha: -1 });
    res.json(reviews);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo reseñas' });
  }
});

// PUT protegido: Actualizar estado de la reseña
router.put(
  '/:id/estado',
  authMiddleware,
  validateParams(mongoIdParamSchema),
  validateBody(updateReviewStatusSchema),
  async (req, res) => {
    try {
      const id = String(req.params.id);
      const updated = await ReviewModel.findByIdAndUpdate(
        id,
        { $set: { estado: req.body.estado } },
        { returnDocument: 'after' }
      );
      if (!updated) return res.status(404).json({ error: 'Reseña no encontrada.' });
      await logAdminAction(req, 'review_status_update', id, { estado: req.body.estado });
      res.json({ success: true });
    } catch (_err) {
      res.status(500).json({ error: 'Error actualizando reseña' });
    }
  }
);

// DELETE protegido: Eliminar una reseña
router.delete('/:id', authMiddleware, validateParams(mongoIdParamSchema), async (req, res) => {
  try {
    const id = String(req.params.id);
    const deleted = await ReviewModel.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ error: 'Reseña no encontrada.' });
    await logAdminAction(req, 'review_delete', id);
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error eliminando reseña' });
  }
});

export default router;
