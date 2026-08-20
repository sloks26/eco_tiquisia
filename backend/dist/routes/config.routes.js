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
// GET público (para renderizar frontend)
router.get('/', async (req, res) => {
    try {
        const config = await models_1.SiteConfigModel.findOne({});
        // Fallback hero image if not set or config missing
        const fallbackHero = '/uploads/hero.png';
        if (!config) {
            return res.json({ hero_file: fallbackHero });
        }
        // IMPORTANTE: Recortar la respuesta (Práctica #17). NO enviar passwords ni datos sensibles.
        // Solo enviamos datos necesarios para el frontend público.
        res.json({
            nombre_negocio: config.nombre_negocio,
            hero_file: config.hero_file || fallbackHero,
            nosotros_file: config.nosotros_file,
            textos: config.textos,
            horarios: config.horarios
        });
    }
    catch (err) {
        res.status(500).json({ error: 'Error obteniendo configuración' });
    }
});
// GET Métricas (Protegido - Solo admin)
router.get('/metricas', auth_1.authMiddleware, async (req, res) => {
    try {
        const ordenes = await models_1.OrderModel.find({});
        const today = new Date().toISOString().split('T')[0];
        let ingresosTotales = 0;
        let ordenesPendientes = 0;
        let ingresosHoy = 0;
        const ingresosPorDia = {};
        ordenes.forEach((o) => {
            const fecha = o.fecha ? new Date(o.fecha).toISOString().split('T')[0] : today;
            if (!ingresosPorDia[fecha])
                ingresosPorDia[fecha] = 0;
            if (['Confirmado', 'Enviado', 'Completado'].includes(o.estado)) {
                ingresosTotales += o.total || 0;
                ingresosPorDia[fecha] += o.total || 0;
                if (fecha === today)
                    ingresosHoy += o.total || 0;
            }
            if (o.estado === 'Pendiente de confirmación') {
                ordenesPendientes++;
            }
        });
        const chartData = Object.keys(ingresosPorDia).sort().map(date => ({
            fecha: date,
            ingresos: ingresosPorDia[date]
        }));
        res.json({
            ingresosTotales,
            ingresosHoy,
            ordenesTotales: ordenes.length,
            ordenesPendientes,
            chartData
        });
    }
    catch (err) {
        res.status(500).json({ error: 'Error obteniendo métricas' });
    }
});
// POST hero_file (Protegido)
router.post('/hero', auth_1.authMiddleware, multerConfig_1.upload.single('hero'), async (req, res) => {
    if (!req.file)
        return res.status(400).json({ error: 'No se recibió archivo' });
    try {
        const fileUrl = `/uploads/${req.file.filename}`;
        await models_1.SiteConfigModel.findOneAndUpdate({}, { hero_file: fileUrl }, { upsert: true });
        res.json({ success: true, fileUrl });
    }
    catch (err) {
        res.status(500).json({ error: 'Error actualizando hero' });
    }
});
// PUT settings (Protegido)
router.put('/settings', auth_1.authMiddleware, async (req, res) => {
    try {
        const updateData = {};
        if (req.body.nombre)
            updateData.nombre_negocio = req.body.nombre;
        if (req.body.horarios)
            updateData.horarios = req.body.horarios;
        if (req.body.textos)
            updateData.textos = req.body.textos;
        await models_1.SiteConfigModel.findOneAndUpdate({}, updateData, { upsert: true });
        res.json({ success: true });
    }
    catch (err) {
        res.status(500).json({ error: 'Error actualizando configuración' });
    }
});
exports.default = router;
