"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const StoreSettings_1 = require("../models/StoreSettings");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
router.get('/', (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    let settings = await StoreSettings_1.StoreSettings.findOne({ key: 'default' });
    if (!settings) {
        settings = await StoreSettings_1.StoreSettings.create({ key: 'default' });
    }
    res.json({ success: true, settings });
}));
router.put('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const settings = await StoreSettings_1.StoreSettings.findOneAndUpdate({ key: 'default' }, { $set: req.body }, { new: true, upsert: true });
    await (0, audit_1.logAudit)(req, 'UPDATE_STORE_SETTINGS', 'StoreSettings', String(settings._id));
    res.json({ success: true, message: 'Store settings updated.', settings });
}));
exports.default = router;
