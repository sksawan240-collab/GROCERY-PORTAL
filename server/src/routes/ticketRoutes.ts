import { Router, Request, Response } from 'express';
import { Ticket } from '../models/Ticket';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const isStaff = req.user!.role === 'admin' || req.user!.role === 'store_manager';
    const filter = isStaff ? {} : { user: req.user!._id };
    const tickets = await Ticket.find(filter)
      .populate('user', 'name email role')
      .sort({ updatedAt: -1 });
    res.json({ success: true, tickets });
  })
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { subject, category = 'other', priority = 'medium', message } = req.body;
    if (!subject || !message) {
      throw new AppError('Subject and message are required.', 400);
    }

    const ticketNumber = `TKT-${Date.now().toString().slice(-6)}`;
    const ticket = await Ticket.create({
      ticketNumber,
      user: req.user!._id,
      subject: String(subject).trim(),
      category,
      priority,
      status: 'open',
      messages: [
        {
          sender: req.user!._id,
          senderRole: req.user!.role,
          senderName: req.user!.name,
          message: String(message).trim(),
          createdAt: new Date(),
        },
      ],
    });

    const populated = await ticket.populate('user', 'name email role');
    res.status(201).json({ success: true, message: 'Support ticket created.', ticket: populated });
  })
);

router.post(
  '/:id/messages',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      throw new AppError('Message cannot be empty.', 400);
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) throw new AppError('Ticket not found.', 404);

    const isStaff = req.user!.role === 'admin' || req.user!.role === 'store_manager';
    if (!isStaff && String(ticket.user) !== String(req.user!._id)) {
      throw new AppError('Not authorized to reply to this ticket.', 403);
    }

    ticket.messages.push({
      sender: req.user!._id,
      senderRole: req.user!.role,
      senderName: req.user!.name,
      message: String(message).trim(),
      createdAt: new Date(),
    });

    if (isStaff && ticket.status === 'open') {
      ticket.status = 'in_progress';
    }

    await ticket.save();
    const populated = await ticket.populate('user', 'name email role');
    res.json({ success: true, ticket: populated });
  })
);

router.put(
  '/:id/status',
  authenticate,
  authorize('store_manager'),
  asyncHandler(async (req: Request, res: Response) => {
    const { status, priority } = req.body;
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) throw new AppError('Ticket not found.', 404);

    if (status) ticket.status = status;
    if (priority) ticket.priority = priority;
    await ticket.save();

    const populated = await ticket.populate('user', 'name email role');
    res.json({ success: true, ticket: populated });
  })
);

export default router;
