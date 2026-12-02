"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Notification_1 = require("../models/Notification");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const notifications = await Notification_1.Notification.find({
        $or: [
            { user: req.user._id },
            { user: null, targetRole: { $in: ['all', req.user.role] } },
        ],
    })
        .sort({ createdAt: -1 })
        .limit(30);
    const formatted = notifications.map((n) => ({
        ...n.toObject(),
        isRead: n.isReadBy.some((id) => String(id) === String(req.user._id)),
    }));
    const unreadCount = formatted.filter((n) => !n.isRead).length;
    res.json({ success: true, notifications: formatted, unreadCount });
}));
router.put('/read-all', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await Notification_1.Notification.updateMany({
        $or: [
            { user: req.user._id },
            { user: null, targetRole: { $in: ['all', req.user.role] } },
        ],
    }, { $addToSet: { isReadBy: req.user._id } });
    res.json({ success: true, message: 'All notifications marked as read.' });
}));
exports.default = router;
