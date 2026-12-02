"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Newsletter_1 = require("../models/Newsletter");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const router = (0, express_1.Router)();
router.post('/subscribe', (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new AppError_1.AppError('Please enter a valid email address.', 400);
    }
    const existing = await Newsletter_1.Newsletter.findOne({ email });
    if (existing) {
        if (!existing.isSubscribed) {
            existing.isSubscribed = true;
            await existing.save();
        }
        res.json({ success: true, message: 'You are subscribed to GreenCart eco updates!' });
        return;
    }
    await Newsletter_1.Newsletter.create({ email, isSubscribed: true });
    res.status(201).json({
        success: true,
        message: 'Welcome to the GreenCart Eco Dispatch! Check your inbox for fresh deals.',
    });
}));
router.get('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const subscribers = await Newsletter_1.Newsletter.find().sort({ subscribedAt: -1 });
    res.json({ success: true, subscribers });
}));
exports.default = router;
