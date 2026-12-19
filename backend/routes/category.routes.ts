import express from 'express';
import { CategoryModel, ProductModel } from '../models';
import { authMiddleware } from '../middlewares/auth';

const router = express.Router();

// Obtener todas las categorías (Público)
router.get('/', async (req, res) => {
  try {
    const categorias = await CategoryModel.find().sort({ orden: 1, nombre: 1 });
    res.json(categorias);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener categorías' });
  }
});

// Crear una nueva categoría (Privado)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { nombre } = req.body;
    if (!nombre) {
      return res.status(400).json({ error: 'El nombre es requerido' });
    }
    
    // Check if exists
    const existing = await CategoryModel.findOne({ nombre: new RegExp(`^${nombre}$`, 'i') });
    if (existing) {
      return res.status(400).json({ error: 'La categoría ya existe' });
    }

    const newCategory = new CategoryModel({ nombre });
    await newCategory.save();
    res.json(newCategory);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear la categoría' });
  }
});

// Eliminar una categoría (Privado)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const category = await CategoryModel.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Categoría no encontrada' });
    }

    // Check if products use this category
    const productsInUse = await ProductModel.countDocuments({ categoria: category.nombre });
    if (productsInUse > 0) {
      return res.status(400).json({ 
        error: `No se puede eliminar. Hay ${productsInUse} producto(s) usando esta categoría. Reasígnelos primero.` 
      });
    }

    await CategoryModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Categoría eliminada' });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar la categoría' });
  }
});

export default router;
