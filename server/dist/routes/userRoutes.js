"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const User_1 = require("../models/User");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
// Admin only: list customers (or all non-admin users)
router.get('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { role } = req.query;
    const filter = role ? { role } : { role: 'customer' };
    const users = await User_1.User.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, users });
}));
// Block / unblock customer
router.put('/:id/block', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_1.User.findById(req.params.id);
    if (!user)
        throw new AppError_1.AppError('User not found.', 404);
    if (user.role === 'admin') {
        throw new AppError_1.AppError('Cannot block an admin account.', 400);
    }
    user.isBlocked = req.body.isBlocked !== undefined ? Boolean(req.body.isBlocked) : !user.isBlocked;
    await user.save();
    await (0, audit_1.logAudit)(req, user.isBlocked ? 'BLOCK_USER' : 'UNBLOCK_USER', 'User', String(user._id), {
        email: user.email,
    });
    res.json({
        success: true,
        message: user.isBlocked ? 'User blocked.' : 'User unblocked.',
        user,
    });
}));
// Delete customer
router.delete('/:id', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const user = await User_1.User.findById(req.params.id);
    if (!user)
        throw new AppError_1.AppError('User not found.', 404);
    if (user.role === 'admin') {
        throw new AppError_1.AppError('Cannot delete an admin account.', 400);
    }
    await user.deleteOne();
    await (0, audit_1.logAudit)(req, 'DELETE_USER', 'User', String(req.params.id), { email: user.email });
    res.json({ success: true, message: 'User deleted successfully.' });
}));
exports.default = router;
