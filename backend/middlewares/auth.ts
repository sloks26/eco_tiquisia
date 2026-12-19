import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { RevokedTokenModel } from '../models';

export interface TokenPayload {
  id: string;
  email: string;
  role: 'admin';
  jti: string;
  exp?: number;
}

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res
      .status(401)
      .json({ success: false, message: 'Acceso no autorizado. Token faltante.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: 'Acceso no autorizado. Token faltante.' });
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as Partial<TokenPayload>;
    if (!decoded || decoded.role !== 'admin' || !decoded.id || !decoded.jti) {
      return res.status(403).json({ success: false, message: 'Permisos insuficientes.' });
    }

    const revoked = await RevokedTokenModel.findOne({ jti: decoded.jti }).lean();
    if (revoked) {
      return res.status(403).json({ success: false, message: 'Sesión cerrada o revocada.' });
    }

    (req as AuthenticatedRequest).user = decoded as TokenPayload;
    next();
  } catch (_error) {
    return res.status(403).json({ success: false, message: 'Token inválido o expirado.' });
  }
};
