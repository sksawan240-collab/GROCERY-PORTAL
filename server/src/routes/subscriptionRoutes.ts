import { Router, Request, Response } from 'express';
import { Subscription } from '../models/Subscription';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const subscriptions = await Subscription.find({ user: req.user!._id })
      .populate('items.product', 'name price unit images discountPercent')
      .sort({ createdAt: -1 });
    res.json({ success: true, subscriptions });
  })
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { items, frequency, nextDeliveryDate, deliverySlot, deliveryAddress } = req.body;
    if (!Array.isArray(items) || items.length === 0 || !deliveryAddress) {
      throw new AppError('Select at least one item and provide a delivery address.', 400);
    }

    const sub = await Subscription.create({
      user: req.user!._id,
      items,
      frequency: frequency || 'weekly',
      nextDeliveryDate: nextDeliveryDate ? new Date(nextDeliveryDate) : new Date(Date.now() + 7 * 86400000),
      deliverySlot: deliverySlot || 'Morning (8 AM - 11 AM)',
      deliveryAddress,
      status: 'active',
    });

    const populated = await sub.populate('items.product', 'name price unit images discountPercent');
    res.status(201).json({ success: true, message: 'Recurring eco subscription activated!', subscription: populated });
  })
);

router.put(
  '/:id',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const sub = await Subscription.findOne({ _id: req.params.id, user: req.user!._id });
    if (!sub) throw new AppError('Subscription not found.', 404);

    if (req.body.status) sub.status = req.body.status;
    if (req.body.frequency) sub.frequency = req.body.frequency;
    if (req.body.deliverySlot) sub.deliverySlot = req.body.deliverySlot;
    await sub.save();

    const populated = await sub.populate('items.product', 'name price unit images discountPercent');
    res.json({ success: true, subscription: populated });
  })
);

export default router;
