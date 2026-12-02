import { Router, Request, Response } from 'express';
import { Coupon } from '../models/Coupon';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { logAudit } from '../utils/audit';

const router = Router();

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const isStaff = req.user && (req.user.role === 'admin' || req.user.role === 'store_manager');
    const filter = isStaff ? {} : { isActive: true, expiresAt: { $gt: new Date() } };
    const coupons = await Coupon.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  })
);

router.post(
  '/validate',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { code, orderAmount = 0 } = req.body;
    const coupon = await Coupon.findOne({
      code: String(code || '').trim().toUpperCase(),
      isActive: true,
    });

    if (!coupon || coupon.expiresAt <= new Date() || coupon.usedCount >= coupon.usageLimit) {
      throw new AppError('Coupon is invalid or expired.', 400);
    }
    if (Number(orderAmount) < coupon.minOrderAmount) {
      throw new AppError(`Minimum order of ${coupon.minOrderAmount} required.`, 400);
    }

    res.json({ success: true, coupon });
  })
);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      usageLimit,
      expiresAt,
      isFlashSale,
    } = req.body;

    if (!code || !discountValue || !expiresAt) {
      throw new AppError('Code, discount value, and expiry date are required.', 400);
    }

    const coupon = await Coupon.create({
      code: String(code).trim().toUpperCase(),
      description: description || '',
      discountType: discountType || 'percentage',
      discountValue: Number(discountValue),
      minOrderAmount: Number(minOrderAmount) || 0,
      maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : undefined,
      usageLimit: Number(usageLimit) || 100,
      expiresAt: new Date(expiresAt),
      isFlashSale: Boolean(isFlashSale),
      isActive: true,
    });

    await logAudit(req, 'CREATE_COUPON', 'Coupon', String(coupon._id), { code: coupon.code });
    res.status(201).json({ success: true, message: 'Coupon created.', coupon });
  })
);

router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!coupon) throw new AppError('Coupon not found.', 404);
    await logAudit(req, 'UPDATE_COUPON', 'Coupon', String(coupon._id), { code: coupon.code });
    res.json({ success: true, coupon });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) throw new AppError('Coupon not found.', 404);
    await logAudit(req, 'DELETE_COUPON', 'Coupon', String(req.params.id), { code: coupon.code });
    res.json({ success: true, message: 'Coupon deleted.' });
  })
);

export default router;
