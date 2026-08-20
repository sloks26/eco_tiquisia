import multer from 'multer';
import path from 'path';
import fs from 'fs';

export const UPLOADS = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true });

// Filtro para aceptar solo imágenes
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, webp, gif)'));
  }
};

const heroStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `hero_${Date.now()}${ext}`);
  }
});
export const upload = multer({ storage: heroStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

const adminBgStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `admin_bg${ext}`);
  }
});
export const uploadAdminBg = multer({ storage: adminBgStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

const productoStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, `producto_${req.params.id}_${Date.now()}${path.extname(file.originalname)}`)
});
export const uploadProducto = multer({ storage: productoStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

const comprobanteStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, `comprobante_${req.params.id}${path.extname(file.originalname)}`)
});
export const uploadComprobante = multer({ storage: comprobanteStorage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
