"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Review_1 = require("../models/Review");
const Product_1 = require("../models/Product");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const router = (0, express_1.Router)();
async function syncProductRating(productId) {
    const stats = await Review_1.Review.aggregate([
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
    await Product_1.Product.findByIdAndUpdate(productId, { ratingAvg, ratingCount });
}
router.get('/', auth_1.optionalAuth, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { productId, all } = req.query;
    const isStaff = req.user && (req.user.role === 'admin' || req.user.role === 'store_manager');
    const filter = {};
    if (productId)
        filter.product = productId;
    if (!(all === 'true' && isStaff)) {
        filter.isApproved = true;
    }
    const reviews = await Review_1.Review.find(filter)
        .populate('user', 'name avatar')
        .populate('product', 'name images')
        .sort({ createdAt: -1 });
    res.json({ success: true, reviews });
}));
router.post('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { productId, rating, title, comment, orderId } = req.body;
    if (!productId || !rating || !comment) {
        throw new AppError_1.AppError('Product, rating (1-5), and comment are required.', 400);
    }
    const product = await Product_1.Product.findById(productId);
    if (!product)
        throw new AppError_1.AppError('Product not found.', 404);
    const review = await Review_1.Review.findOneAndUpdate({ product: productId, user: req.user._id }, {
        rating: Math.min(5, Math.max(1, Number(rating))),
        title: title || '',
        comment: String(comment).trim(),
        order: orderId || undefined,
        isApproved: true,
    }, { new: true, upsert: true, setDefaultsOnInsert: true });
    await syncProductRating(String(productId));
    const populated = await review.populate('user', 'name avatar');
    res.status(201).json({ success: true, message: 'Thank you for your review!', review: populated });
}));
router.put('/:id/reply', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { message } = req.body;
    if (!message)
        throw new AppError_1.AppError('Reply message is required.', 400);
    const review = await Review_1.Review.findByIdAndUpdate(req.params.id, {
        reply: {
            message: String(message).trim(),
            repliedBy: req.user._id,
            repliedAt: new Date(),
        },
    }, { new: true })
        .populate('user', 'name avatar')
        .populate('product', 'name');
    if (!review)
        throw new AppError_1.AppError('Review not found.', 404);
    res.json({ success: true, message: 'Reply posted.', review });
}));
router.put('/:id/moderate', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const review = await Review_1.Review.findById(req.params.id);
    if (!review)
        throw new AppError_1.AppError('Review not found.', 404);
    review.isApproved = req.body.isApproved !== undefined ? Boolean(req.body.isApproved) : !review.isApproved;
    await review.save();
    await syncProductRating(String(review.product));
    res.json({ success: true, review });
}));
router.delete('/:id', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const review = await Review_1.Review.findById(req.params.id);
    if (!review)
        throw new AppError_1.AppError('Review not found.', 404);
    if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') {
        throw new AppError_1.AppError('Not authorized to delete this review.', 403);
    }
    const prodId = String(review.product);
    await review.deleteOne();
    await syncProductRating(prodId);
    res.json({ success: true, message: 'Review deleted.' });
}));
exports.default = router;
