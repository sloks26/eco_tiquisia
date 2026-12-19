import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env';

export const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'El archivo excede el tamaño máximo permitido (5 MB).'
        : 'Error al procesar el archivo enviado.';
    return res.status(400).json({ success: false, error: message });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: 'Datos inválidos.',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }

  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400
  ) {
    return res.status(400).json({ success: false, error: 'JSON malformado.' });
  }

  if (err instanceof Error && err.message.startsWith('Solo se permiten imágenes')) {
    return res.status(400).json({ success: false, error: err.message });
  }

  if (err instanceof Error && err.message === 'Origen no permitido por CORS') {
    return res.status(403).json({ success: false, error: err.message });
  }

  if (env.NODE_ENV !== 'production') {
    console.error('[ErrorHandler]', err);
  } else {
    console.error('[ErrorHandler]', err instanceof Error ? err.message : 'Unexpected error');
  }

  return res.status(500).json({
    success: false,
    error: 'Error interno del servidor.',
  });
};
