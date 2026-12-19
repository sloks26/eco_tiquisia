import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ProductModel, OrderModel, SiteConfigModel, AdminUserModel } from './models';
import { readConfig } from './config/configManager';

async function migrate() {
  if (!process.env.MONGO_URL) {
    console.error('No MONGO_URL set.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URL);
  console.log('Connected to MongoDB');

  const cfg = readConfig();

  // Create admin user (requiere credenciales explícitas por entorno)
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPass = process.env.ADMIN_PASSWORD || '';
  if (!adminEmail || adminPass.length < 12) {
    console.error('ADMIN_EMAIL y ADMIN_PASSWORD (>= 12 caracteres) son obligatorios.');
    process.exit(1);
  }
  const passwordHash = await bcrypt.hash(adminPass, 12);

  await AdminUserModel.deleteMany({});
  await AdminUserModel.create({ email: adminEmail, passwordHash });
  console.log('Admin user migrated');

  // Migrate SiteConfig
  await SiteConfigModel.deleteMany({});
  await SiteConfigModel.create({
    nombre_negocio: cfg.nombre_negocio,
    hero_file: cfg.hero_file || undefined,
    nosotros_file: cfg.nosotros_file || undefined,
    textos: cfg.textos,
    horarios: cfg.horarios,
  });
  console.log('SiteConfig migrated');

  // Migrate Products
  await ProductModel.deleteMany({});
  if (cfg.productos && cfg.productos.length > 0) {
    await ProductModel.insertMany(cfg.productos);
  }
  console.log('Products migrated');

  // Migrate Orders
  await OrderModel.deleteMany({});
  if (cfg.ordenes && cfg.ordenes.length > 0) {
    await OrderModel.insertMany(cfg.ordenes);
  }
  console.log('Orders migrated');

  console.log('Migration Complete!');
  process.exit(0);
}

migrate().catch(console.error);
