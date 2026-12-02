import { Router, Request, Response } from 'express';
import { Cart } from '../models/Cart';
import { Product } from '../models/Product';
import { Coupon } from '../models/Coupon';
import { StoreSettings } from '../models/StoreSettings';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

const router = Router();

async function buildCartResponse(userId: string) {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    populate: { path: 'category', select: 'name slug color' },
  });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  // Filter out deleted products
  const validItems = cart.items.filter((item) => item.product !== null);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems;
    await cart.save();
  }

  const settings = (await StoreSettings.findOne({ key: 'default' })) || {
    taxPercent: 5,
    shippingFee: 30,
    freeShippingThreshold: 500,
  };

  let subtotal = 0;
  let totalCarbonSavedKg = 0;

  for (const item of validItems) {
    const prod = item.product as unknown as {
      price: number;
      discountPercent: number;
      carbonSavedKg: number;
    };
    const effectivePrice = prod.price * (1 - (prod.discountPercent || 0) / 100);
    subtotal += effectivePrice * item.quantity;
    totalCarbonSavedKg += (prod.carbonSavedKg || 0) * item.quantity;
  }

  let discountAmount = 0;
  let appliedCoupon: { code: string; discountType: string; discountValue: number } | null = null;

  if (cart.couponCode && subtotal > 0) {
    const coupon = await Coupon.findOne({
      code: cart.couponCode,
      isActive: true,
      expiresAt: { $gt: new Date() },
    });
    if (
      coupon &&
      coupon.usedCount < coupon.usageLimit &&
      subtotal >= coupon.minOrderAmount
    ) {
      if (coupon.discountType === 'percentage') {
        discountAmount = (subtotal * coupon.discountValue) / 100;
        if (coupon.maxDiscountAmount) {
          discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
        }
      } else {
        discountAmount = Math.min(subtotal, coupon.discountValue);
      }
      appliedCoupon = {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      };
    }
  }

  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number(((taxable * settings.taxPercent) / 100).toFixed(2));
  const shippingFee =
    subtotal === 0 || subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const totalAmount = Number((taxable + taxAmount + shippingFee).toFixed(2));

  return {
    items: validItems,
    appliedCoupon,
    summary: {
      subtotal: Number(subtotal.toFixed(2)),
      discountAmount: Number(discountAmount.toFixed(2)),
      taxAmount,
      shippingFee,
      totalAmount,
      totalCarbonSavedKg: Number(totalCarbonSavedKg.toFixed(2)),
      freeShippingThreshold: settings.freeShippingThreshold,
    },
  };
}

router.get(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const data = await buildCartResponse(String(req.user!._id));
    res.json({ success: true, cart: data });
  })
);

router.post(
  '/items',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { productId, quantity = 1 } = req.body;
    const qty = Math.max(1, Number(quantity) || 1);

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      throw new AppError('Product is unavailable.', 404);
    }
    if (product.stock < qty) {
      throw new AppError(`Only ${product.stock} ${product.unit} available in stock.`, 400);
    }

    let cart = await Cart.findOne({ user: req.user!._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user!._id, items: [] });
    }

    const existing = cart.items.find((i) => String(i.product) === String(productId));
    if (existing) {
      const nextQty = existing.quantity + qty;
      if (nextQty > product.stock) {
        throw new AppError(`Maximum available stock is ${product.stock}.`, 400);
      }
      existing.quantity = nextQty;
    } else {
      cart.items.push({ product: product._id, quantity: qty });
    }

    await cart.save();
    const data = await buildCartResponse(String(req.user!._id));
    res.json({ success: true, message: 'Added to cart.', cart: data });
  })
);

router.put(
  '/items/:productId',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const quantity = Number(req.body.quantity);
    const cart = await Cart.findOne({ user: req.user!._id });
    if (!cart) throw new AppError('Cart not found.', 404);

    if (quantity <= 0) {
      cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
    } else {
      const product = await Product.findById(req.params.productId);
      if (!product) throw new AppError('Product not found.', 404);
      if (quantity > product.stock) {
        throw new AppError(`Only ${product.stock} available in stock.`, 400);
      }
      const existing = cart.items.find((i) => String(i.product) === req.params.productId);
      if (existing) {
        existing.quantity = quantity;
      } else {
        cart.items.push({ product: product._id, quantity });
      }
    }

    await cart.save();
    const data = await buildCartResponse(String(req.user!._id));
    res.json({ success: true, cart: data });
  })
);

router.delete(
  '/items/:productId',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const cart = await Cart.findOne({ user: req.user!._id });
    if (cart) {
      cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
      await cart.save();
    }
    const data = await buildCartResponse(String(req.user!._id));
    res.json({ success: true, cart: data });
  })
);

router.post(
  '/apply-coupon',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const code = String(req.body.code || '').trim().toUpperCase();
    if (!code) throw new AppError('Coupon code is required.', 400);

    const coupon = await Coupon.findOne({ code, isActive: true });
    if (!coupon || coupon.expiresAt <= new Date() || coupon.usedCount >= coupon.usageLimit) {
      throw new AppError('Invalid or expired coupon code.', 400);
    }

    const cart = await Cart.findOne({ user: req.user!._id });
    if (!cart || cart.items.length === 0) {
      throw new AppError('Your cart is empty.', 400);
    }

    cart.couponCode = code;
    await cart.save();
    const data = await buildCartResponse(String(req.user!._id));
    if (!data.appliedCoupon) {
      cart.couponCode = undefined;
      await cart.save();
      throw new AppError(`Minimum order amount of ${coupon.minOrderAmount} required for this coupon.`, 400);
    }

    res.json({ success: true, message: `Coupon ${code} applied!`, cart: data });
  })
);

router.delete(
  '/coupon',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    await Cart.findOneAndUpdate({ user: req.user!._id }, { $unset: { couponCode: '' } });
    const data = await buildCartResponse(String(req.user!._id));
    res.json({ success: true, cart: data });
  })
);

router.delete(
  '/',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    await Cart.findOneAndUpdate({ user: req.user!._id }, { items: [], $unset: { couponCode: '' } });
    const data = await buildCartResponse(String(req.user!._id));
    res.json({ success: true, cart: data });
  })
);

export default router;
