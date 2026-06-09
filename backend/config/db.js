const mongoose = require('mongoose');

if (process.env.MONGO_URL) {
  mongoose.connect(process.env.MONGO_URL)
    .then(() => console.log('✅ Conectado a MongoDB para IA Bot'))
    .catch(err => console.error('❌ Error conectando a MongoDB', err));
}

const ClienteSchema = new mongoose.Schema({
  telefono: String,
  nombre: String,
  sede: String,
  fechaRegistro: { type: Date, default: Date.now }
});
const Cliente = mongoose.model('Cliente', ClienteSchema);

module.exports = { Cliente };
