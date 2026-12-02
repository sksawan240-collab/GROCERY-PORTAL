import { Router, Request, Response } from 'express';
import { User } from '../models/User';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { logAudit } from '../utils/audit';

const router = Router();

// Admin only: list customers (or all non-admin users)
router.get(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const { role } = req.query;
    const filter = role ? { role } : { role: 'customer' };
    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, users });
  })
);

// Block / unblock customer
router.put(
  '/:id/block',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found.', 404);
    if (user.role === 'admin') {
      throw new AppError('Cannot block an admin account.', 400);
    }

    user.isBlocked = req.body.isBlocked !== undefined ? Boolean(req.body.isBlocked) : !user.isBlocked;
    await user.save();

    await logAudit(req, user.isBlocked ? 'BLOCK_USER' : 'UNBLOCK_USER', 'User', String(user._id), {
      email: user.email,
    });

    res.json({
      success: true,
      message: user.isBlocked ? 'User blocked.' : 'User unblocked.',
      user,
    });
  })
);

// Delete customer
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found.', 404);
    if (user.role === 'admin') {
      throw new AppError('Cannot delete an admin account.', 400);
    }

    await user.deleteOne();
    await logAudit(req, 'DELETE_USER', 'User', String(req.params.id), { email: user.email });
    res.json({ success: true, message: 'User deleted successfully.' });
  })
);

export default router;
