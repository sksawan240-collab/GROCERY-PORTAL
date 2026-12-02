"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const mongoose_1 = __importDefault(require("mongoose"));
const AppError_1 = require("../utils/AppError");
const env_1 = require("../config/env");
function errorHandler(err, _req, res, _next) {
    let statusCode = err instanceof AppError_1.AppError ? err.statusCode : 500;
    let message = err.message || 'Internal server error';
    // Mongoose duplicate key error
    if (err.code === 11000) {
        statusCode = 409;
        const keyVal = err.keyValue;
        const field = keyVal ? Object.keys(keyVal).join(', ') : 'field';
        message = `Duplicate value for ${field}. Please use a different value.`;
    }
    // Mongoose cast error (invalid ObjectId)
    if (err instanceof mongoose_1.default.Error.CastError) {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    }
    // Mongoose validation error
    if (err instanceof mongoose_1.default.Error.ValidationError) {
        statusCode = 400;
        message = Object.values(err.errors)
            .map((e) => e.message)
            .join('; ');
    }
    if (env_1.env.nodeEnv === 'development' && statusCode === 500) {
        console.error('Unhandled Error:', err);
    }
    res.status(statusCode).json({
        success: false,
        message,
        ...(env_1.env.nodeEnv === 'development' && statusCode === 500 ? { stack: err.stack } : {}),
    });
}
