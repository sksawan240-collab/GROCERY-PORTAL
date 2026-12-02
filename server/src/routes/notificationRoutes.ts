import { Router, Request, Response } from 'express';
import { Notification } from '../models/Notification';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const notifications = await Notification.find({
      $or: [
        { user: req.user!._id },
        { user: null, targetRole: { $in: ['all', req.user!.role] } },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(30);

    const formatted = notifications.map((n) => ({
      ...n.toObject(),
      isRead: n.isReadBy.some((id) => String(id) === String(req.user!._id)),
    }));

    const unreadCount = formatted.filter((n) => !n.isRead).length;
    res.json({ success: true, notifications: formatted, unreadCount });
  })
);

router.put(
  '/read-all',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    await Notification.updateMany(
      {
        $or: [
          { user: req.user!._id },
          { user: null, targetRole: { $in: ['all', req.user!.role] } },
        ],
      },
      { $addToSet: { isReadBy: req.user!._id } }
    );
    res.json({ success: true, message: 'All notifications marked as read.' });
  })
);

export default router;
