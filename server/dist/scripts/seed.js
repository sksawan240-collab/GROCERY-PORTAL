"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("../config/db");
const seedService_1 = require("../services/seedService");
const mongoose_1 = __importDefault(require("mongoose"));
async function run() {
    try {
        await (0, db_1.connectDB)();
        await (0, seedService_1.seedInitialData)();
        console.log('Seed script completed successfully.');
    }
    catch (err) {
        console.error('Seed script failed:', err);
        process.exitCode = 1;
    }
    finally {
        await mongoose_1.default.disconnect();
    }
}
run();
