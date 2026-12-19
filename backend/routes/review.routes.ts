import express from 'express';
import { ReviewModel } from '../models';
import { authMiddleware } from '../middlewares/auth';

const router = express.Router();

// GET público: Obtener solo las aprobadas (para el frontend)
router.get('/aprobadas', async (req, res) => {
  try {
    const reviews = await ReviewModel.find({ estado: 'Aprobada' }).sort({ fecha: -1 });
    res.json(reviews);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo reseñas' });
  }
});

// POST público: Enviar una nueva reseña
router.post('/', async (req, res) => {
  try {
    const nuevaReview = new ReviewModel({
      ...req.body,
      estado: 'Pendiente', // Asegurar que siempre entre como pendiente
    });
    await nuevaReview.save();
    res.json(nuevaReview);
  } catch (_err) {
    res.status(500).json({ error: 'Error creando reseña' });
  }
});

// GET protegido: Obtener TODAS las reseñas (para el Admin Dashboard)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const reviews = await ReviewModel.find({}).sort({ fecha: -1 });
    res.json(reviews);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo reseñas' });
  }
});

// PUT protegido: Actualizar estado de la reseña
router.put('/:id/estado', authMiddleware, async (req, res) => {
  try {
    await ReviewModel.findByIdAndUpdate(req.params.id, { estado: req.body.estado });
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error actualizando reseña' });
  }
});

// DELETE protegido: Eliminar una reseña
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await ReviewModel.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error eliminando reseña' });
  }
});

export default router;
