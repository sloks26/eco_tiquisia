import express from 'express';
import mongoose from 'mongoose';
import { CategoryModel, ProductModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { validateBody, validateParams } from '../middlewares/validate';
import { createCategorySchema, mongoIdParamSchema } from '../validators/schemas';
import { escapeRegex } from '../utils/escapeRegex';
import { logAdminAction } from '../utils/auditLog';

const router = express.Router();

// Obtener todas las categorías (Público)
router.get('/', async (_req, res) => {
  try {
    const categorias = await CategoryModel.find().sort({ orden: 1, nombre: 1 });
    res.json(categorias);
  } catch (_error) {
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
});

// Crear una nueva categoría (Privado)
router.post('/', authMiddleware, validateBody(createCategorySchema), async (req, res) => {
  try {
    const { nombre, orden } = req.body as { nombre: string; orden?: number };
    const safePattern = `^${escapeRegex(nombre)}$`;
    const existing = await CategoryModel.findOne({
      nombre: mongoose.trusted({ $regex: safePattern, $options: 'i' }),
    });
    if (existing) {
      return res.status(400).json({ error: 'La categoría ya existe' });
    }

    const newCategory = new CategoryModel({ nombre, ...(orden !== undefined ? { orden } : {}) });
    await newCategory.save();
    await logAdminAction(req, 'category_create', String(newCategory._id), { nombre });
    res.status(201).json(newCategory);
  } catch (_error) {
    res.status(500).json({ error: 'Error al crear la categoría' });
  }
});

// Eliminar una categoría (Privado)
router.delete('/:id', authMiddleware, validateParams(mongoIdParamSchema), async (req, res) => {
  try {
    const id = String(req.params.id);
    const category = await CategoryModel.findById(id);
    if (!category) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    const productsInUse = await ProductModel.countDocuments({ categoria: category.nombre });
    if (productsInUse > 0) {
      return res.status(400).json({
        error: `No se puede eliminar. Hay ${productsInUse} producto(s) usando esta categoría. Reasígnelos primero.`,
      });
    }

    await CategoryModel.findByIdAndDelete(id);
    await logAdminAction(req, 'category_delete', id, { nombre: category.nombre });
    res.json({ success: true, message: 'Categoría eliminada' });
  } catch (_error) {
    res.status(500).json({ error: 'Error al eliminar la categoría' });
  }
});

export default router;
