"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logAudit = logAudit;
const AuditLog_1 = require("../models/AuditLog");
async function logAudit(req, action, resourceType, resourceId, details) {
    try {
        if (!req.user)
            return;
        await AuditLog_1.AuditLog.create({
            actor: req.user._id,
            actorName: req.user.name,
            actorRole: req.user.role,
            action,
            resourceType,
            resourceId,
            details,
            ipAddress: req.ip,
        });
    }
    catch (err) {
        console.error('Failed to write audit log:', err);
    }
}
