# AUDITORÍA TÉCNICA — Eco Tiquicia (`backend/` + `frontend/`)

> **Fecha:** 2026-12-18  
> **Rama de trabajo:** `auditoria-codigo` (creada sin descartar cambios previos en el árbol)  
> **Alcance:** Fase 0 (línea base) + Fase 1 (**SOLO INFORME, sin modificar código de la aplicación**).  
> **Stack real detectado:** Node.js `v20.20.0` / npm `10.8.2` · Express `4.18.2` · MongoDB / Mongoose `9.7.1` · React `19.2.6` · Vite `8.0.12` · TypeScript `7.0.2` (adaptado desde la plantilla original Prisma/PostgreSQL `/server` y `/client`).

---

## Resumen Ejecutivo

El proyecto compila sin errores tanto en `backend` (`tsc --noEmit`) como en `frontend` (`vite build`), y no presenta dependencias circulares (`madge`). Sin embargo, la auditoría detecta **riesgos críticos de seguridad** en el backend: secretos y contraseñas por defecto en código e historial git (incluyendo una contraseña SSH en texto plano en `deploy.py`), endpoints públicos sin autenticación que exponen el QR de WhatsApp y `pm2 jlist`, exposición pública de comprobantes SINPE en `/uploads`, creación de órdenes que confía en el `total` y `estado` enviados por el cliente, subida de archivos sin validación de contenido ni protección contra *path traversal*, y **6 vulnerabilidades críticas + 21 altas** entre `backend` y `frontend` según `npm audit`. Además, ESLint en `frontend` no analiza archivos `.ts`/`.tsx`, hay lógica y archivos huérfanos heredados de una plantilla de spa, y el nombre de marca mezcla `Eco Tiquisia` (20 ocurrencias) con `Eco Tiquicia` (10 ocurrencias).

---

## Tabla de Hallazgos por Gravedad

| Gravedad | Cantidad | Hallazgos clave |
| :--- | :---: | :--- |
| **CRÍTICO** | 8 | Secretos/contraseñas en repo e historial git (`deploy.py`, `JWT_SECRET` fallback, `migrateCategories.ts`, `configManager.ts`/`migrate.ts`), `/api/bot/status` y `/api/server/status` sin auth, comprobantes SINPE públicos en `/uploads`, manipulación de `total`/`estado` en `POST /api/ordenes`, `path traversal` en `multerConfig.ts`, `npm audit` críticos (`mongoose`, `mongodb`, `proxy-addr`, `cross-spawn`, `vite`). |
| **ALTO** | 8 | Mass assignment en productos/reseñas/config, validación de archivos solo por extensión (sin MIME/magic bytes/Sharp), `cors()` abierto y CSP deshabilitado sin rate-limit global ni error handler central, falta de Zod en todos los endpoints, ReDoS en `category.routes.ts`, JWT en `localStorage` sin revocación de sesión, `deploy_eco.sh` no excluye `.env`/`.vercel`, vulnerabilidades altas de `npm audit`. |
| **MEDIO** | 9 | ESLint ignora `.ts`/`.tsx`, `backend/dist/` versionado en git (15 archivos + huérfano `update_image.js`), ausencia de índices y paginación en MongoDB, `precio` como `String` en lugar de `Number`, bugs en Admin (`₡₡` doble, `URL.createObjectURL` sin liberar, borrado de imagen ignorado si no hay archivo nuevo, falta `res.ok`, `aboutImage` sin backend), `whatsappBot.ts` con imports al final + `openai` muerto + `process.exit(1)`, `fix_bot.sh` con `pkill -f chrome`, duplicación `jscpd` en código TS/TSX, dependencias sin uso. |
| **BAJO** | 6 | 26 `console.log` y 17 `alert()`/`confirm()`, archivos/assets huérfanos de plantilla spa/cozy, archivos compilados sueltos (`vite.config.js`, `vite.config.d.ts`, `*.tsbuildinfo`), inconsistencia `Eco Tiquisia` vs `Eco Tiquicia` (20 vs 10), `backend/package.json` sin script `build` y `main: server.js`, `@types/express` v5 incompatible con `express` v4. |

---

## Fase 0 — Línea Base

- **Rama actual:** `auditoria-codigo` (con cambios previos del storefront intactos).
- **Runtime:** Node `v20.20.0`, npm `10.8.2`.
- **Scripts disponibles:**
  - `backend/package.json`: únicamente `"start": "node server.js"` (no existe `build`, `lint` ni `test`, aunque la producción ejecuta `dist/server.js`).
  - `frontend/package.json`: `dev`, `build`, `lint`, `preview`.
- **Compilación y lint base:**
  - `backend`: `npx tsc --noEmit` → **0 errores**.
  - `frontend`: `npm run lint` → **0 errores** (*falso positivo*: `eslint.config.js:10` solo analiza `**/*.{js,jsx}`).
  - `frontend`: `npx tsc -b && npm run build` → **0 errores** (`index-sURgcRmr.js` `270.68 kB` / `84.28 kB` gzip; CSS `21.15 kB` / `5.24 kB` gzip).
- **Herramientas ejecutadas (sin alterar `package.json` en Fase 1):** `eslint` (actual), `tsc`, `jscpd` (`npx`), `madge` (`npx`), `npm audit`, escáner propio de secretos/patrones y análisis de dependencias sin uso. (`gitleaks` no está instalado en el sistema.)
  - **Propuesta para Fase 2:** instalar como `devDependencies` ESLint v10 + `typescript-eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-import`, `eslint-plugin-n`, `eslint-plugin-security`, `prettier`, `jscpd`, `madge` y `knip`.
- **`npm audit` resumen:**
  - `backend`: **28 vulnerabilidades** (**4 críticas**, **16 altas**, **8 moderadas**).
  - `frontend`: **13 vulnerabilidades** (**2 críticas**, **5 altas**, **6 moderadas**).

---

## Fase 1 — Hallazgos Detallados

### A. Errores de Sintaxis, Bugs y Calidad de Código

1. **[MEDIO] ESLint no revisa TypeScript ni TSX** — `frontend/eslint.config.js:10`  
   - **Qué pasa:** `files: ['**/*.{js,jsx}']` excluye todo el código de `src/`.  
   - **Por qué importa:** `npm run lint` da una falsa sensación de seguridad y no detecta errores de hooks, variables muertas ni riesgos de seguridad.  
   - **Corrección:** integrar `typescript-eslint` y plugins de React/Hooks/Import/Security con `files: ['**/*.{ts,tsx}']` y añadir ESLint también en `backend/`.

2. **[MEDIO] Doble símbolo de moneda en lista de productos del Admin** — `frontend/src/pages/admin/AdminProducts.tsx:253`  
   - **Qué pasa:** renderiza `₡{formatPrice(p.precio)}`, pero `formatPrice()` en `frontend/src/utils.ts:17-25` ya incluye `₡`.  
   - **Por qué importa:** muestra `₡₡7 500` al usuario administrador.  
   - **Corrección:** cambiar a `{formatPrice(p.precio)}`.

3. **[MEDIO] Fuga de memoria con `URL.createObjectURL`** — `frontend/src/pages/admin/AdminProducts.tsx:162`, `frontend/src/pages/admin/AdminConfig.tsx:23,38`  
   - **Qué pasa:** se crea un Object URL nuevo en cada render sin llamar a `URL.revokeObjectURL`.  
   - **Corrección:** crear y revocar la URL dentro de un `useEffect` (o hook `useObjectUrl`).

4. **[MEDIO] Borrado de imagen existente no se persiste si no se sube otra foto** — `frontend/src/pages/AdminDashboard.tsx:103-125`  
   - **Qué pasa:** `if (hasFiles)` impide llamar a `POST /api/productos/:id/media` cuando solo se elimina una imagen previa (`existingImagesForBackend`). Además, `AdminProducts.tsx:184-185` mezcla `null` y `''`.  
   - **Corrección:** enviar la actualización de `imagenes` en el `PUT /api/productos/:id` o permitir actualizar slots sin archivos nuevos.

5. **[MEDIO] `AdminDashboard` sin validación `res.ok`, con polling permanente y subida de "Nosotros" rota** — `frontend/src/pages/AdminDashboard.tsx:31-42,47-64,94-100,152-154,199`  
   - **Qué pasa:** `fetchData()` no verifica `res.ok` (si el token expira, guarda el JSON de error en estado y rompe `.map()`); el `setInterval` de 5s consulta `/api/bot/status` aunque ya esté conectado o en otra pestaña; `aboutImage` muestra un `alert()` diciendo que falta soporte en servidor; `const isMobile = window.innerWidth <= 768` no reacciona al redimensionar.  
   - **Corrección:** crear un cliente API con verificación `res.ok` y redirección en `401/403`, detener polling cuando `status === 'CONNECTED'`, implementar endpoint `/api/config/nosotros` y usar hook `useMediaQuery`.

6. **[MEDIO] Imports tardíos, código muerto y `process.exit(1)` en el bot** — `backend/bot/whatsappBot.ts:4-5,16,18-27,40-43,63-65,94-95`  
   - **Qué pasa:** `import fs` e `import path` están al final del archivo; `openai`, `basePrompt`, `Cliente`, `readConfig` y `saveConfig` no se usan (`message` solo ignora mensajes); fija la versión remota `2.2412.54.html` de GitHub raw; llama `process.exit(1)` al desconectarse.  
   - **Corrección:** mover imports arriba, eliminar código muerto e `openai` si el bot es solo de notificaciones, usar manejo de reconexión controlado y quitar la versión hardcodeada obsoleta.

7. **[MEDIO] Desalineación de variables de entorno y mezcla CJS/ESM** — `backend/fix_db.js:1`, `backend/bot/debugMsg.js:1`, `backend/scripts/migrateCategories.ts:7,35`  
   - **Qué pasa:** `fix_db.js` usa `require()` y `MONGO_URI` (el resto usa `MONGO_URL`). `migrateCategories.ts` resuelve `../../.env` y acepta `MONGO_URL || MONGODB_URI || fallback local`. `backend/package.json` declara `"main": "server.js"` sin script `"build"`.  
   - **Corrección:** unificar a `MONGO_URL` validado desde `backend/config/env.ts` y añadir `"build": "tsc"` + `"main": "dist/server.js"`.

8. **[BAJO] `console.log` (26), `alert()`/`confirm()` (17), incompatibilidad `@types/express` v5**  
   - **Ubicaciones `console.log`:** `backend/server.ts:37`, `backend/config/db.ts:5`, `backend/bot/whatsappBot.ts:51,57,62,...`, `backend/migrate.ts:15,26,37,44,51,53`, `backend/scripts/migrateCategories.ts:34-87`, `backend/fix_db.js:1`.  
   - **Ubicaciones `alert()`/`confirm()`:** `frontend/src/App.tsx:376,379`, `AboutAndReviewsSection.tsx:100`, `AdminDashboard.tsx:77,135,148,153,160,165,182`, `Checkout.tsx:77,148`, `AdminProducts.tsx:52,55,60,74,77`.  
   - **Tipos:** `backend/package.json` usa `express: ^4.18.2` con `@types/express: ^5.0.6`.  
   - **Otros:** `0` usos de `dangerouslySetInnerHTML`, `0` bloques `catch {}` vacíos, `0` `TODO`/`FIXME`.

9. **[BAJO] Inconsistencia de marca (`Eco Tiquisia` vs `Eco Tiquicia`)**  
   - **Qué pasa:** **20 ocurrencias** con `s` (`Eco Tiquisia`) frente a **10 ocurrencias** con `c` (`Eco Tiquicia`, que es el nombre del logo oficial).  
   - **Ubicaciones principales:** `frontend/index.html:8,9,30`, `frontend/src/App.tsx:329,426,431,436,464`, `ProductQuickViewModal.tsx:219`, `AboutAndReviewsSection.tsx:115,143`, `BespokeWorkshopSection.tsx:54`, `ProductDetail.tsx:372`, `Catalog.tsx:102`, `backend/server.ts:37`, `backend/models/index.ts:37`, `backend/bot/whatsappBot.ts:19,57`.

---

### B. Código Repetido (`jscpd` mínimo 5 líneas / 50 tokens)

- **Total reportado por `jscpd`:** `14` clones (`172` líneas duplicadas, `1.46%`).
- **Bloques reales en código fuente (`.ts`/`.tsx`):** **`9` clones** (`75` líneas; los otros 5 son coincidencias normales dentro de `backend/package-lock.json`).

| # | Archivo A | Archivo B | Líneas / Tokens | Motivo / Refactor sugerido |
| :-: | :--- | :--- | :---: | :--- |
| 1 | `backend/config/multerConfig.ts:20-24` | `backend/config/multerConfig.ts:29-33` | 5 / 50 | Factory helper `createDiskUploader()` |
| 2 | `frontend/src/App.tsx:89-93` | `frontend/src/components/ProductQuickViewModal.tsx:42-46` | 5 / 55 | Hook `useDialogBackdropClose()` |
| 3 | `frontend/src/App.tsx:497-501` | `frontend/src/pages/Catalog.tsx:12-16` | 5 / 56 | Hook `useCategories()` |
| 4 | `frontend/src/App.tsx:502-510` | `frontend/src/pages/Checkout.tsx:27-35` | 9 / 57 | Hook `useIsMobile()` |
| 5 | `frontend/src/App.tsx:502-510` | `frontend/src/pages/ProductDetail.tsx:19-27` | 9 / 60 | Hook `useIsMobile()` |
| 6 | `frontend/src/pages/Catalog.tsx:52-62` | `frontend/src/pages/Home.tsx:77-87` | 11 / 65 | Helper `countProductsByCategory()` |
| 7 | `frontend/src/pages/Catalog.tsx:73-82` | `frontend/src/pages/Home.tsx:90-99` | 10 / 89 | Helper `filterProducts()` |
| 8 | `frontend/src/pages/ProductDetail.tsx:185-199` | `frontend/src/pages/ProductDetail.tsx:208-222` | 15 / 51 | Componente/loop para botones de galería |
| 9 | `frontend/src/pages/admin/AdminConfig.tsx:23-28` | `frontend/src/pages/admin/AdminConfig.tsx:38-43` | 6 / 64 | Componente `ImageUploadField` |

- **Duplicación adicional y constantes repetidas:**
  - `JWT_SECRET` con fallback duplicado en `backend/middlewares/auth.ts:4` y `backend/routes/auth.routes.ts:8`.
  - Lectura de `localStorage.getItem('adminToken')` repetida **14 veces** en `App.tsx`, `AdminDashboard.tsx` y `AdminProducts.tsx` (centralizar en cliente HTTP).
  - Estados de pedido (`'Pendiente de confirmación'`, `'Confirmado'`, `'Enviado'`, `'Cancelado'`, `'Completado'`) escritos como strings sueltos en `order.routes.ts`, `config.routes.ts`, `models/index.ts` y `AdminSales.tsx` (centralizar en enum/constante compartida).
  - Assets duplicados entre `frontend/public/` y `frontend/src/assets/`: `spa_service.png` (`736 KB`) y `spa_team.png` (`789 KB`).
  - Assets huérfanos de plantilla previa: `cozy_logo.png` (`717 KB`), `hero_spa.png` (`896 KB`), `login-bg.png`, `hero.png`, `react.svg`, `vite.svg` y uploads sin usar (`hero_female.*`, `hero_young.*`).

---

### C. Estructura, Dependencias Circulares y Archivos Huérfanos

- **Dependencias circulares (`madge`):** **`0`** en `frontend/src` (30 archivos) y **`0`** en `backend` (18 archivos).
- **Archivos huérfanos detectados (`madge --orphans`):**
  - `frontend/src`: únicamente puntos de entrada (`main.tsx`, `vite-env.d.ts`).
  - `backend`: `bot/debugMsg.js`, `fix_db.js`, `migrate.ts`, `scripts/migrateCategories.ts` (scripts sueltos) + `server.ts` (entrypoint). Además `backend/controllers/` está vacío y `backend/dist/update_image.js` es un residuo compilado sin fuente `.ts`.
- **Archivos versionados indebidamente en git:**
  - **`backend/dist/`** (15 archivos `.js` trackeados a pesar de estar en `.gitignore`).
  - `frontend/vite.config.js`, `frontend/vite.config.d.ts`, `frontend/tsconfig*.tsbuildinfo` (archivos de compilación sueltos).
- **Archivos > 300 líneas que conviene dividir:**
  - `frontend/src/App.tsx` (**670 líneas**) — mezcla `Wordmark`, `Header`, `Footer`, modal de login, `ProtectedRoute`, toast, scroll hash y rutas.
  - `frontend/src/styles/cards-3d.css` (**515 líneas**).
  - `frontend/src/pages/ProductDetail.tsx` (**494 líneas**).
  - `frontend/src/pages/Checkout.tsx` (**410 líneas**).
  - `frontend/src/pages/admin/AdminProducts.tsx` (**327 líneas**).
  - `frontend/src/components/home/AboutAndReviewsSection.tsx` (**322 líneas**).
- **Dependencias potencialmente sin uso:**
  - `backend`: `qrcode-terminal`, `zod` (instalado pero no usado), `openai` (solo instanciado muerto).
  - `frontend`: `clsx`, `date-fns`, `framer-motion` (en `dependencies`), más `tailwindcss`, `postcss`, `autoprefixer` (en `devDependencies`, ya que el sitio usa CSS puro modular).

---

### D. Seguridad (Revisión de Código Real)

#### CRÍTICO
1. **Contraseña SSH en texto plano en el repositorio** — `deploy.py:4-6`  
   - **Qué pasa:** script Python con `pexpect` que incluye contraseña SSH hardcodeada y `StrictHostKeyChecking=no`.  
   - **Por qué importa:** compromiso total del servidor de producción (y riesgo MITM).  
   - **Corrección:** eliminar `deploy.py`, **rotar inmediatamente la contraseña del usuario SSH** y usar exclusivamente llaves SSH; reescribir historial si el repo es compartido o público.

2. **Endpoints `/api/bot/status` y `/api/server/status` sin autenticación** — `backend/routes/api.ts:28-51`  
   - **Qué pasa:** cualquiera en Internet puede obtener el código QR vivo de WhatsApp (`botState.qrDataUrl`) y ejecutar `pm2 jlist` viendo procesos, RAM, CPU y uptime del servidor.  
   - **Corrección:** proteger ambos con `authMiddleware` (y verificar rol `admin`) y preferir la API programática de PM2 o datos sanitizados en vez de `exec()`.

3. **Secretos y contraseñas por defecto en código e historial git** — `backend/middlewares/auth.ts:4`, `backend/routes/auth.routes.ts:8`, `backend/config/configManager.ts:51`, `backend/migrate.ts:20-21`, `backend/scripts/migrateCategories.ts:35` (git commits `1e6bd862`, `b42de5cb`)  
   - **Qué pasa:** `JWT_SECRET` cae a una cadena fija pública si falta la env var (permite falsificar tokens `admin`); `configManager.ts` y `migrate.ts` contienen credenciales por defecto débiles; `migrateCategories.ts` tiene una URI `mongodb://` de respaldo; además el historial git contiene `JWT_FALLBACK`, `PLAINTEXT_PASS` y `MONGO_URI`.  
   - **Corrección:** eliminar fallbacks, validar env vars al arrancar (`process.exit(1)` si faltan), rotar `JWT_SECRET` y credenciales en producción, añadir `.env.example` sin valores reales y eliminar `configManager.ts` legacy.

4. **Comprobantes SINPE/transferencia expuestos públicamente** — `backend/server.ts:25`, `backend/config/multerConfig.ts:44-48`, `backend/routes/order.routes.ts:35-49`  
   - **Qué pasa:** los recibos se guardan en el mismo `UPLOADS` servido públicamente como `/uploads/comprobante_<id>.ext` (nombre predecible). Además, `POST /:id/comprobante` no verifica que la orden exista ni si ya tenía comprobante, permitiendo sobrescribir recibos y enviar notificaciones falsas al admin.  
   - **Corrección:** guardar comprobantes en carpeta **privada** fuera de `express.static` (`backend/private_uploads/comprobantes`), usar nombres UUID aleatorios, validar que la orden exista y esté en estado `'Pendiente de confirmación'`, y servirlos solo mediante ruta autenticada `GET /api/ordenes/:id/comprobante` (admin o token de seguimiento de un solo pedido).

5. **Manipulación de `total`, `precioUnitario` y `estado` en `POST /api/ordenes`** — `backend/routes/order.routes.ts:20-32`  
   - **Qué pasa:** `...req.body` va **después** de `estado: 'Pendiente de confirmación'`, por lo que un atacante puede enviar `{ "total": 1, "estado": "Confirmado" }` o precios unitarios arbitrarios.  
   - **Corrección:** validar con Zod solo `cliente` y `[{ id, cantidad }]`, consultar productos reales en MongoDB, recalcular precio (detalle vs mayor >= 6 uds) y `total` **exclusivamente en el servidor**, y fijar `estado = 'Pendiente de confirmación'` sin permitir sobrescritura.

6. **Path traversal y sobrescritura de archivos en `multerConfig.ts`** — `backend/config/multerConfig.ts:40,46`  
   - **Qué pasa:** `req.params.id` se concatena sin sanitizar en el nombre de archivo (`producto_${req.params.id}_...`, `comprobante_${req.params.id}${ext}`).  
   - **Corrección:** usar `crypto.randomUUID()` como nombre de archivo y validar el parámetro `:id` con regex/Zod antes de llegar a Multer.

7. **Vulnerabilidades críticas en `npm audit`**  
   - `backend`: `mongoose` (bypass `sanitizeFilter` y discriminator `__t`), `mongodb` (SRV redirect / timeout leak), `proxy-addr` (IP spoofing), `cross-spawn` (command injection).  
   - `frontend`: `vite` (critical `launch-editor`), `cross-spawn` (critical).  
   - **Corrección:** planificar `npm audit fix` (y evaluar actualización o aislamiento de `whatsapp-web.js`, origen de 12+ vulnerabilidades transitivas altas/moderadas en backend).

#### ALTO
8. **Validación de archivos solo por extensión y sin reprocesado** — `backend/config/multerConfig.ts:9-18`  
   - **Qué pasa:** no verifica MIME real ni magic bytes ni reprocesa imágenes (un HTML/SVG/ejecutable renombrado a `.jpg` pasa el filtro).  
   - **Corrección:** validar `mimetype`, verificar firma mágica (`file-type` o `sharp`) y re-encodear imágenes a `.webp`/`.jpg` eliminando metadatos EXIF.

9. **Inyección de regex / ReDoS y falta de validación Zod en todas las rutas** — `backend/routes/category.routes.ts:26`, `auth.routes.ts:24`, `product.routes.ts:34,45`, `review.routes.ts:21,44`, `config.routes.ts:86-97`  
   - **Qué pasa:** `usuario.trim()` sin comprobar `typeof === 'string'`; `new RegExp('^' + nombre + '$', 'i')` sin escapar metacaracteres; mass assignment directo con `req.body` en productos, reseñas y config; `estado` de órdenes y reseñas acepta cualquier texto.  
   - **Corrección:** aplicar esquemas Zod estrictos (`body`, `params`, `query`) y `mongoose.set('sanitizeFilter', true)` + escape de regex.

10. **Configuración HTTP incompleta** — `backend/server.ts:16-20`  
    - **Qué pasa:** `helmet` con `contentSecurityPolicy: false`, `cors()` totalmente abierto, `express.json()` sin `limit` (riesgo DoS), sin rate-limit global ni en uploads/órdenes, sin middleware global de errores.  
    - **Corrección:** restringir CORS a dominios autorizados (`https://ecotiquiciademo.vercel.app` y futuro dominio propio), `express.json({ limit: '100kb' })`, `trust proxy` configurado con cuidado, rate-limit global + estricto en `/login`, `/ordenes` y `/comprobante`, y error handler central que no exponga stack traces.

11. **JWT en `localStorage` sin revocación de sesión ni claim de rol** — `backend/routes/auth.routes.ts:34`, `backend/middlewares/auth.ts:14-15`, `frontend/src/App.tsx:373,487`  
    - **Qué pasa:** el token vive en `localStorage` (expuesto ante XSS), no incluye ni valida `role: 'admin'`, no hay endpoint `/logout` ni invalidación server-side (el JWT sigue válido 12 h tras cerrar sesión), y `ProtectedRoute` solo revisa si existe un string en `localStorage`.  
    - **Corrección:** migrar a cookie `httpOnly; Secure; SameSite=Lax` (con protección CSRF si aplica) o al menos añadir `role: 'admin'`, `jti` revocable en Mongo/memoria, expiración corta y verificación en servidor.

12. **`deploy_eco.sh` no excluye `.env` ni `.vercel`** — `deploy_eco.sh:14`  
    - **Qué pasa:** `rsync` copia archivos `.env` locales sobre el servidor de producción.  
    - **Corrección:** añadir `--exclude=".env" --exclude="*.env" --exclude=".vercel" --exclude="private_uploads"`.

13. **Falta de `.env.example` y `frontend/.gitignore` sin `*.env`**  
    - **Qué pasa:** no existe documentación de variables requeridas (`MONGO_URL`, `JWT_SECRET`, `ADMIN_PHONE`, `CORS_ORIGINS`, `PORT`).

14. **Vulnerabilidades altas en `npm audit`**  
    - `backend`: `body-parser`, `zod`, `brace-expansion`, `js-yaml`, `ws`, `puppeteer`/`extract-zip`/`unzipper`/`basic-ftp` (vía `whatsapp-web.js`).  
    - `frontend`: `react-router` / `react-router-dom`, `zod`, `browserslist`, `source-map-js`, `brace-expansion`.

#### MEDIO (Seguridad / Operación)
15. **`fix_bot.sh:2-3` ejecuta `pkill -f chrome` / `pkill -f chromium`** — puede tumbar procesos Chromium de otras apps en el mismo VPS.  
16. **Sin bitácora de acciones administrativas** (eliminación de órdenes, cambios de estado, edición de precios, aprobación de reseñas).  
17. **Datos personales en `OrderModel`** — no existe mecanismo/endpoint de anonimización o borrado de datos de cliente por solicitud ni proyección mínima en logs (`whatsappBot.ts:81-84` loguea solo ID/teléfono, mantener sin exponer direcciones/tokens).

---

### E. Rendimiento y Robustez

1. **Sin índices ni paginación en MongoDB** — `backend/models/index.ts`, `product.routes.ts:11`, `order.routes.ts:12`, `config.routes.ts:34`, `review.routes.ts:10,34`: todas las consultas hacen `find({})` completo sin `limit`/`skip` ni índices en `categoria`, `estado`, `fecha`. En `config.routes.ts:34`, `/metricas` carga todas las órdenes a memoria en vez de usar `aggregate()`.
2. **Precios almacenados como `String`** — `backend/models/index.ts:7-8`: obliga a `parseFloat()` en frontend y complica agregaciones y validaciones numéricas en backend.
3. **Resolución frágil de `UPLOADS` entre `ts-node` y `dist/`** — `backend/config/multerConfig.ts:5` (`__dirname/../../uploads` apunta a sitios distintos según se ejecute `ts-node server.ts` o `node dist/server.js`).
4. **Sin validación de variables de entorno al arrancar** — si falta `MONGO_URL`, `backend/config/db.ts:3-7` arranca el servidor sin base de datos y falla silenciosamente en cada petición.
5. **Imágenes `.webp` ya optimizadas en `frontend/public/uploads/`** (`33.22 MB` → `2.39 MB`), **pero** futuras subidas desde Admin en `backend/routes/product.routes.ts` siguen guardando PNG/JPG crudos sin generar `.webp` ni redimensionar.
6. **Sin `ErrorBoundary` en React** para errores de renderizado/chunks lazy.
7. **Sin política de errores consistente en backend** (mezcla `{ error: ... }` y `{ success: false, message: ... }`).

---

## Árbol de Carpetas Actual vs Propuesto

### Actual
```text
eco_tiquisia/
├── deploy_eco.sh, deploy.py, fix_bot.sh
├── backend/
│   ├── server.ts, migrate.ts, fix_db.js, tsconfig.json
│   ├── bot/ (whatsappBot.ts, debugMsg.js)
│   ├── config/ (configManager.ts, db.ts, multerConfig.ts)
│   ├── controllers/ (vacío)
│   ├── dist/ (trackeado indebidamente en git + update_image.js huérfano)
│   ├── middlewares/ (auth.ts)
│   ├── models/ (index.ts)
│   ├── routes/ (api.ts, auth, category, config, order, product, review)
│   ├── scripts/ (migrateCategories.ts)
│   └── uploads/ (público — mezcla fotos y comprobantes)
└── frontend/
    ├── vite.config.ts (+ vite.config.js / .d.ts / *.tsbuildinfo sobrantes)
    ├── public/ (assets activos + cozy_logo.png, spa_*.png)
    └── src/
        ├── App.tsx (670 líneas), utils.ts, index.css
        ├── assets/ (hero_spa.png, spa_*.png, react.svg, vite.svg sin uso)
        ├── components/ (cards/, common/, home/, ProductCard.tsx, ProductQuickViewModal.tsx)
        ├── pages/ (Home, Catalog, ProductDetail, Checkout, AdminDashboard, admin/*)
        └── styles/ (tokens, layout, hero, cards-3d, sections)
```

### Propuesto
```text
eco_tiquisia/
├── .env.example (sin secretos)
├── AUDITORIA.md
├── deploy_eco.sh (excluyendo .env, .vercel, private_uploads)
├── backend/
│   ├── src/
│   │   ├── server.ts
│   │   ├── config/ (env.ts, db.ts, uploads.ts)
│   │   ├── constants/ (orderStatus.ts, roles.ts)
│   │   ├── middlewares/ (auth.ts, errorHandler.ts, rateLimiters.ts, validate.ts)
│   │   ├── validators/ (auth, product, order, review, category, config)
│   │   ├── models/ (index.ts con índices y enums)
│   │   ├── services/ (order.service.ts, media.service.ts, bot.service.ts, metrics.service.ts)
│   │   ├── controllers/ (auth, product, order, review, category, config)
│   │   ├── routes/ (index.ts + rutas limpias)
│   │   └── scripts/ (migrateCategories.ts limpio sin URI hardcodeada)
│   ├── uploads/ (SOLO imágenes públicas optimizadas)
│   ├── private_uploads/comprobantes/ (NO público)
│   └── dist/ (fuera de git)
└── frontend/
    └── src/
        ├── app/ (App.tsx delgado, routes, ErrorBoundary)
        ├── components/ (layout/, common/, cards/, home/)
        ├── features/ (catalog/, product/, checkout/, admin/)
        ├── hooks/ (useIsMobile.ts, useCategories.ts, useDialogBackdropClose.ts, useObjectUrl.ts)
        ├── services/ (apiClient.ts con auth y manejo 401/403)
        ├── utils/ (format.ts, cart.ts, products.ts, webp.ts)
        └── styles/ (tokens, layout, hero, cards-3d, sections)
```

---

## Plan de Corrección en Orden de Prioridad

1. **Fase 2 — Higiene automática y segura:**
   - Instalar y unificar ESLint (incluyendo `.ts`/`.tsx` + `security` + `react-hooks`) y Prettier; formatear en commit separado.
   - Quitar `backend/dist/`, `vite.config.js`, `vite.config.d.ts`, `*.tsbuildinfo` de git y limpiar assets/dependencias huérfanas tras verificación (`cozy_logo.png`, `spa_*.png`, `clsx`, `date-fns`, `framer-motion`, `tailwindcss` no usado, `openai`/`qrcode-terminal` si se confirma que el bot no usa IA).
   - Unificar marca `Eco Tiquisia` → `Eco Tiquicia` en todo el proyecto.
2. **Fase 3 — Seguridad (CRÍTICO y ALTO):**
   - Eliminar `deploy.py` (rotar clave SSH) y corregir `deploy_eco.sh` / `fix_bot.sh`.
   - Crear `backend/src/config/env.ts` obligatorio sin fallbacks de `JWT_SECRET`/`MONGO_URL`.
   - Proteger `/api/bot/status` y `/api/server/status` con `authMiddleware`.
   - Mover comprobantes a `private_uploads/` servido solo autenticado, nombres UUID, validación de magia/MIME + `sharp` (y generación automática de `.webp`).
   - Recalcular `total` y `precioUnitario` en el servidor dentro de `POST /api/ordenes`, validar todas las entradas con Zod, sanitizar regex y agregar `sanitizeFilter`, CORS restringido, rate-limit global, error handler central y cookies/roles con logout.
   - Actualizar dependencias seguras (`npm audit fix`) y verificar con scripts de prueba automatizados (sin sesión → `401/403`, total manipulado → ignorado, path traversal → bloqueado, comprobante sin auth → `401/403`).
3. **Fase 4 — Estructura, duplicados y bugs de Admin:**
   - Extraer hooks/helpers duplicados (`jscpd` < 3% y 0 bloques > 10 líneas), modularizar `App.tsx`, `ProductDetail.tsx`, `Checkout.tsx`, `AdminProducts.tsx` y rutas de `backend` (`routes → controllers → services`).
   - Corregir `₡₡`, fuga `URL.createObjectURL`, persistencia al borrar imágenes sin subir nuevas, subida de `nosotros_file`, `res.ok` en Admin, índices/paginación/agregación en MongoDB y `ErrorBoundary`.
   - *(Opcional en paralelo cuando apruebes)*: integrar el **segundo video de grabado láser** en `#a-medida`, tabla de precios por mayor/tiempos de entrega en `ProductDetail`, filtros por ocasión y `JSON-LD`.
4. **Fase 5 — Verificación final:**
   - Re-ejecutar ESLint, `jscpd`, `madge`, `knip`, `npm audit`, escaneo de secretos, pruebas E2E de compra SINPE/transferencia y panel admin, y actualizar `README.md`.
