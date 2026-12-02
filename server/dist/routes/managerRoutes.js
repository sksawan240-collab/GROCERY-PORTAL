"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const User_1 = require("../models/User");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
// Admin only: list all store managers
router.get('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const managers = await User_1.User.find({ role: 'store_manager' }).sort({ createdAt: -1 });
    res.json({ success: true, managers });
}));
// Admin only: create a new store manager
router.post('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password || String(password).length < 6) {
        throw new AppError_1.AppError('Name, email, and password (min 6 chars) are required.', 400);
    }
    const existing = await User_1.User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
        throw new AppError_1.AppError('An account with this email already exists.', 409);
    }
    const manager = await User_1.User.create({
        name: String(name).trim(),
        email: String(email).toLowerCase().trim(),
        phone: phone ? String(phone).trim() : '',
        password: String(password),
        role: 'store_manager',
        isActive: true,
        isBlocked: false,
    });
    await (0, audit_1.logAudit)(req, 'CREATE_STORE_MANAGER', 'User', String(manager._id), {
        email: manager.email,
        name: manager.name,
    });
    res.status(201).json({
        success: true,
        message: 'Store Manager created successfully.',
        manager: {
            _id: manager._id,
            name: manager.name,
            email: manager.email,
            phone: manager.phone,
            role: manager.role,
            isActive: manager.isActive,
            createdAt: manager.createdAt,
        },
    });
}));
// Admin only: edit or activate/deactivate store manager
router.put('/:id', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const manager = await User_1.User.findOne({ _id: req.params.id, role: 'store_manager' });
    if (!manager)
        throw new AppError_1.AppError('Store Manager not found.', 404);
    const { name, phone, isActive, password } = req.body;
    if (name)
        manager.name = String(name).trim();
    if (phone !== undefined)
        manager.phone = String(phone).trim();
    if (isActive !== undefined)
        manager.isActive = Boolean(isActive);
    if (password && String(password).length >= 6)
        manager.password = String(password);
    await manager.save();
    await (0, audit_1.logAudit)(req, 'UPDATE_STORE_MANAGER', 'User', String(manager._id), {
        email: manager.email,
        isActive: manager.isActive,
    });
    res.json({ success: true, message: 'Store Manager updated.', manager });
}));
router.delete('/:id', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const manager = await User_1.User.findOneAndDelete({ _id: req.params.id, role: 'store_manager' });
    if (!manager)
        throw new AppError_1.AppError('Store Manager not found.', 404);
    await (0, audit_1.logAudit)(req, 'DELETE_STORE_MANAGER', 'User', String(req.params.id), {
        email: manager.email,
    });
    res.json({ success: true, message: 'Store Manager removed.' });
}));
exports.default = router;
