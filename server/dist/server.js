"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const http_1 = __importDefault(require("http"));
const app_1 = require("./app");
const env_1 = require("./config/env");
const db_1 = require("./config/db");
const seedService_1 = require("./services/seedService");
const socket_1 = require("./utils/socket");
async function bootstrap() {
    await (0, db_1.connectDB)();
    await (0, seedService_1.seedInitialData)();
    const server = http_1.default.createServer(app_1.app);
    (0, socket_1.initSocket)(server);
    server.listen(env_1.env.port, () => {
        console.log(`GreenCart server running on http://localhost:${env_1.env.port} (${env_1.env.nodeEnv})`);
    });
}
bootstrap().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
});
