import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { env } from './env';

export const UPLOADS = env.uploadsDir;
export const PRIVATE_COMPROBANTES = env.privateComprobantesDir;

if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true });
if (!fs.existsSync(PRIVATE_COMPROBANTES)) {
  fs.mkdirSync(PRIVATE_COMPROBANTES, { recursive: true });
}

const ALLOWED_EXTENSIONS: Record<string, string> = {
  '.jpg': '.jpg',
  '.jpeg': '.jpg',
  '.png': '.png',
  '.webp': '.webp',
  '.gif': '.gif',
};

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const imageFileFilter = (
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const normalizedExt = ALLOWED_EXTENSIONS[ext];
  const expectedExtFromMime = ALLOWED_MIMES[file.mimetype];

  if (!normalizedExt || !expectedExtFromMime) {
    return cb(new Error('Solo se permiten imágenes válidas (jpg, jpeg, png, webp, gif).'));
  }

  return cb(null, true);
};

const createImageUploader = (destinationDir: string, prefix: string) =>
  multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, destinationDir),
      filename: (_req, file, cb) => {
        const ext =
          ALLOWED_MIMES[file.mimetype] ||
          ALLOWED_EXTENSIONS[path.extname(file.originalname || '').toLowerCase()] ||
          '.jpg';
        cb(null, `${prefix}_${crypto.randomUUID()}${ext}`);
      },
    }),
    fileFilter: imageFileFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  });

export const upload = createImageUploader(UPLOADS, 'hero');
export const uploadNosotros = createImageUploader(UPLOADS, 'nosotros');
export const uploadAdminBg = createImageUploader(UPLOADS, 'admin_bg');
export const uploadProducto = createImageUploader(UPLOADS, 'producto');
export const uploadComprobante = createImageUploader(PRIVATE_COMPROBANTES, 'comprobante');
