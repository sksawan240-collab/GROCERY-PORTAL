"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDB = connectDB;
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("./env");
async function connectDB() {
    if (!env_1.env.mongoUri) {
        throw new Error('MONGODB_URI is not defined in environment variables. Please configure server/.env with a valid MongoDB Atlas or MongoDB connection string.');
    }
    mongoose_1.default.set('strictQuery', true);
    await mongoose_1.default.connect(env_1.env.mongoUri, {
        autoIndex: true,
    });
    console.log(`MongoDB connected: ${mongoose_1.default.connection.host}`);
}
