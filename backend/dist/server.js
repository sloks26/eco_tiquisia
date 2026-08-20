"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const path_1 = __importDefault(require("path"));
const api_1 = __importDefault(require("./routes/api"));
const multerConfig_1 = require("./config/multerConfig");
const whatsappBot_1 = require("./bot/whatsappBot");
require("./config/db"); // Ensure DB is connected
const app = (0, express_1.default)();
const PORT = process.env.PORT || 8088;
app.use((0, helmet_1.default)({
    contentSecurityPolicy: false // Desactivado para no bloquear assets de React en desarrollo/dist
}));
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// Servir archivos estáticos
const DIST = path_1.default.join(__dirname, '..', '..', 'frontend', 'dist');
app.use(express_1.default.static(DIST));
app.use('/uploads', express_1.default.static(multerConfig_1.UPLOADS));
// Rutas de API
app.use('/api', api_1.default);
// SPA Fallback
app.get('*', (_, res) => res.sendFile(path_1.default.join(DIST, 'index.html')));
// Iniciar Bot
(0, whatsappBot_1.initBot)();
app.listen(PORT, () => {
    console.log(`✅ Eco Tiquisia Server corriendo en http://0.0.0.0:${PORT}`);
});
