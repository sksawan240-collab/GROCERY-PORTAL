import { Router, Request, Response } from 'express';
import { Review } from '../models/Review';
import { Product } from '../models/Product';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

const router = Router();

async function syncProductRating(productId: string): Promise<void> {
  const stats = await Review.aggregate([
    { $match: { product: new (require('mongoose').Types.ObjectId)(productId), isApproved: true } },
    {
      $group: {
        _id: '$product',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const ratingAvg = stats[0] ? Number(stats[0].avg.toFixed(1)) : 0;
  const ratingCount = stats[0] ? stats[0].count : 0;
  await Product.findByIdAndUpdate(productId, { ratingAvg, ratingCount });
}

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const { productId, all } = req.query;
    const isStaff = req.user && (req.user.role === 'admin' || req.user.role === 'store_manager');
    const filter: Record<string, unknown> = {};
    if (productId) filter.product = productId;
    if (!(all === 'true' && isStaff)) {
      filter.isApproved = true;
    }

    const reviews = await Review.find(filter)
      .populate('user', 'name avatar')
      .populate('product', 'name images')
      .sort({ createdAt: -1 });

    res.json({ success: true, reviews });
  })
);

router.post(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { productId, rating, title, comment, orderId } = req.body;
    if (!productId || !rating || !comment) {
      throw new AppError('Product, rating (1-5), and comment are required.', 400);
    }

    const product = await Product.findById(productId);
    if (!product) throw new AppError('Product not found.', 404);

    const review = await Review.findOneAndUpdate(
      { product: productId, user: req.user!._id },
      {
        rating: Math.min(5, Math.max(1, Number(rating))),
        title: title || '',
        comment: String(comment).trim(),
        order: orderId || undefined,
        isApproved: true,
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    await syncProductRating(String(productId));

    const populated = await review.populate('user', 'name avatar');
    res.status(201).json({ success: true, message: 'Thank you for your review!', review: populated });
  })
);

router.put(
  '/:id/reply',
  authenticate,
  authorize('store_manager'),
  asyncHandler(async (req: Request, res: Response) => {
    const { message } = req.body;
    if (!message) throw new AppError('Reply message is required.', 400);

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      {
        reply: {
          message: String(message).trim(),
          repliedBy: req.user!._id,
          repliedAt: new Date(),
        },
      },
      { new: true }
    )
      .populate('user', 'name avatar')
      .populate('product', 'name');

    if (!review) throw new AppError('Review not found.', 404);
    res.json({ success: true, message: 'Reply posted.', review });
  })
);

router.put(
  '/:id/moderate',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new AppError('Review not found.', 404);
    review.isApproved = req.body.isApproved !== undefined ? Boolean(req.body.isApproved) : !review.isApproved;
    await review.save();
    await syncProductRating(String(review.product));
    res.json({ success: true, review });
  })
);

router.delete(
  '/:id',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new AppError('Review not found.', 404);
    if (String(review.user) !== String(req.user!._id) && req.user!.role !== 'admin') {
      throw new AppError('Not authorized to delete this review.', 403);
    }
    const prodId = String(review.product);
    await review.deleteOne();
    await syncProductRating(prodId);
    res.json({ success: true, message: 'Review deleted.' });
  })
);

export default router;
