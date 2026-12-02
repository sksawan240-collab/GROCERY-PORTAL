import { Router, Request, Response } from 'express';
import { User } from '../models/User';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { logAudit } from '../utils/audit';

const router = Router();

// Admin only: list all store managers
router.get(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (_req: Request, res: Response) => {
    const managers = await User.find({ role: 'store_manager' }).sort({ createdAt: -1 });
    res.json({ success: true, managers });
  })
);

// Admin only: create a new store manager
router.post(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !password || String(password).length < 6) {
      throw new AppError('Name, email, and password (min 6 chars) are required.', 400);
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const manager = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      phone: phone ? String(phone).trim() : '',
      password: String(password),
      role: 'store_manager',
      isActive: true,
      isBlocked: false,
    });

    await logAudit(req, 'CREATE_STORE_MANAGER', 'User', String(manager._id), {
      email: manager.email,
      name: manager.name,
    });

    res.status(201).json({
      success: true,
      message: 'Store Manager created successfully.',
      manager: {
        _id: manager._id,
        name: manager.name,
        email: manager.email,
        phone: manager.phone,
        role: manager.role,
        isActive: manager.isActive,
        createdAt: manager.createdAt,
      },
    });
  })
);

// Admin only: edit or activate/deactivate store manager
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const manager = await User.findOne({ _id: req.params.id, role: 'store_manager' });
    if (!manager) throw new AppError('Store Manager not found.', 404);

    const { name, phone, isActive, password } = req.body;
    if (name) manager.name = String(name).trim();
    if (phone !== undefined) manager.phone = String(phone).trim();
    if (isActive !== undefined) manager.isActive = Boolean(isActive);
    if (password && String(password).length >= 6) manager.password = String(password);

    await manager.save();
    await logAudit(req, 'UPDATE_STORE_MANAGER', 'User', String(manager._id), {
      email: manager.email,
      isActive: manager.isActive,
    });

    res.json({ success: true, message: 'Store Manager updated.', manager });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const manager = await User.findOneAndDelete({ _id: req.params.id, role: 'store_manager' });
    if (!manager) throw new AppError('Store Manager not found.', 404);

    await logAudit(req, 'DELETE_STORE_MANAGER', 'User', String(req.params.id), {
      email: manager.email,
    });

    res.json({ success: true, message: 'Store Manager removed.' });
  })
);

export default router;
