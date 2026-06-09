const multer = require('multer');
const path = require('path');
const fs = require('fs');

const UPLOADS = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true });

const heroStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `hero${ext}`);
  }
});
const upload = multer({ storage: heroStorage, limits: { fileSize: 100 * 1024 * 1024 } });

const adminBgStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `admin_bg${ext}`);
  }
});
const uploadAdminBg = multer({ storage: adminBgStorage, limits: { fileSize: 100 * 1024 * 1024 } });

const barberoStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `barbero_${req.params.id}_${Date.now()}${ext}`);
  }
});
const uploadBarbero = multer({ storage: barberoStorage, limits: { fileSize: 200 * 1024 * 1024 } });

const servicioStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, `servicio_${req.params.id}${path.extname(file.originalname)}`)
});
const uploadServicio = multer({ storage: servicioStorage });

const boutiqueStorage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => cb(null, `boutique_${req.params.id}${path.extname(file.originalname)}`)
});
const uploadBoutique = multer({ storage: boutiqueStorage });

module.exports = {
  upload,
  uploadAdminBg,
  uploadBarbero,
  uploadServicio,
  uploadBoutique,
  UPLOADS
};
