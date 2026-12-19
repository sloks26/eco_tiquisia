"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const child_process_1 = require("child_process");
const whatsappBot_1 = require("../bot/whatsappBot");
const auth_routes_1 = __importDefault(require("./auth.routes"));
const product_routes_1 = __importDefault(require("./product.routes"));
const order_routes_1 = __importDefault(require("./order.routes"));
const config_routes_1 = __importDefault(require("./config.routes"));
const review_routes_1 = __importDefault(require("./review.routes"));
const category_routes_1 = __importDefault(require("./category.routes"));
const router = express_1.default.Router();
// Modular Routes
router.use('/auth', auth_routes_1.default);
router.use('/productos', product_routes_1.default);
router.use('/ordenes', order_routes_1.default);
router.use('/config', config_routes_1.default);
router.use('/reviews', review_routes_1.default);
router.use('/categorias', category_routes_1.default);
// Mantener compatibilidad con los endpoints viejos de config si es necesario, 
// pero en nuestro refactor el GET config es `/api/config/`
// Y metricas es `/api/config/metricas`
// Hero es `/api/config/hero`
// Estado del Bot
router.get('/bot/status', (_, res) => {
    res.json({ status: whatsappBot_1.botState.status, qr: whatsappBot_1.botState.qrDataUrl });
});
// Estado del Servidor
router.get('/server/status', (req, res) => {
    (0, child_process_1.exec)('pm2 jlist', (error, stdout) => {
        if (error)
            return res.status(500).json({ error: 'Failed to read PM2' });
        try {
            const list = JSON.parse(stdout);
            const data = list.map((p) => ({
                id: p.pm_id,
                name: p.name,
                status: p.pm2_env.status,
                cpu: p.monit ? p.monit.cpu : 0,
                mem: p.monit ? Math.round(p.monit.memory / 1024 / 1024) : 0,
                uptime: Date.now() - p.pm2_env.pm_uptime
            }));
            res.json(data);
        }
        catch (e) {
            res.status(500).json({ error: 'Parse error' });
        }
    });
});
exports.default = router;
