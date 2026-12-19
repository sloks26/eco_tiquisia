import express from 'express';
import { ProductModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { uploadProducto } from '../config/multerConfig';
import { uploadLimiter } from '../middlewares/rateLimiters';
import { validateBody, validateParams } from '../middlewares/validate';
import {
  createProductSchema,
  isSafeUploadUrl,
  safeIdParamSchema,
  updateProductSchema,
} from '../validators/schemas';
import { safeUnlink, validateUploadedImageFiles } from '../utils/fileValidation';
import { logAdminAction } from '../utils/auditLog';

const router = express.Router();

// GET público (Todos)
router.get('/', async (_req, res) => {
  try {
    const productos = await ProductModel.find({});
    res.json(productos);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo productos' });
  }
});

// GET público (Un solo producto)
router.get('/:id', validateParams(safeIdParamSchema), async (req, res) => {
  try {
    const id = String(req.params.id);
    const producto = await ProductModel.findOne({ id });
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(producto);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo producto' });
  }
});

// POST protegido
router.post('/', authMiddleware, validateBody(createProductSchema), async (req, res) => {
  try {
    const payload = req.body;
    const nuevo = new ProductModel({
      id: `p_${Date.now()}`,
      nombre: payload.nombre,
      categoria: payload.categoria,
      precio: payload.precio,
      precioPorMayor: payload.precioPorMayor ?? '',
      descripcion: payload.descripcion,
      dimensiones: payload.dimensiones ?? '',
      tipoMadera: payload.tipoMadera ?? '',
      imagen: payload.imagen ?? '',
      imagenes: Array.isArray(payload.imagenes) ? payload.imagenes : [],
      oferta: Boolean(payload.oferta),
    });
    await nuevo.save();
    await logAdminAction(req, 'product_create', nuevo.id, { nombre: nuevo.nombre });
    res.status(201).json(nuevo);
  } catch (_err) {
    res.status(500).json({ error: 'Error guardando producto' });
  }
});

// PUT protegido
router.put(
  '/:id',
  authMiddleware,
  validateParams(safeIdParamSchema),
  validateBody(updateProductSchema),
  async (req, res) => {
    try {
      const id = String(req.params.id);
      const updated = await ProductModel.findOneAndUpdate(
        { id },
        { $set: req.body },
        { returnDocument: 'after', runValidators: true }
      );
      if (!updated) return res.status(404).json({ error: 'Producto no encontrado' });
      await logAdminAction(req, 'product_update', id, { nombre: updated.nombre });
      res.json({ success: true, producto: updated });
    } catch (_err) {
      res.status(500).json({ error: 'Error actualizando producto' });
    }
  }
);

// DELETE protegido
router.delete('/:id', authMiddleware, validateParams(safeIdParamSchema), async (req, res) => {
  try {
    const id = String(req.params.id);
    const deleted = await ProductModel.findOneAndDelete({ id });
    if (!deleted) return res.status(404).json({ error: 'Producto no encontrado' });
    await logAdminAction(req, 'product_delete', id, { nombre: deleted.nombre });
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error eliminando producto' });
  }
});

// POST Imagen protegido
router.post(
  '/:id/media',
  authMiddleware,
  uploadLimiter,
  validateParams(safeIdParamSchema),
  uploadProducto.array('media', 4),
  async (req, res) => {
    const files = (req.files || []) as Express.Multer.File[];
    if (!validateUploadedImageFiles(files)) {
      return res.status(400).json({
        success: false,
        error: 'El contenido del archivo no corresponde a una imagen válida.',
      });
    }

    try {
      const id = String(req.params.id);
      const exists = await ProductModel.exists({ id });
      if (!exists) {
        files.forEach((f) => safeUnlink(f.path));
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      let existingImages: unknown[] = [];
      if (typeof req.body.existingImages === 'string') {
        try {
          const parsed = JSON.parse(req.body.existingImages);
          if (Array.isArray(parsed)) {
            existingImages = parsed;
          }
        } catch (_e) {
          existingImages = [];
        }
      }

      const finalUrls: string[] = [];
      let fileIndex = 0;

      for (let i = 0; i < 4; i++) {
        const candidate = existingImages[i];
        if (isSafeUploadUrl(candidate)) {
          finalUrls.push(candidate);
        } else if (fileIndex < files.length) {
          finalUrls.push(`/uploads/${files[fileIndex].filename}`);
          fileIndex++;
        }
      }

      const updateData: { imagenes: string[]; imagen?: string } = { imagenes: finalUrls };
      if (finalUrls.length > 0) updateData.imagen = finalUrls[0];

      await ProductModel.findOneAndUpdate({ id }, { $set: updateData });
      await logAdminAction(req, 'product_media_update', id, { count: finalUrls.length });
      res.json({ success: true, urls: finalUrls });
    } catch (_err) {
      res.status(500).json({ error: 'Error subiendo imagen' });
    }
  }
);

export default router;
