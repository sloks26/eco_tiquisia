import express from 'express';
import { OrderModel } from '../models';
import { authMiddleware } from '../middlewares/auth';
import { uploadComprobante } from '../config/multerConfig';
import { notifyAdminNewOrder } from '../bot/whatsappBot';

const router = express.Router();

// GET protegido (sólo admin ve órdenes)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const ordenes = await OrderModel.find({});
    res.json(ordenes);
  } catch (_err) {
    res.status(500).json({ error: 'Error obteniendo órdenes' });
  }
});

// POST público (clientes hacen pedidos)
router.post('/', async (req, res) => {
  try {
    const nuevaOrden = new OrderModel({
      id: `ord_${Date.now()}`,
      estado: 'Pendiente de confirmación',
      ...req.body,
    });
    await nuevaOrden.save();
    res.json(nuevaOrden);
  } catch (_err) {
    res.status(500).json({ error: 'Error creando orden' });
  }
});

// POST Comprobante (público, parte del proceso de compra)
router.post('/:id/comprobante', uploadComprobante.single('comprobante'), async (req, res) => {
  if (!req.file)
    return res.status(400).json({ error: 'No se recibió comprobante o tipo no permitido' });
  try {
    const fileUrl = `/uploads/${req.file.filename}`;
    const order = await OrderModel.findOneAndUpdate(
      { id: req.params.id },
      { comprobanteUrl: fileUrl },
      { new: true }
    );

    if (order) {
      notifyAdminNewOrder(order);
    }

    res.json({ success: true, url: fileUrl });
  } catch (_err) {
    res.status(500).json({ error: 'Error subiendo comprobante' });
  }
});

// PUT Estado (protegido)
router.put('/:id/estado', authMiddleware, async (req, res) => {
  try {
    await OrderModel.findOneAndUpdate({ id: req.params.id }, { estado: req.body.estado });
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error actualizando estado de orden' });
  }
});

// DELETE Orden (protegido)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await OrderModel.findOneAndDelete({ id: req.params.id });
    res.json({ success: true });
  } catch (_err) {
    res.status(500).json({ error: 'Error eliminando orden' });
  }
});

export default router;
