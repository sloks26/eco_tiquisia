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
    const data = { ...req.body };
    delete data.id;
    const nuevo = new ProductModel({ id: `p_${Date.now()}`, ...data });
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
  try {
    const files = (req.files || []) as Express.Multer.File[];
    let existingImages: any[] = [];
    
    if (req.body.existingImages) {
      try {
        existingImages = JSON.parse(req.body.existingImages);
      } catch (e) {
        // if not JSON, fallback
      }
    }

    const finalUrls: string[] = [];
    let fileIndex = 0;
    
    for (let i = 0; i < 4; i++) {
      if (existingImages[i]) {
        finalUrls.push(existingImages[i]);
      } else if (fileIndex < files.length) {
        finalUrls.push(`/uploads/${files[fileIndex].filename}`);
        fileIndex++;
      }
    }

    const updateData: any = { imagenes: finalUrls };
    if (finalUrls.length > 0) updateData.imagen = finalUrls[0];

    await ProductModel.findOneAndUpdate({ id: req.params.id }, updateData);
    res.json({ success: true, urls: finalUrls });
  } catch (err) {
    res.status(500).json({ error: 'Error subiendo imagen' });
  }
});

export default router;
