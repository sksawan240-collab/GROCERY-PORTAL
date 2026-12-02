"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Wishlist_1 = require("../models/Wishlist");
const Product_1 = require("../models/Product");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    let wishlist = await Wishlist_1.Wishlist.findOne({ user: req.user._id }).populate({
        path: 'products',
        populate: { path: 'category', select: 'name slug icon color' },
    });
    if (!wishlist) {
        wishlist = await Wishlist_1.Wishlist.create({ user: req.user._id, products: [] });
    }
    res.json({ success: true, products: wishlist.products });
}));
router.post('/toggle/:productId', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const product = await Product_1.Product.findById(req.params.productId);
    if (!product)
        throw new AppError_1.AppError('Product not found.', 404);
    let wishlist = await Wishlist_1.Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
        wishlist = await Wishlist_1.Wishlist.create({ user: req.user._id, products: [] });
    }
    const exists = wishlist.products.some((id) => String(id) === req.params.productId);
    if (exists) {
        wishlist.products = wishlist.products.filter((id) => String(id) !== req.params.productId);
    }
    else {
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
}));
exports.default = router;
