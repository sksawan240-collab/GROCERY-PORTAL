"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Inventory_1 = require("../models/Inventory");
const Product_1 = require("../models/Product");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const socket_1 = require("../utils/socket");
const audit_1 = require("../utils/audit");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const soon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const [logs, lowStockProducts, expiringProducts, pendingRequests] = await Promise.all([
        Inventory_1.Inventory.find()
            .populate('product', 'name unit stock')
            .populate('performedBy', 'name role')
            .sort({ createdAt: -1 })
            .limit(100),
        Product_1.Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
            .populate('category', 'name')
            .sort({ stock: 1 }),
        Product_1.Product.find({ expiryDate: { $exists: true, $ne: null, $lte: soon } })
            .populate('category', 'name')
            .sort({ expiryDate: 1 }),
        Inventory_1.Inventory.find({ type: 'restock_request', status: 'pending' })
            .populate('product', 'name unit stock')
            .populate('performedBy', 'name role')
            .sort({ createdAt: -1 }),
    ]);
    res.json({
        success: true,
        logs,
        lowStockProducts,
        expiringProducts,
        pendingRequests,
    });
}));
router.post('/', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { productId, type, quantity, reason } = req.body;
    const qty = Number(quantity);
    if (!productId || !type || !qty || qty <= 0 || !reason) {
        throw new AppError_1.AppError('Product, type, positive quantity, and reason are required.', 400);
    }
    const product = await Product_1.Product.findById(productId);
    if (!product)
        throw new AppError_1.AppError('Product not found.', 404);
    const previousStock = product.stock;
    let newStock = previousStock;
    let quantityChange = qty;
    let status = 'completed';
    if (type === 'restock_request') {
        status = 'pending';
    }
    else if (type === 'stock_in') {
        newStock = previousStock + qty;
    }
    else if (type === 'stock_out' || type === 'wastage') {
        newStock = Math.max(0, previousStock - qty);
        quantityChange = -qty;
    }
    else if (type === 'adjustment') {
        newStock = Math.max(0, qty);
        quantityChange = newStock - previousStock;
    }
    else {
        throw new AppError_1.AppError('Invalid inventory action type.', 400);
    }
    if (status === 'completed') {
        product.stock = newStock;
        await product.save();
        (0, socket_1.emitEvent)('product:updated', await product.populate('category', 'name slug icon color'));
    }
    const entry = await Inventory_1.Inventory.create({
        product: product._id,
        type,
        quantityChange,
        previousStock,
        newStock,
        reason: String(reason).trim(),
        status,
        performedBy: req.user._id,
    });
    await (0, audit_1.logAudit)(req, `INVENTORY_${type.toUpperCase()}`, 'Inventory', String(entry._id), {
        product: product.name,
        quantityChange,
        newStock,
    });
    res.status(201).json({ success: true, message: 'Inventory record saved.', entry });
}));
// Admin resolves restock request from Store Manager
router.put('/:id/resolve', auth_1.authenticate, (0, auth_1.authorize)('admin'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { decision } = req.body; // 'approved' | 'rejected'
    const entry = await Inventory_1.Inventory.findById(req.params.id);
    if (!entry || entry.type !== 'restock_request') {
        throw new AppError_1.AppError('Restock request not found.', 404);
    }
    if (entry.status !== 'pending') {
        throw new AppError_1.AppError('Restock request already resolved.', 400);
    }
    if (decision === 'approved') {
        const product = await Product_1.Product.findById(entry.product);
        if (product) {
            entry.previousStock = product.stock;
            product.stock += Math.abs(entry.quantityChange);
            entry.newStock = product.stock;
            await product.save();
            (0, socket_1.emitEvent)('product:updated', await product.populate('category', 'name slug icon color'));
        }
        entry.status = 'approved';
    }
    else {
        entry.status = 'rejected';
    }
    await entry.save();
    await (0, audit_1.logAudit)(req, 'RESOLVE_RESTOCK_REQUEST', 'Inventory', String(entry._id), {
        decision: entry.status,
    });
    res.json({ success: true, message: `Restock request ${entry.status}.`, entry });
}));
exports.default = router;
