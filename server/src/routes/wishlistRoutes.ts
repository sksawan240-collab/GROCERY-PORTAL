import { Router, Request, Response } from 'express';
import { Wishlist } from '../models/Wishlist';
import { Product } from '../models/Product';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

const router = Router();

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    let wishlist = await Wishlist.findOne({ user: req.user!._id }).populate({
      path: 'products',
      populate: { path: 'category', select: 'name slug icon color' },
    });
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user!._id, products: [] });
    }
    res.json({ success: true, products: wishlist.products });
  })
);

router.post(
  '/toggle/:productId',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const product = await Product.findById(req.params.productId);
    if (!product) throw new AppError('Product not found.', 404);

    let wishlist = await Wishlist.findOne({ user: req.user!._id });
    if (!wishlist) {
      wishlist = await Wishlist.create({ user: req.user!._id, products: [] });
    }

    const exists = wishlist.products.some((id) => String(id) === req.params.productId);
    if (exists) {
      wishlist.products = wishlist.products.filter((id) => String(id) !== req.params.productId);
    } else {
      wishlist.products.push(product._id);
    }

    await wishlist.save();
    await wishlist.populate({
      path: 'products',
      populate: { path: 'category', select: 'name slug icon color' },
    });

    res.json({
      success: true,
      added: !exists,
      message: exists ? 'Removed from wishlist.' : 'Added to wishlist!',
      products: wishlist.products,
    });
  })
);

export default router;
