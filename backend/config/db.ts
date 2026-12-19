import mongoose from 'mongoose';
import { env } from './env';

mongoose.set('sanitizeFilter', true);

export const connectDb = async (): Promise<void> => {
  try {
    await mongoose.connect(env.MONGO_URL);
    console.log('✅ Conectado a MongoDB');
  } catch (err) {
    console.error('❌ Error conectando a MongoDB:', err instanceof Error ? err.message : err);
    process.exit(1);
  }
};

void connectDb();
