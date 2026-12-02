"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Subscription_1 = require("../models/Subscription");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const subscriptions = await Subscription_1.Subscription.find({ user: req.user._id })
        .populate('items.product', 'name price unit images discountPercent')
        .sort({ createdAt: -1 });
    res.json({ success: true, subscriptions });
}));
router.post('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { items, frequency, nextDeliveryDate, deliverySlot, deliveryAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0 || !deliveryAddress) {
        throw new AppError_1.AppError('Select at least one item and provide a delivery address.', 400);
    }
    const sub = await Subscription_1.Subscription.create({
        user: req.user._id,
        items,
        frequency: frequency || 'weekly',
        nextDeliveryDate: nextDeliveryDate ? new Date(nextDeliveryDate) : new Date(Date.now() + 7 * 86400000),
        deliverySlot: deliverySlot || 'Morning (8 AM - 11 AM)',
        deliveryAddress,
        status: 'active',
    });
    const populated = await sub.populate('items.product', 'name price unit images discountPercent');
    res.status(201).json({ success: true, message: 'Recurring eco subscription activated!', subscription: populated });
}));
router.put('/:id', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const sub = await Subscription_1.Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!sub)
        throw new AppError_1.AppError('Subscription not found.', 404);
    if (req.body.status)
        sub.status = req.body.status;
    if (req.body.frequency)
        sub.frequency = req.body.frequency;
    if (req.body.deliverySlot)
        sub.deliverySlot = req.body.deliverySlot;
    await sub.save();
    const populated = await sub.populate('items.product', 'name price unit images discountPercent');
    res.json({ success: true, subscription: populated });
}));
exports.default = router;
