"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Category_1 = require("../models/Category");
const Product_1 = require("../models/Product");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const audit_1 = require("../utils/audit");
const socket_1 = require("../utils/socket");
const router = (0, express_1.Router)();
router.get('/', (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const [categories, productCounts] = await Promise.all([
        Category_1.Category.find().sort({ sortOrder: 1, name: 1 }),
        Product_1.Product.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
        ]),
    ]);
    const countMap = new Map(productCounts.map((c) => [String(c._id), c.count]));
    const enriched = categories.map((c) => ({
        ...c.toObject(),
        productCount: countMap.get(String(c._id)) || 0,
    }));
    res.json({ success: true, categories: enriched });
}));
// Admin only create category
router.post('/', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { name, description, icon, color, image, sortOrder, isActive } = req.body;
    if (!name)
        throw new AppError_1.AppError('Category name is required.', 400);
    const slug = String(name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    const category = await Category_1.Category.create({
        name: String(name).trim(),
        slug,
        description: description || '',
        icon: icon || 'Leaf',
        color: color || '#22c55e',
        image: image || '',
        sortOrder: Number(sortOrder) || 0,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
    });
    await (0, audit_1.logAudit)(req, 'CREATE_CATEGORY', 'Category', String(category._id), { name: category.name });
    (0, socket_1.emitEvent)('category:updated', category);
    res.status(201).json({ success: true, message: 'Category created.', category });
}));
router.put('/:id', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const category = await Category_1.Category.findById(req.params.id);
    if (!category)
        throw new AppError_1.AppError('Category not found.', 404);
    const { name, description, icon, color, image, sortOrder, isActive } = req.body;
    if (name) {
        category.name = String(name).trim();
        category.slug = String(name)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }
    if (description !== undefined)
        category.description = description;
    if (icon !== undefined)
        category.icon = icon;
    if (color !== undefined)
        category.color = color;
    if (image !== undefined)
        category.image = image;
    if (sortOrder !== undefined)
        category.sortOrder = Number(sortOrder);
    if (isActive !== undefined)
        category.isActive = Boolean(isActive);
    await category.save();
    await (0, audit_1.logAudit)(req, 'UPDATE_CATEGORY', 'Category', String(category._id), { name: category.name });
    (0, socket_1.emitEvent)('category:updated', category);
    res.json({ success: true, message: 'Category updated.', category });
}));
router.delete('/:id', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const linkedProducts = await Product_1.Product.countDocuments({ category: req.params.id });
    if (linkedProducts > 0) {
        throw new AppError_1.AppError(`Cannot delete category with ${linkedProducts} active/existing product(s). Reassign them first.`, 400);
    }
    const category = await Category_1.Category.findByIdAndDelete(req.params.id);
    if (!category)
        throw new AppError_1.AppError('Category not found.', 404);
    await (0, audit_1.logAudit)(req, 'DELETE_CATEGORY', 'Category', String(req.params.id), { name: category.name });
    (0, socket_1.emitEvent)('category:updated', { deletedId: req.params.id });
    res.json({ success: true, message: 'Category deleted.' });
}));
exports.default = router;
