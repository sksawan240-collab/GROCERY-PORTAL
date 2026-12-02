"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Cart_1 = require("../models/Cart");
const Product_1 = require("../models/Product");
const Coupon_1 = require("../models/Coupon");
const StoreSettings_1 = require("../models/StoreSettings");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const router = (0, express_1.Router)();
async function buildCartResponse(userId) {
    let cart = await Cart_1.Cart.findOne({ user: userId }).populate({
        path: 'items.product',
        populate: { path: 'category', select: 'name slug color' },
    });
    if (!cart) {
        cart = await Cart_1.Cart.create({ user: userId, items: [] });
    }
    // Filter out deleted products
    const validItems = cart.items.filter((item) => item.product !== null);
    if (validItems.length !== cart.items.length) {
        cart.items = validItems;
        await cart.save();
    }
    const settings = (await StoreSettings_1.StoreSettings.findOne({ key: 'default' })) || {
        taxPercent: 5,
        shippingFee: 30,
        freeShippingThreshold: 500,
    };
    let subtotal = 0;
    let totalCarbonSavedKg = 0;
    for (const item of validItems) {
        const prod = item.product;
        const effectivePrice = prod.price * (1 - (prod.discountPercent || 0) / 100);
        subtotal += effectivePrice * item.quantity;
        totalCarbonSavedKg += (prod.carbonSavedKg || 0) * item.quantity;
    }
    let discountAmount = 0;
    let appliedCoupon = null;
    if (cart.couponCode && subtotal > 0) {
        const coupon = await Coupon_1.Coupon.findOne({
            code: cart.couponCode,
            isActive: true,
            expiresAt: { $gt: new Date() },
        });
        if (coupon &&
            coupon.usedCount < coupon.usageLimit &&
            subtotal >= coupon.minOrderAmount) {
            if (coupon.discountType === 'percentage') {
                discountAmount = (subtotal * coupon.discountValue) / 100;
                if (coupon.maxDiscountAmount) {
                    discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
                }
            }
            else {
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
    const shippingFee = subtotal === 0 || subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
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
router.get('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const data = await buildCartResponse(String(req.user._id));
    res.json({ success: true, cart: data });
}));
router.post('/items', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { productId, quantity = 1 } = req.body;
    const qty = Math.max(1, Number(quantity) || 1);
    const product = await Product_1.Product.findById(productId);
    if (!product || !product.isActive) {
        throw new AppError_1.AppError('Product is unavailable.', 404);
    }
    if (product.stock < qty) {
        throw new AppError_1.AppError(`Only ${product.stock} ${product.unit} available in stock.`, 400);
    }
    let cart = await Cart_1.Cart.findOne({ user: req.user._id });
    if (!cart) {
        cart = await Cart_1.Cart.create({ user: req.user._id, items: [] });
    }
    const existing = cart.items.find((i) => String(i.product) === String(productId));
    if (existing) {
        const nextQty = existing.quantity + qty;
        if (nextQty > product.stock) {
            throw new AppError_1.AppError(`Maximum available stock is ${product.stock}.`, 400);
        }
        existing.quantity = nextQty;
    }
    else {
        cart.items.push({ product: product._id, quantity: qty });
    }
    await cart.save();
    const data = await buildCartResponse(String(req.user._id));
    res.json({ success: true, message: 'Added to cart.', cart: data });
}));
router.put('/items/:productId', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const quantity = Number(req.body.quantity);
    const cart = await Cart_1.Cart.findOne({ user: req.user._id });
    if (!cart)
        throw new AppError_1.AppError('Cart not found.', 404);
    if (quantity <= 0) {
        cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
    }
    else {
        const product = await Product_1.Product.findById(req.params.productId);
        if (!product)
            throw new AppError_1.AppError('Product not found.', 404);
        if (quantity > product.stock) {
            throw new AppError_1.AppError(`Only ${product.stock} available in stock.`, 400);
        }
        const existing = cart.items.find((i) => String(i.product) === req.params.productId);
        if (existing) {
            existing.quantity = quantity;
        }
        else {
            cart.items.push({ product: product._id, quantity });
        }
    }
    await cart.save();
    const data = await buildCartResponse(String(req.user._id));
    res.json({ success: true, cart: data });
}));
router.delete('/items/:productId', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const cart = await Cart_1.Cart.findOne({ user: req.user._id });
    if (cart) {
        cart.items = cart.items.filter((i) => String(i.product) !== req.params.productId);
        await cart.save();
    }
    const data = await buildCartResponse(String(req.user._id));
    res.json({ success: true, cart: data });
}));
router.post('/apply-coupon', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const code = String(req.body.code || '').trim().toUpperCase();
    if (!code)
        throw new AppError_1.AppError('Coupon code is required.', 400);
    const coupon = await Coupon_1.Coupon.findOne({ code, isActive: true });
    if (!coupon || coupon.expiresAt <= new Date() || coupon.usedCount >= coupon.usageLimit) {
        throw new AppError_1.AppError('Invalid or expired coupon code.', 400);
    }
    const cart = await Cart_1.Cart.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
        throw new AppError_1.AppError('Your cart is empty.', 400);
    }
    cart.couponCode = code;
    await cart.save();
    const data = await buildCartResponse(String(req.user._id));
    if (!data.appliedCoupon) {
        cart.couponCode = undefined;
        await cart.save();
        throw new AppError_1.AppError(`Minimum order amount of ${coupon.minOrderAmount} required for this coupon.`, 400);
    }
    res.json({ success: true, message: `Coupon ${code} applied!`, cart: data });
}));
router.delete('/coupon', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await Cart_1.Cart.findOneAndUpdate({ user: req.user._id }, { $unset: { couponCode: '' } });
    const data = await buildCartResponse(String(req.user._id));
    res.json({ success: true, cart: data });
}));
router.delete('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    await Cart_1.Cart.findOneAndUpdate({ user: req.user._id }, { items: [], $unset: { couponCode: '' } });
    const data = await buildCartResponse(String(req.user._id));
    res.json({ success: true, cart: data });
}));
exports.default = router;
