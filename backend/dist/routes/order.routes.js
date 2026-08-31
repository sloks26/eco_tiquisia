"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const models_1 = require("../models");
const auth_1 = require("../middlewares/auth");
const multerConfig_1 = require("../config/multerConfig");
const whatsappBot_1 = require("../bot/whatsappBot");
const router = express_1.default.Router();
// GET protegido (sólo admin ve órdenes)
router.get('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const ordenes = await models_1.OrderModel.find({});
        res.json(ordenes);
    }
    catch (err) {
        res.status(500).json({ error: 'Error obteniendo órdenes' });
    }
});
// POST público (clientes hacen pedidos)
router.post('/', async (req, res) => {
    try {
        const nuevaOrden = new models_1.OrderModel({
            id: `ord_${Date.now()}`,
            estado: 'Pendiente de confirmación',
            ...req.body
        });
        await nuevaOrden.save();
        res.json(nuevaOrden);
    }
    catch (err) {
        res.status(500).json({ error: 'Error creando orden' });
    }
});
// POST Comprobante (público, parte del proceso de compra)
router.post('/:id/comprobante', multerConfig_1.uploadComprobante.single('comprobante'), async (req, res) => {
    if (!req.file)
        return res.status(400).json({ error: 'No se recibió comprobante o tipo no permitido' });
    try {
        const fileUrl = `/uploads/${req.file.filename}`;
        const order = await models_1.OrderModel.findOneAndUpdate({ id: req.params.id }, { comprobanteUrl: fileUrl }, { new: true });
        if (order) {
            (0, whatsappBot_1.notifyAdminNewOrder)(order);
        }
        res.json({ success: true, url: fileUrl });
    }
    catch (err) {
        res.status(500).json({ error: 'Error subiendo comprobante' });
    }
});
// PUT Estado (protegido)
router.put('/:id/estado', auth_1.authMiddleware, async (req, res) => {
    try {
        await models_1.OrderModel.findOneAndUpdate({ id: req.params.id }, { estado: req.body.estado });
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Error actualizando estado de orden' });
    }
});
// DELETE Orden (protegido)
router.delete('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        await models_1.OrderModel.findOneAndDelete({ id: req.params.id });
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Error eliminando orden' });
    }
});
exports.default = router;
