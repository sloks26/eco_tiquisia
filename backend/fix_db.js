/* eslint-disable @typescript-eslint/no-require-imports */
const mongoose = require('mongoose');
require('dotenv').config();

if (!process.env.MONGO_URL) {
  console.error('MONGO_URL es obligatoria en .env');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URL).then(async () => {
  const db = mongoose.connection.db;
  const res = await db
    .collection('products')
    .updateOne({ id: '' }, { $set: { id: 'p_' + Date.now() } });
  console.log(res);
  process.exit(0);
});
