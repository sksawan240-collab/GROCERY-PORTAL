"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Order_1 = require("../models/Order");
const Product_1 = require("../models/Product");
const User_1 = require("../models/User");
const Review_1 = require("../models/Review");
const AuditLog_1 = require("../models/AuditLog");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const router = (0, express_1.Router)();
// Public live eco-impact counters & approved testimonials from real MongoDB data
router.get('/public-impact', (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const [orderStats, productCount, customerCount, testimonials] = await Promise.all([
        Order_1.Order.aggregate([
            { $match: { status: { $ne: 'Cancelled' } } },
            {
                $group: {
                    _id: null,
                    totalOrders: { $sum: 1 },
                    totalCarbonSavedKg: { $sum: '$totalCarbonSavedKg' },
                    totalItemsDelivered: {
                        $sum: {
                            $reduce: {
                                input: '$items',
                                initialValue: 0,
                                in: { $add: ['$$value', '$$this.quantity'] },
                            },
                        },
                    },
                },
            },
        ]),
        Product_1.Product.countDocuments({ isActive: true }),
        User_1.User.countDocuments({ role: 'customer', isActive: true }),
        Review_1.Review.find({ isApproved: true, rating: { $gte: 4 } })
            .populate('user', 'name avatar')
            .populate('product', 'name')
            .sort({ createdAt: -1 })
            .limit(8),
    ]);
    const stats = orderStats[0] || {
        totalOrders: 0,
        totalCarbonSavedKg: 0,
        totalItemsDelivered: 0,
    };
    res.json({
        success: true,
        impact: {
            totalOrders: stats.totalOrders,
            treesPlanted: Math.floor(stats.totalOrders / 10),
            carbonSavedKg: Number((stats.totalCarbonSavedKg || 0).toFixed(1)),
            plasticBagsSaved: stats.totalItemsDelivered * 2,
            activeProducts: productCount,
            happyCustomers: customerCount,
        },
        testimonials,
    });
}));
// Admin & Store Manager live dashboard analytics
router.get('/dashboard', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    if (startDate)
        dateFilter.$gte = new Date(String(startDate));
    if (endDate) {
        const end = new Date(String(endDate));
        end.setHours(23, 59, 59, 999);
        dateFilter.$lte = end;
    }
    const orderMatch = { status: { $ne: 'Cancelled' } };
    if (Object.keys(dateFilter).length > 0)
        orderMatch.createdAt = dateFilter;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const [kpiAgg, todayOrdersCount, pendingOrdersCount, totalCustomers, totalProducts, lowStockProducts, revenueSeries, categorySales, topProducts, recentOrders, customerGrowth, auditLogs,] = await Promise.all([
        Order_1.Order.aggregate([
            { $match: orderMatch },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$totalAmount' },
                    totalOrders: { $sum: 1 },
                    totalCarbonSavedKg: { $sum: '$totalCarbonSavedKg' },
                },
            },
        ]),
        Order_1.Order.countDocuments({ createdAt: { $gte: todayStart } }),
        Order_1.Order.countDocuments({ status: { $in: ['Placed', 'Packed'] } }),
        User_1.User.countDocuments({ role: 'customer' }),
        Product_1.Product.countDocuments(),
        Product_1.Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
            .populate('category', 'name')
            .sort({ stock: 1 })
            .limit(10),
        Order_1.Order.aggregate([
            { $match: orderMatch },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    revenue: { $sum: '$totalAmount' },
                    orders: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
            { $limit: 30 },
        ]),
        Order_1.Order.aggregate([
            { $match: orderMatch },
            { $unwind: '$items' },
            {
                $lookup: {
                    from: 'products',
                    localField: 'items.product',
                    foreignField: '_id',
                    as: 'prod',
                },
            },
            { $unwind: { path: '$prod', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'categories',
                    localField: 'prod.category',
                    foreignField: '_id',
                    as: 'cat',
                },
            },
            { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: { $ifNull: ['$cat.name', 'Uncategorized'] },
                    revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
                    units: { $sum: '$items.quantity' },
                },
            },
            { $sort: { revenue: -1 } },
        ]),
        Product_1.Product.find()
            .populate('category', 'name')
            .sort({ soldCount: -1, createdAt: -1 })
            .limit(5),
        Order_1.Order.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(8),
        User_1.User.aggregate([
            { $match: { role: 'customer' } },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                    count: { $sum: 1 },
                },
            },
            { $sort: { _id: 1 } },
            { $limit: 30 },
        ]),
        req.user.role === 'admin'
            ? AuditLog_1.AuditLog.find().sort({ createdAt: -1 }).limit(30)
            : Promise.resolve([]),
    ]);
    const kpi = kpiAgg[0] || { totalRevenue: 0, totalOrders: 0, totalCarbonSavedKg: 0 };
    res.json({
        success: true,
        kpis: {
            totalRevenue: Number((kpi.totalRevenue || 0).toFixed(2)),
            totalOrders: kpi.totalOrders || 0,
            todayOrders: todayOrdersCount,
            pendingOrders: pendingOrdersCount,
            totalCustomers,
            totalProducts,
            lowStockCount: lowStockProducts.length,
            totalCarbonSavedKg: Number((kpi.totalCarbonSavedKg || 0).toFixed(2)),
            treesPlanted: Math.floor((kpi.totalOrders || 0) / 10),
        },
        charts: {
            revenueSeries: revenueSeries.map((r) => ({
                date: r._id,
                revenue: Number(r.revenue.toFixed(2)),
                orders: r.orders,
            })),
            categorySales: categorySales.map((c) => ({
                name: c._id,
                value: Number(c.revenue.toFixed(2)),
                units: c.units,
            })),
            customerGrowth: customerGrowth.map((g) => ({
                date: g._id,
                customers: g.count,
            })),
        },
        lowStockProducts,
        topProducts,
        recentOrders,
        auditLogs,
    });
}));
// Export analytics CSV report
router.get('/export', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    const orders = await Order_1.Order.find().populate('user', 'name email').sort({ createdAt: -1 });
    const header = 'OrderNumber,Date,Customer,Email,Status,PaymentMethod,Subtotal,Discount,Tax,Shipping,Total,CarbonSavedKg\n';
    const rows = orders
        .map((o) => {
        const u = o.user;
        return [
            o.orderNumber,
            new Date(o.createdAt).toISOString(),
            `"${(u?.name || 'Customer').replace(/"/g, '""')}"`,
            u?.email || '',
            o.status,
            o.paymentMethod,
            o.subtotal,
            o.discountAmount,
            o.taxAmount,
            o.shippingFee,
            o.totalAmount,
            o.totalCarbonSavedKg,
        ].join(',');
    })
        .join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=greencart-sales-report.csv');
    res.send(header + rows);
}));
exports.default = router;
