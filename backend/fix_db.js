const mongoose = require('mongoose');
require('dotenv').config();
mongoose.connect(process.env.MONGO_URI).then(async () => {
  const db = mongoose.connection.db;
  const res = await db
    .collection('products')
    .updateOne({ id: '' }, { $set: { id: 'p_' + Date.now() } });
  console.log(res);
  process.exit(0);
});
