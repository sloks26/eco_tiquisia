"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const mongoose_1 = __importDefault(require("mongoose"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const models_1 = require("./models");
const configManager_1 = require("./config/configManager");
async function migrate() {
    if (!process.env.MONGO_URL) {
        console.error('No MONGO_URL set.');
        process.exit(1);
    }
    await mongoose_1.default.connect(process.env.MONGO_URL);
    console.log('Connected to MongoDB');
    const cfg = (0, configManager_1.readConfig)();
    // Create admin user
    const adminEmail = Object.keys(cfg.passwords)[0] || 'admin@ecotiquisia.com';
    const adminPass = cfg.passwords[adminEmail] || '2026';
    const passwordHash = await bcryptjs_1.default.hash(adminPass, 10);
    await models_1.AdminUserModel.deleteMany({});
    await models_1.AdminUserModel.create({ email: adminEmail, passwordHash });
    console.log('Admin user migrated');
    // Migrate SiteConfig
    await models_1.SiteConfigModel.deleteMany({});
    await models_1.SiteConfigModel.create({
        nombre_negocio: cfg.nombre_negocio,
        hero_file: cfg.hero_file || undefined,
        nosotros_file: cfg.nosotros_file || undefined,
        textos: cfg.textos,
        horarios: cfg.horarios
    });
    console.log('SiteConfig migrated');
    // Migrate Products
    await models_1.ProductModel.deleteMany({});
    if (cfg.productos && cfg.productos.length > 0) {
        await models_1.ProductModel.insertMany(cfg.productos);
    }
    console.log('Products migrated');
    // Migrate Orders
    await models_1.OrderModel.deleteMany({});
    if (cfg.ordenes && cfg.ordenes.length > 0) {
        await models_1.OrderModel.insertMany(cfg.ordenes);
    }
    console.log('Orders migrated');
    console.log('Migration Complete!');
    process.exit(0);
}
migrate().catch(console.error);
