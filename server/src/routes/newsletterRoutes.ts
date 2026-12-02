import { Router, Request, Response } from 'express';
import { Newsletter } from '../models/Newsletter';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

const router = Router();

router.post(
  '/subscribe',
  asyncHandler(async (req: Request, res: Response) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError('Please enter a valid email address.', 400);
    }

    const existing = await Newsletter.findOne({ email });
    if (existing) {
      if (!existing.isSubscribed) {
        existing.isSubscribed = true;
        await existing.save();
      }
      res.json({ success: true, message: 'You are subscribed to GreenCart eco updates!' });
      return;
    }

    await Newsletter.create({ email, isSubscribed: true });
    res.status(201).json({
      success: true,
      message: 'Welcome to the GreenCart Eco Dispatch! Check your inbox for fresh deals.',
    });
  })
);

router.get(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req: Request, res: Response) => {
    const subscribers = await Newsletter.find().sort({ subscribedAt: -1 });
    res.json({ success: true, subscribers });
  })
);

export default router;
