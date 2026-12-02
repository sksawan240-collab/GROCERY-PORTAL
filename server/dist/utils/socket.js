"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.initSocket = initSocket;
exports.emitEvent = emitEvent;
const socket_io_1 = require("socket.io");
const env_1 = require("../config/env");
let io = null;
function initSocket(server) {
    io = new socket_io_1.Server(server, {
        cors: {
            origin: [env_1.env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
            credentials: true,
        },
    });
    io.on('connection', (socket) => {
        socket.on('join:user', (userId) => {
            if (userId)
                socket.join(`user:${userId}`);
        });
        socket.on('join:role', (role) => {
            if (role)
                socket.join(`role:${role}`);
        });
    });
    return io;
}
function emitEvent(event, payload, room) {
    if (!io)
        return;
    if (room) {
        io.to(room).emit(event, payload);
    }
    else {
        io.emit(event, payload);
    }
}
