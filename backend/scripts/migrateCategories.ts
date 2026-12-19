import mongoose from 'mongoose';
import { ProductModel, CategoryModel } from '../models';
import * as dotenv from 'dotenv';
import path from 'path';

// Load env vars
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const CATEGORY_MAPPINGS: Record<string, string> = {
  'cajón para verduras': 'Cajas para Verduras',
  'cajas para verduras': 'Cajas para Verduras',
  'caja para verdura': 'Cajas para Verduras',
  'caja tomatera': 'Cajas para Verduras',

  'caja decorativa': 'Cajas Decorativas',
  'cajas decorativas': 'Cajas Decorativas',

  mueble: 'Muebles',
  muebles: 'Muebles',

  cocina: 'Cocina',
  'artículos de cocina': 'Cocina',
};

const OFFICIAL_CATEGORIES = ['Muebles', 'Cajas Decorativas', 'Cajas para Verduras', 'Cocina'];

async function migrateCategories() {
  try {
    console.log('Iniciando migración de categorías...');
    const mongoUrl = process.env.MONGO_URL;
    if (!mongoUrl) {
      throw new Error('MONGO_URL es obligatoria en las variables de entorno.');
    }
    await mongoose.connect(mongoUrl);
    console.log('Conectado a MongoDB');

    // 1. Crear categorías oficiales si no existen
    for (const catName of OFFICIAL_CATEGORIES) {
      const exists = await CategoryModel.findOne({ nombre: catName });
      if (!exists) {
        await CategoryModel.create({ nombre: catName });
        console.log(`Categoría creada: ${catName}`);
      }
    }

    // 2. Normalizar productos existentes
    const productos = await ProductModel.find({});
    console.log(`Se encontraron ${productos.length} productos para revisar.`);

    let actualizados = 0;

    for (const prod of productos) {
      const catOriginal = prod.categoria || '';
      const catMinuscula = catOriginal.trim().toLowerCase();

      let catNueva = catOriginal;

      // Buscar en el mapeo
      if (CATEGORY_MAPPINGS[catMinuscula]) {
        catNueva = CATEGORY_MAPPINGS[catMinuscula];
      } else {
        // Si no está en el mapeo, intentar capitalizar y añadirla a la lista de oficiales si no existe
        catNueva = catOriginal.charAt(0).toUpperCase() + catOriginal.slice(1).toLowerCase();
        const exists = await CategoryModel.findOne({ nombre: catNueva });
        if (!exists) {
          await CategoryModel.create({ nombre: catNueva });
          console.log(`Nueva categoría detectada y agregada a oficiales: ${catNueva}`);
        }
      }

      // Actualizar solo si cambió
      if (catNueva !== catOriginal) {
        prod.categoria = catNueva;
        await prod.save();
        console.log(`Actualizado [${prod.nombre}]: ${catOriginal} -> ${catNueva}`);
        actualizados++;
      }
    }

    console.log(`Migración completada. ${actualizados} productos actualizados.`);
  } catch (error) {
    console.error('Error durante la migración:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Desconectado de MongoDB');
    process.exit(0);
  }
}

migrateCategories();
