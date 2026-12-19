# Eco Tiquicia — Tienda Artesanal y Panel Administrativo

Sitio web de **Eco Tiquicia** (artesanía costarricense en madera natural) con catálogo público, pedidos personalizados a medida con grabado láser, compra por SINPE Móvil / transferencia bancaria, notificaciones por WhatsApp y panel administrativo protegido.

## Stack Tecnológico

- **Backend:** Node.js `v20`, Express `4.18`, MongoDB / Mongoose `9`, TypeScript, Zod `4`, Helmet, CORS, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, Multer, `whatsapp-web.js`
- **Frontend:** React `19`, Vite `8`, TypeScript, React Router, Recharts, Lucide React, CSS modular
- **Calidad:** ESLint (flat config unificado con `typescript-eslint`, `react-hooks`, `security`), Prettier, `jscpd`, `madge`

## Estructura del Proyecto

```text
eco_tiquisia/
├── .env.example                 # Plantilla de variables de entorno (sin secretos)
├── AUDITORIA.md                 # Informe base de auditoría (Fase 0 y Fase 1)
├── deploy_eco.sh                # Build + rsync al VPS + reinicio PM2 (excluye .env y private_uploads)
├── fix_bot.sh                   # Reinicio acotado de sesión WhatsApp sin afectar otros Chromium
├── eslint.config.mjs            # Configuración ESLint unificada para backend y frontend
├── package.json                 # Scripts de monorepo (lint, format, build)
├── backend/
│   ├── server.ts                # App Express (Helmet CSP, CORS, rate-limit, error handler, createApp)
│   ├── config/                  # env.ts (validado con Zod), db.ts (sanitizeFilter), multerConfig.ts
│   ├── constants/               # orderStatus.ts (estados y transiciones válidas)
│   ├── middlewares/             # auth.ts (role + jti revocable), validate.ts, rateLimiters.ts, errorHandler.ts
│   ├── models/                  # Esquemas Mongoose con índices (Product, Order, Review, Category, SiteConfig, AdminUser, RevokedToken, AdminAuditLog)
│   ├── routes/                  # api.ts + auth, product, order, review, category, config
│   ├── services/                # metrics.service.ts (agregación en MongoDB)
│   ├── validators/              # schemas.ts (validación estricta con Zod v4)
│   ├── utils/                   # auditLog.ts, escapeRegex.ts, fileValidation.ts (magic bytes)
│   ├── bot/                     # whatsappBot.ts (notificaciones administrativas)
│   ├── scripts/                 # migrateCategories.ts, verifySecurity.ts
│   ├── uploads/                 # Solo imágenes públicas del catálogo/sitio (sin comprobantes)
│   └── private_uploads/         # Comprobantes privados (fuera de git y de express.static)
└── frontend/
    ├── vercel.json              # Rewrites /api/* hacia backend + headers de caché
    ├── public/                  # Logo, videos optimizados (hero-atelier.*, laser-engraving.*), uploads WebP
    └── src/
        ├── App.tsx              # Shell de rutas con ErrorBoundary y Suspense
        ├── components/          # layout/ (Header, Footer, Wordmark, AdminLoginModal, ProtectedRoute), home/, cards/, common/, admin/
        ├── hooks/               # useIsMobile, useCategories, useDialogBackdropClose, useObjectUrl
        ├── services/            # apiClient.ts (Authorization Bearer + manejo de errores)
        ├── pages/               # Home, Catalog, ProductDetail, Checkout, AdminDashboard, admin/*
        ├── styles/              # tokens, layout, hero, cards-3d, sections
        └── utils.ts             # Formato CRC, filtros, conteo por categoría, caché API y mapa WebP
```

## Variables de Entorno

Copia `.env.example` a `backend/.env` (nunca lo subas a Git):

| Variable | Obligatoria | Descripción |
| --- | :---: | --- |
| `NODE_ENV` | No (`development`) | `production`, `development` o `test` |
| `PORT` | No (`8088`) | Puerto HTTP del backend |
| `MONGO_URL` | **Sí** | URI `mongodb://` o `mongodb+srv://` |
| `JWT_SECRET` | **Sí** | Secreto aleatorio de al menos 32 caracteres (`crypto.randomBytes(48).toString('hex')`) |
| `CORS_ORIGINS` | No | Orígenes permitidos separados por coma (ej. `https://ecotiquiciademo.vercel.app`) |
| `ENABLE_BOT` | No (`true`) | `false` en pruebas o entornos sin Chromium |
| `WHATSAPP_SESSION_NAME` | No | Nombre de sesión de `whatsapp-web.js` |
| `ADMIN_PHONE` | No | Teléfono destino para alertas de nuevos pedidos (si falta, se omiten) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Solo `migrate.ts` | Credenciales iniciales (`>= 12` caracteres) para migración manual |

El backend valida las variables al arrancar mediante `backend/config/env.ts` y se detiene con un mensaje claro si falta alguna obligatoria.

## Instalación y Ejecución Local

```bash
# Dependencias raíz (ESLint / Prettier), backend y frontend
npm install
npm --prefix backend install
npm --prefix frontend install

# Desarrollo frontend
npm --prefix frontend run dev

# Build de producción y arranque backend
npm run build:backend
npm run build:frontend
npm --prefix backend start
```

## Calidad, Pruebas y Seguridad

```bash
npm run format:check
npm run lint
npm run build:backend && npm run build:frontend
npm --prefix backend audit
npm --prefix frontend audit
```

### Suite de verificación de seguridad

`backend/scripts/verifySecurity.ts` levanta la app Express real contra un MongoDB temporal (pasando `TEST_MONGO_URL`) y valida 15 controles: bloqueo `401` sin sesión en rutas privadas, cabeceras seguras (sin `X-Powered-By`, con CSP), bloqueo `403` de comprobantes heredados en `/uploads`, rechazo de JWT falsificado o sin rol `admin`, rechazo de login con tipos inválidos, recálculo de precios/total y estado forzado en servidor, subida de comprobante con `x-receipt-token` único, rechazo de archivos falsos por *magic bytes*, prevención de *path traversal*, protección contra sobrescritura (`409`), escape de regex, revocación de JWT en `/api/auth/logout` y registro en bitácora administrativa.

```bash
npm run build:backend
TEST_MONGO_URL="mongodb://127.0.0.1:27099/eco_sec_test" node backend/dist/scripts/verifySecurity.js
```

## Despliegue

1. Verifica que `/root/eco_tiquisia/backend/.env` contenga `MONGO_URL`, `JWT_SECRET` (`>= 32` chars), `CORS_ORIGINS` y `NODE_ENV=production` con permisos `chmod 600`.
2. Ejecuta `bash deploy_eco.sh` para compilar, sincronizar con el VPS (sin sobrescribir `.env` ni `private_uploads/`) y reiniciar PM2 (`eco-tiquisia-8088`).
3. Despliega el frontend en Vercel desde `frontend/` (el archivo `frontend/vercel.json` redirige `/api/*` al backend).

## Mantenimiento Recomendado

- Ejecutar `npm run lint`, `npm run format:check`, `npm audit` y `verifySecurity.js` antes de cada despliegue.
- **Bot de WhatsApp:** si al actualizar dependencias Puppeteer reporta ausencia de Chrome en el VPS, ejecutar `npx puppeteer browsers install chrome` dentro de `/root/eco_tiquisia/backend`.
- **Seguridad operativa:** rotar la contraseña SSH si existió previamente en scripts locales, usar exclusivamente llaves SSH y no versionar nunca archivos `.env`, `private_uploads/` ni sesiones `.wwebjs_auth/`.
