"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Cliente = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
if (process.env.MONGO_URL) {
    mongoose_1.default.connect(process.env.MONGO_URL)
        .then(() => console.log('✅ Conectado a MongoDB para IA Bot'))
        .catch(err => console.error('❌ Error conectando a MongoDB', err));
}
const ClienteSchema = new mongoose_1.default.Schema({
    telefono: String,
    nombre: String,
    sede: String,
    fechaRegistro: { type: Date, default: Date.now }
});
exports.Cliente = mongoose_1.default.model('Cliente', ClienteSchema);
