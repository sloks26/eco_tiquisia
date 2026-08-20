"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = require("dotenv");
const models_1 = require("./models");
(0, dotenv_1.config)();
async function update() {
    await mongoose_1.default.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/eco_tiquisia');
    await models_1.ConfigModel.findOneAndUpdate({}, { hero_file: '/uploads/hero_female.png' }, { upsert: true });
    console.log("Updated config");
    process.exit(0);
}
update();
