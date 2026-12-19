import assert from 'assert';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import os from 'os';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'eco-sec-test-'));
const uploadsDir = path.join(tempRoot, 'uploads');
const privateDir = path.join(tempRoot, 'private_comprobantes');
fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(privateDir, { recursive: true });

const legacyReceiptPath = path.join(uploadsDir, 'comprobante_legacy.jpg');
fs.writeFileSync(legacyReceiptPath, Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]));

const testJwtSecret = crypto.randomBytes(48).toString('hex');
const testAdminPass = crypto.randomBytes(18).toString('hex');
const testMongoUrl = process.env.TEST_MONGO_URL;

if (!testMongoUrl) {
  console.error('TEST_MONGO_URL es requerida para ejecutar verifySecurity.ts');
  process.exit(1);
}

process.env.NODE_ENV = 'test';
process.env.MONGO_URL = testMongoUrl;
process.env.JWT_SECRET = testJwtSecret;
process.env.ENABLE_BOT = 'false';
process.env.UPLOADS_DIR = uploadsDir;
process.env.PRIVATE_UPLOADS_DIR = privateDir;
process.env.CORS_ORIGINS = 'https://ecotiquiciademo.vercel.app';

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

async function run() {
  const { createApp } = await import('../server');
  const { AdminUserModel, ProductModel, AdminAuditLogModel } = await import('../models');
  const { connectDb } = await import('../config/db');
  await connectDb();

  await AdminUserModel.deleteMany({});
  await ProductModel.deleteMany({});
  await AdminAuditLogModel.deleteMany({});

  const hash = await bcrypt.hash(testAdminPass, 10);
  await AdminUserModel.create({ email: 'admin@test.local', passwordHash: hash });
  await ProductModel.create({
    id: 'prod_sec_1',
    nombre: 'Caja de Prueba',
    categoria: 'Cajas Decorativas',
    precio: '12500',
    precioPorMayor: '10000',
    descripcion: 'Producto de prueba para verificación de seguridad.',
  });

  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No address');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const results: string[] = [];
  const check = (name: string) => results.push(`PASS: ${name}`);

  try {
    // 1. Endpoints sensibles sin auth -> 401
    for (const ep of [
      '/api/bot/status',
      '/api/server/status',
      '/api/ordenes',
      '/api/config/metricas',
      '/api/ordenes/ord_1/comprobante',
      '/api/auth/me',
    ]) {
      const r = await fetch(`${baseUrl}${ep}`);
      assert.strictEqual(
        r.status,
        401,
        `${ep} debería responder 401 sin token, recibió ${r.status}`
      );
    }
    check('Endpoints privados rechazan acceso sin sesión (401)');

    // 2. X-Powered-By oculto y CSP presente
    const headRes = await fetch(`${baseUrl}/api/productos`);
    assert.strictEqual(headRes.headers.get('x-powered-by'), null, 'X-Powered-By no debe exponerse');
    assert.ok(headRes.headers.get('content-security-policy'), 'Debe incluir CSP');
    check('Cabeceras HTTP seguras (sin X-Powered-By, con CSP)');

    // 3. Acceso público a comprobantes heredados en /uploads -> 403
    const legacyRes = await fetch(`${baseUrl}/uploads/comprobante_legacy.jpg`);
    assert.strictEqual(legacyRes.status, 403, 'comprobante heredado debe devolver 403');
    check('Bloqueo de comprobantes heredados en /uploads (403)');

    // 4. Token falsificado con secreto distinto -> 403
    const forgedToken = jwt.sign(
      { id: 'fake', email: 'a@b.com', role: 'admin', jti: 'fake-jti' },
      'wrong_secret_for_testing_only_1234567890'
    );
    const forgedRes = await fetch(`${baseUrl}/api/ordenes`, {
      headers: { Authorization: `Bearer ${forgedToken}` },
    });
    assert.strictEqual(forgedRes.status, 403, 'Token falsificado debe devolver 403');
    check('Token JWT falsificado rechazado (403)');

    // 5. Token válido sin role admin -> 403
    const nonAdminToken = jwt.sign(
      { id: 'u1', email: 'user@test.local', role: 'user', jti: crypto.randomUUID() },
      testJwtSecret
    );
    const nonAdminRes = await fetch(`${baseUrl}/api/ordenes`, {
      headers: { Authorization: `Bearer ${nonAdminToken}` },
    });
    assert.strictEqual(nonAdminRes.status, 403, 'Token sin rol admin debe devolver 403');
    check('Token sin rol admin rechazado (403)');

    // 6. Login con tipo no string (NoSQL / Type confusion) -> 400
    const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: { $ne: '' }, password: 'abc' }),
    });
    assert.strictEqual(badLoginRes.status, 400, 'usuario no-string debe devolver 400');
    check('Login rechaza tipos inválidos / operadores NoSQL (400)');

    // 7. Login válido de admin
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario: 'admin@test.local', password: testAdminPass }),
    });
    assert.strictEqual(loginRes.status, 200, 'Login admin válido debe devolver 200');
    const { token: adminToken } = (await loginRes.json()) as { token: string };
    assert.ok(adminToken, 'Debe retornar token');
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(meRes.status, 200, '/api/auth/me debe responder 200');
    check('Login válido + /api/auth/me operativos (200)');

    // 8. Manipulación de total y estado en POST /api/ordenes -> ignorados por servidor
    const orderRes = await fetch(`${baseUrl}/api/ordenes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cliente: {
          nombre: 'Cliente Prueba',
          telefono: '88889999',
          direccion: 'San José, Costa Rica',
        },
        productos: [{ id: 'prod_sec_1', cantidad: 6, precioUnitario: 1 }],
        total: 1,
        estado: 'Confirmado',
      }),
    });
    assert.strictEqual(orderRes.status, 201, 'Orden válida debe responder 201');
    const order = (await orderRes.json()) as {
      id: string;
      total: number;
      estado: string;
      receiptUploadToken: string;
    };
    assert.strictEqual(
      order.total,
      60000,
      `Total esperado 60000 (mayor >=6), recibió ${order.total}`
    );
    assert.strictEqual(
      order.estado,
      'Pendiente de confirmación',
      'Estado debe forzarse a Pendiente'
    );
    assert.ok(order.receiptUploadToken, 'Debe retornar receiptUploadToken una sola vez');
    check('Total y estado recalculados/forzados en servidor (₡60 000, Pendiente)');

    // 9. Subida de comprobante sin receipt token -> 403
    const formNoToken = new FormData();
    formNoToken.append('comprobante', new Blob([VALID_PNG_BYTES], { type: 'image/png' }), 'ok.png');
    const noTokRes = await fetch(`${baseUrl}/api/ordenes/${order.id}/comprobante`, {
      method: 'POST',
      body: formNoToken,
    });
    assert.strictEqual(noTokRes.status, 403, 'Comprobante sin token debe responder 403');
    check('Subida de comprobante sin token rechazada (403)');

    // 10. Archivo falso (.jpg con HTML) rechazado por magic bytes -> 400
    const formFake = new FormData();
    formFake.append(
      'comprobante',
      new Blob(['<html><script>alert(1)</script></html>'], { type: 'image/jpeg' }),
      'evil.jpg'
    );
    const fakeRes = await fetch(`${baseUrl}/api/ordenes/${order.id}/comprobante`, {
      method: 'POST',
      headers: { 'x-receipt-token': order.receiptUploadToken },
      body: formFake,
    });
    assert.strictEqual(
      fakeRes.status,
      400,
      'Archivo falso debe ser rechazado por magic bytes (400)'
    );
    check('Archivo HTML renombrado a .jpg rechazado por magic bytes (400)');

    // 11. Path traversal en :id -> 400
    const traversalRes = await fetch(`${baseUrl}/api/productos/..%2F..%2Fetc%2Fpasswd`);
    assert.strictEqual(traversalRes.status, 400, 'Path traversal en :id debe devolver 400');
    check('Path traversal en parámetro :id rechazado (400)');

    // 12. Comprobante válido con token -> privado y accesible solo por admin
    const formValid = new FormData();
    formValid.append(
      'comprobante',
      new Blob([VALID_PNG_BYTES], { type: 'image/png' }),
      'recibo.png'
    );
    const validRes = await fetch(`${baseUrl}/api/ordenes/${order.id}/comprobante`, {
      method: 'POST',
      headers: { 'x-receipt-token': order.receiptUploadToken },
      body: formValid,
    });
    assert.strictEqual(validRes.status, 200, 'Comprobante válido debe devolver 200');
    const privateFiles = fs.readdirSync(privateDir);
    assert.strictEqual(
      privateFiles.length,
      1,
      'Debe haber exactamente 1 archivo en carpeta privada'
    );
    assert.strictEqual(
      fs.readdirSync(uploadsDir).filter((f) => f !== 'comprobante_legacy.jpg').length,
      0,
      'El comprobante NO debe guardarse en /uploads público'
    );
    const adminReceiptRes = await fetch(`${baseUrl}/api/ordenes/${order.id}/comprobante`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminReceiptRes.status, 200, 'Admin debe poder leer el comprobante privado');
    // Intento de sobrescritura posterior -> 409
    const overwriteForm = new FormData();
    overwriteForm.append(
      'comprobante',
      new Blob([VALID_PNG_BYTES], { type: 'image/png' }),
      'r2.png'
    );
    const overwriteRes = await fetch(`${baseUrl}/api/ordenes/${order.id}/comprobante`, {
      method: 'POST',
      headers: { 'x-receipt-token': order.receiptUploadToken },
      body: overwriteForm,
    });
    assert.strictEqual(overwriteRes.status, 409, 'Sobrescribir comprobante debe responder 409');
    check('Comprobante guardado en carpeta privada, protegido y no sobrescribible (409)');

    // 13. Regex metacharacters en categorías no rompen búsqueda
    const catRes = await fetch(`${baseUrl}/api/categorias`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ nombre: 'Cajas (Especiales) [2026]' }),
    });
    assert.strictEqual(catRes.status, 201, 'Categoría con metacaracteres debe crearse (201)');
    check('Metacaracteres regex escapados en /api/categorias (201)');

    // 14. Logout revoca JWT (jti) en servidor -> 403
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(logoutRes.status, 200, 'Logout debe responder 200');
    const afterLogoutRes = await fetch(`${baseUrl}/api/ordenes`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(afterLogoutRes.status, 403, 'Token revocado debe devolver 403');
    check('Logout invalida el JWT en el servidor (403)');

    // 15. Bitácora administrativa registrada
    const auditCount = await AdminAuditLogModel.countDocuments({});
    assert.ok(auditCount >= 3, 'Debe registrar acciones admin en audit log');
    check(`Bitácora administrativa registró ${auditCount} eventos`);

    console.log(results.join('\n'));
  } finally {
    server.close();
    await mongoose.disconnect();
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('SECURITY VERIFICATION FAILED:', err);
  fs.rmSync(tempRoot, { recursive: true, force: true });
  process.exit(1);
});
