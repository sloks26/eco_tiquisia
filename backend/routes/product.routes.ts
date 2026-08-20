import express from 'express';
import { ProductModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { uploadProducto } from '../config/multerConfig';

const router = express.Router();

// GET público (Todos)
router.get('/', async (req, res) => {
  try {
    const productos = await ProductModel.find({});
    res.json(productos);
  } catch (err) {
    res.status(500).json({ error: 'Error obteniendo productos' });
  }
});

// GET público (Un solo producto)
router.get('/:id', async (req, res) => {
  try {
    const producto = await ProductModel.findOne({ id: req.params.id });
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(producto);
  } catch (err) {
    res.status(500).json({ error: 'Error obteniendo producto' });
  }
});

// POST protegido
router.post('/', authMiddleware, async (req, res) => {
  try {
    const nuevo = new ProductModel({ id: `p_${Date.now()}`, ...req.body });
    await nuevo.save();
    res.json(nuevo);
  } catch (err) {
    res.status(500).json({ error: 'Error guardando producto' });
  }
});

// PUT protegido
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    await ProductModel.findOneAndUpdate({ id: req.params.id }, req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Error actualizando producto' });
  }
});

// DELETE protegido
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await ProductModel.findOneAndDelete({ id: req.params.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Error eliminando producto' });
  }
});

// POST Imagen protegido
router.post('/:id/media', authMiddleware, uploadProducto.array('media', 4), async (req, res) => {
  if (!req.files || (Array.isArray(req.files) && req.files.length === 0)) {
    return res.status(400).json({ error: 'No se recibió archivo o tipo no permitido' });
  }
  try {
    const files = req.files as Express.Multer.File[];
    const fileUrls = files.map(file => `/uploads/${file.filename}`);
    
    // We update 'imagen' to the first one for backwards compatibility
    // And 'imagenes' to all of them
    const updateData: any = { imagenes: fileUrls };
    if (fileUrls.length > 0) updateData.imagen = fileUrls[0];

    await ProductModel.findOneAndUpdate({ id: req.params.id }, updateData);
    res.json({ success: true, urls: fileUrls });
  } catch (err) {
    res.status(500).json({ error: 'Error subiendo imagen' });
  }
});

export default router;
