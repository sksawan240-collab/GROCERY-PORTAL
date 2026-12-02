"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Coupon_1 = require("../models/Coupon");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
router.get('/', auth_1.optionalAuth, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const isStaff = req.user && (req.user.role === 'admin' || req.user.role === 'store_manager');
    const filter = isStaff ? {} : { isActive: true, expiresAt: { $gt: new Date() } };
    const coupons = await Coupon_1.Coupon.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, coupons });
}));
router.post('/validate', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { code, orderAmount = 0 } = req.body;
    const coupon = await Coupon_1.Coupon.findOne({
        code: String(code || '').trim().toUpperCase(),
        isActive: true,
    });
    if (!coupon || coupon.expiresAt <= new Date() || coupon.usedCount >= coupon.usageLimit) {
        throw new AppError_1.AppError('Coupon is invalid or expired.', 400);
    }
    if (Number(orderAmount) < coupon.minOrderAmount) {
        throw new AppError_1.AppError(`Minimum order of ${coupon.minOrderAmount} required.`, 400);
    }
    res.json({ success: true, coupon });
}));
router.post('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, usageLimit, expiresAt, isFlashSale, } = req.body;
    if (!code || !discountValue || !expiresAt) {
        throw new AppError_1.AppError('Code, discount value, and expiry date are required.', 400);
    }
    const coupon = await Coupon_1.Coupon.create({
        code: String(code).trim().toUpperCase(),
        description: description || '',
        discountType: discountType || 'percentage',
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : undefined,
        usageLimit: Number(usageLimit) || 100,
        expiresAt: new Date(expiresAt),
        isFlashSale: Boolean(isFlashSale),
        isActive: true,
    });
    await (0, audit_1.logAudit)(req, 'CREATE_COUPON', 'Coupon', String(coupon._id), { code: coupon.code });
    res.status(201).json({ success: true, message: 'Coupon created.', coupon });
}));
router.put('/:id', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const coupon = await Coupon_1.Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!coupon)
        throw new AppError_1.AppError('Coupon not found.', 404);
    await (0, audit_1.logAudit)(req, 'UPDATE_COUPON', 'Coupon', String(coupon._id), { code: coupon.code });
    res.json({ success: true, coupon });
}));
router.delete('/:id', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const coupon = await Coupon_1.Coupon.findByIdAndDelete(req.params.id);
    if (!coupon)
        throw new AppError_1.AppError('Coupon not found.', 404);
    await (0, audit_1.logAudit)(req, 'DELETE_COUPON', 'Coupon', String(req.params.id), { code: coupon.code });
    res.json({ success: true, message: 'Coupon deleted.' });
}));
exports.default = router;
