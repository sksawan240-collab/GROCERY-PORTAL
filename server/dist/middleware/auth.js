"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminOnly = exports.optionalAuth = exports.authenticate = void 0;
exports.authorize = authorize;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const User_1 = require("../models/User");
const AppError_1 = require("../utils/AppError");
const asyncHandler_1 = require("../utils/asyncHandler");
exports.authenticate = (0, asyncHandler_1.asyncHandler)(async (req, _res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
    if (!token) {
        throw new AppError_1.AppError('Authentication required. Please log in.', 401);
    }
    let decoded;
    try {
        decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
    }
    catch {
        throw new AppError_1.AppError('Invalid or expired session token. Please log in again.', 401);
    }
    const user = await User_1.User.findById(decoded.id);
    if (!user) {
        throw new AppError_1.AppError('User account no longer exists.', 401);
    }
    if (user.isBlocked || !user.isActive) {
        throw new AppError_1.AppError('Your account has been deactivated or blocked. Contact support.', 403);
    }
    req.user = user;
    next();
});
exports.optionalAuth = (0, asyncHandler_1.asyncHandler)(async (req, _res, next) => {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
    if (token) {
        try {
            const decoded = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
            const user = await User_1.User.findById(decoded.id);
            if (user && !user.isBlocked && user.isActive) {
                req.user = user;
            }
        }
        catch {
            // Ignore invalid token for optional auth
        }
    }
    next();
});
/**
 * Role guard with ADMIN inheriting all Store Manager and Customer permissions.
 */
function authorize(...allowedRoles) {
    return (req, _res, next) => {
        if (!req.user) {
            next(new AppError_1.AppError('Authentication required.', 401));
            return;
        }
        // Admin has ALL permissions of Store Manager and Customer, plus exclusive admin powers.
        if (req.user.role === 'admin') {
            next();
            return;
        }
        if (!allowedRoles.includes(req.user.role)) {
            next(new AppError_1.AppError(`Access denied. Role '${req.user.role}' is not permitted to perform this action.`, 403));
            return;
        }
        next();
    };
}
/**
 * Strict Admin-only guard (still identical since only 'admin' passes, kept explicit for clarity).
 */
exports.adminOnly = authorize('admin');
