"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadComprobante = exports.uploadProducto = exports.uploadAdminBg = exports.upload = exports.UPLOADS = void 0;
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
exports.UPLOADS = path_1.default.join(__dirname, '..', '..', 'uploads');
if (!fs_1.default.existsSync(exports.UPLOADS))
    fs_1.default.mkdirSync(exports.UPLOADS, { recursive: true });
// Filtro para aceptar solo imágenes
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|gif/;
    const extname = allowedTypes.test(path_1.default.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
        return cb(null, true);
    }
    else {
        cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, webp, gif)'));
    }
};
const heroStorage = multer_1.default.diskStorage({
    destination: (_, __, cb) => cb(null, exports.UPLOADS),
    filename: (_, file, cb) => {
        const ext = path_1.default.extname(file.originalname);
        cb(null, `hero_${Date.now()}${ext}`);
    }
});
exports.upload = (0, multer_1.default)({ storage: heroStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const adminBgStorage = multer_1.default.diskStorage({
    destination: (_, __, cb) => cb(null, exports.UPLOADS),
    filename: (_, file, cb) => {
        const ext = path_1.default.extname(file.originalname);
        cb(null, `admin_bg${ext}`);
    }
});
exports.uploadAdminBg = (0, multer_1.default)({ storage: adminBgStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const productoStorage = multer_1.default.diskStorage({
    destination: (_, __, cb) => cb(null, exports.UPLOADS),
    filename: (req, file, cb) => cb(null, `producto_${req.params.id}_${Date.now()}${path_1.default.extname(file.originalname)}`)
});
exports.uploadProducto = (0, multer_1.default)({ storage: productoStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const comprobanteStorage = multer_1.default.diskStorage({
    destination: (_, __, cb) => cb(null, exports.UPLOADS),
    filename: (req, file, cb) => cb(null, `comprobante_${req.params.id}${path_1.default.extname(file.originalname)}`)
});
exports.uploadComprobante = (0, multer_1.default)({ storage: comprobanteStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
