import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';

const findBackendRoot = (startDir: string): string => {
  let current = startDir;
  for (let i = 0; i < 4; i++) {
    if (fs.existsSync(path.join(current, 'package.json'))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
};

export const BACKEND_ROOT = findBackendRoot(__dirname);

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8088),
  MONGO_URL: z
    .string()
    .trim()
    .min(1, 'MONGO_URL es obligatoria')
    .refine(
      (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
      'MONGO_URL debe iniciar con mongodb:// o mongodb+srv://'
    ),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET es obligatoria y debe tener al menos 32 caracteres'),
  CORS_ORIGINS: z
    .string()
    .default('https://ecotiquiciademo.vercel.app,http://localhost:5173,http://127.0.0.1:5173'),
  ADMIN_PHONE: z.string().trim().optional(),
  WHATSAPP_SESSION_NAME: z.string().trim().default('sesion_ecotiquisia'),
  ENABLE_BOT: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  UPLOADS_DIR: z.string().trim().optional(),
  PRIVATE_UPLOADS_DIR: z.string().trim().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
    .join('\n');
  console.error(`❌ Error de configuración en variables de entorno:\n${details}`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOriginsList: parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  uploadsDir: parsed.data.UPLOADS_DIR
    ? path.resolve(parsed.data.UPLOADS_DIR)
    : path.join(BACKEND_ROOT, 'uploads'),
  privateComprobantesDir: parsed.data.PRIVATE_UPLOADS_DIR
    ? path.resolve(parsed.data.PRIVATE_UPLOADS_DIR)
    : path.join(BACKEND_ROOT, 'private_uploads', 'comprobantes'),
};
