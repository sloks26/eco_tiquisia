"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const models_1 = require("../models");
const auth_1 = require("../middlewares/auth");
const router = express_1.default.Router();
// GET público: Obtener solo las aprobadas (para el frontend)
router.get('/aprobadas', async (req, res) => {
    try {
        const reviews = await models_1.ReviewModel.find({ estado: 'Aprobada' }).sort({ fecha: -1 });
        res.json(reviews);
    }
    catch (err) {
        res.status(500).json({ error: 'Error obteniendo reseñas' });
    }
});
// POST público: Enviar una nueva reseña
router.post('/', async (req, res) => {
    try {
        const nuevaReview = new models_1.ReviewModel({
            ...req.body,
            estado: 'Pendiente' // Asegurar que siempre entre como pendiente
        });
        await nuevaReview.save();
        res.json(nuevaReview);
    }
    catch (err) {
        res.status(500).json({ error: 'Error creando reseña' });
    }
});
// GET protegido: Obtener TODAS las reseñas (para el Admin Dashboard)
router.get('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const reviews = await models_1.ReviewModel.find({}).sort({ fecha: -1 });
        res.json(reviews);
    }
    catch (err) {
        res.status(500).json({ error: 'Error obteniendo reseñas' });
    }
});
// PUT protegido: Actualizar estado de la reseña
router.put('/:id/estado', auth_1.authMiddleware, async (req, res) => {
    try {
        await models_1.ReviewModel.findByIdAndUpdate(req.params.id, { estado: req.body.estado });
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Error actualizando reseña' });
    }
});
// DELETE protegido: Eliminar una reseña
router.delete('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        await models_1.ReviewModel.findByIdAndDelete(req.params.id);
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Error eliminando reseña' });
    }
});
exports.default = router;
