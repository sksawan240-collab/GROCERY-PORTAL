"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Ticket_1 = require("../models/Ticket");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const isStaff = req.user.role === 'admin' || req.user.role === 'store_manager';
    const filter = isStaff ? {} : { user: req.user._id };
    const tickets = await Ticket_1.Ticket.find(filter)
        .populate('user', 'name email role')
        .sort({ updatedAt: -1 });
    res.json({ success: true, tickets });
}));
router.post('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { subject, category = 'other', priority = 'medium', message } = req.body;
    if (!subject || !message) {
        throw new AppError_1.AppError('Subject and message are required.', 400);
    }
    const ticketNumber = `TKT-${Date.now().toString().slice(-6)}`;
    const ticket = await Ticket_1.Ticket.create({
        ticketNumber,
        user: req.user._id,
        subject: String(subject).trim(),
        category,
        priority,
        status: 'open',
        messages: [
            {
                sender: req.user._id,
                senderRole: req.user.role,
                senderName: req.user.name,
                message: String(message).trim(),
                createdAt: new Date(),
            },
        ],
    });
    const populated = await ticket.populate('user', 'name email role');
    res.status(201).json({ success: true, message: 'Support ticket created.', ticket: populated });
}));
router.post('/:id/messages', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
        throw new AppError_1.AppError('Message cannot be empty.', 400);
    }
    const ticket = await Ticket_1.Ticket.findById(req.params.id);
    if (!ticket)
        throw new AppError_1.AppError('Ticket not found.', 404);
    const isStaff = req.user.role === 'admin' || req.user.role === 'store_manager';
    if (!isStaff && String(ticket.user) !== String(req.user._id)) {
        throw new AppError_1.AppError('Not authorized to reply to this ticket.', 403);
    }
    ticket.messages.push({
        sender: req.user._id,
        senderRole: req.user.role,
        senderName: req.user.name,
        message: String(message).trim(),
        createdAt: new Date(),
    });
    if (isStaff && ticket.status === 'open') {
        ticket.status = 'in_progress';
    }
    await ticket.save();
    const populated = await ticket.populate('user', 'name email role');
    res.json({ success: true, ticket: populated });
}));
router.put('/:id/status', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { status, priority } = req.body;
    const ticket = await Ticket_1.Ticket.findById(req.params.id);
    if (!ticket)
        throw new AppError_1.AppError('Ticket not found.', 404);
    if (status)
        ticket.status = status;
    if (priority)
        ticket.priority = priority;
    await ticket.save();
    const populated = await ticket.populate('user', 'name email role');
    res.json({ success: true, ticket: populated });
}));
exports.default = router;
