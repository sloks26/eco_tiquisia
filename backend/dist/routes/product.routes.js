"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const models_1 = require("../models");
const auth_1 = require("../middlewares/auth");
const multerConfig_1 = require("../config/multerConfig");
const router = express_1.default.Router();
// GET público (Todos)
router.get('/', async (req, res) => {
    try {
        const productos = await models_1.ProductModel.find({});
        res.json(productos);
    }
    catch (err) {
        res.status(500).json({ error: 'Error obteniendo productos' });
    }
});
// GET público (Un solo producto)
router.get('/:id', async (req, res) => {
    try {
        const producto = await models_1.ProductModel.findOne({ id: req.params.id });
        if (!producto)
            return res.status(404).json({ error: 'Producto no encontrado' });
        res.json(producto);
    }
    catch (err) {
        res.status(500).json({ error: 'Error obteniendo producto' });
    }
});
// POST protegido
router.post('/', auth_1.authMiddleware, async (req, res) => {
    try {
        const data = { ...req.body };
        delete data.id;
        const nuevo = new models_1.ProductModel({ id: `p_${Date.now()}`, ...data });
        await nuevo.save();
        res.json(nuevo);
    }
    catch (err) {
        res.status(500).json({ error: 'Error guardando producto' });
    }
});
// PUT protegido
router.put('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        await models_1.ProductModel.findOneAndUpdate({ id: req.params.id }, req.body);
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Error actualizando producto' });
    }
});
// DELETE protegido
router.delete('/:id', auth_1.authMiddleware, async (req, res) => {
    try {
        await models_1.ProductModel.findOneAndDelete({ id: req.params.id });
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Error eliminando producto' });
    }
});
// POST Imagen protegido
router.post('/:id/media', auth_1.authMiddleware, multerConfig_1.uploadProducto.array('media', 4), async (req, res) => {
    try {
        const files = (req.files || []);
        let existingImages = [];
        if (req.body.existingImages) {
            try {
                existingImages = JSON.parse(req.body.existingImages);
            }
            catch (e) {
                // if not JSON, fallback
            }
        }
        const finalUrls = [];
        let fileIndex = 0;
        for (let i = 0; i < 4; i++) {
            if (existingImages[i]) {
                finalUrls.push(existingImages[i]);
            }
            else if (fileIndex < files.length) {
                finalUrls.push(`/uploads/${files[fileIndex].filename}`);
                fileIndex++;
            }
        }
        const updateData = { imagenes: finalUrls };
        if (finalUrls.length > 0)
            updateData.imagen = finalUrls[0];
        await models_1.ProductModel.findOneAndUpdate({ id: req.params.id }, updateData);
        res.json({ success: true, urls: finalUrls });
    }
    catch (err) {
        res.status(500).json({ error: 'Error subiendo imagen' });
    }
});
exports.default = router;
