import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { AdminUserModel } from '../models';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'eco_tiquisia_super_secret_key_2026';

// Limitar intentos de login (AntiBot / Brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // Limita a 5 peticiones por IP cada 15 min
  message: {
    success: false,
    message: 'Demasiados intentos de inicio de sesión, intenta de nuevo después de 15 minutos.',
  },
});

router.post('/login', loginLimiter, async (req, res) => {
  const { usuario, password } = req.body;
  if (!usuario || !password) {
    return res.status(400).json({ success: false, message: 'Faltan credenciales.' });
  }

  try {
    const admin = await AdminUserModel.findOne({ email: usuario.trim().toLowerCase() });
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos' });
    }

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos' });
    }

    const token = jwt.sign({ id: admin._id, email: admin.email }, JWT_SECRET, { expiresIn: '12h' });
    res.json({ success: true, role: 'admin', token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

export default router;
