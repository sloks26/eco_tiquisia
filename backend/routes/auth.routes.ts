import crypto from 'crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AdminUserModel, RevokedTokenModel } from '../models';
import { authMiddleware, AuthenticatedRequest } from '../middlewares/auth';
import { loginLimiter } from '../middlewares/rateLimiters';
import { validateBody } from '../middlewares/validate';
import { loginSchema } from '../validators/schemas';
import { logAdminAction } from '../utils/auditLog';

const router = express.Router();

router.post('/login', loginLimiter, validateBody(loginSchema), async (req, res) => {
  const { usuario, password } = req.body as { usuario: string; password: string };

  try {
    const admin = await AdminUserModel.findOne({ email: usuario.toLowerCase() });
    if (!admin) {
      return res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos' });
    }

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Usuario o contraseña incorrectos' });
    }

    const jti = crypto.randomUUID();
    const token = jwt.sign(
      { id: String(admin._id), email: admin.email, role: 'admin', jti },
      env.JWT_SECRET,
      { expiresIn: '4h' }
    );

    (req as AuthenticatedRequest).user = {
      id: String(admin._id),
      email: admin.email,
      role: 'admin',
      jti,
    };
    await logAdminAction(req, 'admin_login', String(admin._id));

    return res.json({ success: true, role: 'admin', token });
  } catch (err) {
    console.error('[AuthLogin]', err instanceof Error ? err.message : 'error');
    return res.status(500).json({ success: false, message: 'Error interno del servidor.' });
  }
});

router.get('/me', authMiddleware, (req, res) => {
  const user = (req as AuthenticatedRequest).user;
  return res.json({
    success: true,
    user: { id: user?.id, email: user?.email, role: user?.role },
  });
});

router.post('/logout', authMiddleware, async (req, res) => {
  const user = (req as AuthenticatedRequest).user;
  try {
    if (user?.jti) {
      const expiresAt = user.exp ? new Date(user.exp * 1000) : new Date(Date.now() + 4 * 3600_000);
      await RevokedTokenModel.updateOne(
        { jti: user.jti },
        { $setOnInsert: { jti: user.jti, expiresAt } },
        { upsert: true }
      );
    }
    await logAdminAction(req, 'admin_logout', user?.id);
    return res.json({ success: true });
  } catch (_err) {
    return res.status(500).json({ success: false, message: 'Error cerrando sesión.' });
  }
});

export default router;
