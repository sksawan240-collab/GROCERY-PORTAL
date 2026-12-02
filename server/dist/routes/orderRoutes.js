"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const Order_1 = require("../models/Order");
const Cart_1 = require("../models/Cart");
const Product_1 = require("../models/Product");
const Coupon_1 = require("../models/Coupon");
const User_1 = require("../models/User");
const Inventory_1 = require("../models/Inventory");
const StoreSettings_1 = require("../models/StoreSettings");
const Notification_1 = require("../models/Notification");
const auth_1 = require("../middleware/auth");
const asyncHandler_1 = require("../utils/asyncHandler");
const AppError_1 = require("../utils/AppError");
const invoicePdf_1 = require("../utils/invoicePdf");
const audit_1 = require("../utils/audit");
const socket_1 = require("../utils/socket");
const router = (0, express_1.Router)();
// Create Order (Checkout)
router.post('/', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { deliveryAddress, deliverySlot, deliveryZone, paymentMethod = 'cod', couponCode } = req.body;
    if (!deliveryAddress ||
        !deliveryAddress.street ||
        !deliveryAddress.city ||
        !deliveryAddress.state ||
        !deliveryAddress.postalCode) {
        throw new AppError_1.AppError('Complete delivery address is required.', 400);
    }
    const cart = await Cart_1.Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
        throw new AppError_1.AppError('Your cart is empty.', 400);
    }
    const settings = (await StoreSettings_1.StoreSettings.findOne({ key: 'default' })) || {
        taxPercent: 5,
        shippingFee: 30,
        freeShippingThreshold: 500,
    };
    const orderItems = [];
    let subtotal = 0;
    let totalCarbonSavedKg = 0;
    // Validate stock first
    for (const item of cart.items) {
        const prod = await Product_1.Product.findById(item.product);
        if (!prod || !prod.isActive) {
            throw new AppError_1.AppError('One of the items in your cart is no longer available.', 400);
        }
        if (prod.stock < item.quantity) {
            throw new AppError_1.AppError(`Insufficient stock for ${prod.name}. Available: ${prod.stock} ${prod.unit}.`, 400);
        }
        const effectivePrice = prod.price * (1 - (prod.discountPercent || 0) / 100);
        subtotal += effectivePrice * item.quantity;
        totalCarbonSavedKg += (prod.carbonSavedKg || 0) * item.quantity;
        orderItems.push({
            product: prod._id,
            name: prod.name,
            image: prod.images[0] || '',
            unit: prod.unit,
            price: prod.price,
            discountPercent: prod.discountPercent || 0,
            quantity: item.quantity,
            carbonSavedKg: (prod.carbonSavedKg || 0) * item.quantity,
        });
    }
    const activeCouponCode = (couponCode || cart.couponCode || '').trim().toUpperCase();
    let discountAmount = 0;
    let usedCoupon = null;
    if (activeCouponCode) {
        const coupon = await Coupon_1.Coupon.findOne({
            code: activeCouponCode,
            isActive: true,
            expiresAt: { $gt: new Date() },
        });
        if (coupon && coupon.usedCount < coupon.usageLimit && subtotal >= coupon.minOrderAmount) {
            if (coupon.discountType === 'percentage') {
                discountAmount = (subtotal * coupon.discountValue) / 100;
                if (coupon.maxDiscountAmount) {
                    discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
                }
            }
            else {
                discountAmount = Math.min(subtotal, coupon.discountValue);
            }
            usedCoupon = coupon;
        }
    }
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = Number(((taxable * settings.taxPercent) / 100).toFixed(2));
    const shippingFee = subtotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
    const totalAmount = Number((taxable + taxAmount + shippingFee).toFixed(2));
    const greenPointsEarned = Math.max(5, Math.round(totalAmount / 20));
    // If wallet payment, check balance
    const user = await User_1.User.findById(req.user._id);
    if (!user)
        throw new AppError_1.AppError('User not found.', 404);
    if (paymentMethod === 'wallet') {
        if (user.walletBalance < totalAmount) {
            throw new AppError_1.AppError(`Insufficient wallet balance (${user.walletBalance.toFixed(2)}). Please choose another payment method.`, 400);
        }
        user.walletBalance -= totalAmount;
    }
    // Decrement product stocks and log inventory
    for (const item of orderItems) {
        const prod = await Product_1.Product.findById(item.product);
        if (prod) {
            const prev = prod.stock;
            prod.stock = Math.max(0, prod.stock - item.quantity);
            prod.soldCount += item.quantity;
            await prod.save();
            await Inventory_1.Inventory.create({
                product: prod._id,
                type: 'stock_out',
                quantityChange: -item.quantity,
                previousStock: prev,
                newStock: prod.stock,
                reason: 'Customer order fulfillment',
                status: 'completed',
                performedBy: user._id,
            });
            (0, socket_1.emitEvent)('product:updated', await prod.populate('category', 'name slug icon color'));
        }
    }
    if (usedCoupon) {
        usedCoupon.usedCount += 1;
        await usedCoupon.save();
    }
    const orderNumber = `GC-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const order = await Order_1.Order.create({
        orderNumber,
        user: user._id,
        items: orderItems,
        subtotal: Number(subtotal.toFixed(2)),
        discountAmount: Number(discountAmount.toFixed(2)),
        taxAmount,
        shippingFee,
        totalAmount,
        couponCode: usedCoupon ? usedCoupon.code : undefined,
        paymentMethod,
        paymentStatus: paymentMethod === 'stripe_test' ||
            paymentMethod === 'razorpay_test' ||
            paymentMethod === 'wallet'
            ? 'paid'
            : 'pending',
        status: 'Placed',
        statusHistory: [
            {
                status: 'Placed',
                note: 'Order placed by customer',
                updatedBy: user._id,
                timestamp: new Date(),
            },
        ],
        deliveryAddress: {
            label: deliveryAddress.label || 'Home',
            street: deliveryAddress.street,
            city: deliveryAddress.city,
            state: deliveryAddress.state,
            postalCode: deliveryAddress.postalCode,
            country: deliveryAddress.country || 'India',
        },
        deliverySlot: deliverySlot || 'Morning (8 AM - 11 AM)',
        deliveryZone: deliveryZone || 'Central Eco Zone',
        totalCarbonSavedKg: Number(totalCarbonSavedKg.toFixed(2)),
        greenPointsEarned,
    });
    // Update user eco stats
    user.loyaltyPoints += greenPointsEarned;
    user.carbonSavedKg = Number((user.carbonSavedKg + totalCarbonSavedKg).toFixed(2));
    await user.save();
    // Clear cart
    cart.items = [];
    cart.couponCode = undefined;
    await cart.save();
    await Notification_1.Notification.create({
        targetRole: 'store_manager',
        title: `New Order #${order.orderNumber}`,
        message: `${user.name} placed an order worth ${totalAmount.toFixed(2)}.`,
        type: 'order',
        link: '/manager',
    });
    (0, socket_1.emitEvent)('order:created', order);
    res.status(201).json({
        success: true,
        message: 'Order placed successfully!',
        order,
    });
}));
// Customer's own orders
router.get('/my', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const orders = await Order_1.Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
}));
// All orders (Admin or Store Manager)
router.get('/', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { status, startDate, endDate, zone } = req.query;
    const filter = {};
    if (status && status !== 'all')
        filter.status = status;
    if (zone && zone !== 'all')
        filter.deliveryZone = zone;
    if (startDate || endDate) {
        const dateFilter = {};
        if (startDate)
            dateFilter.$gte = new Date(String(startDate));
        if (endDate) {
            const end = new Date(String(endDate));
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }
        filter.createdAt = dateFilter;
    }
    const orders = await Order_1.Order.find(filter)
        .populate('user', 'name email phone')
        .sort({ createdAt: -1 });
    res.json({ success: true, orders });
}));
// Single order detail
router.get('/:id', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const order = await Order_1.Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order)
        throw new AppError_1.AppError('Order not found.', 404);
    const isStaff = req.user.role === 'admin' || req.user.role === 'store_manager';
    if (!isStaff && String(order.user._id || order.user) !== String(req.user._id)) {
        throw new AppError_1.AppError('Not authorized to view this order.', 403);
    }
    res.json({ success: true, order });
}));
// Invoice PDF download
router.get('/:id/invoice', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const order = await Order_1.Order.findById(req.params.id).populate('user', 'name email');
    if (!order)
        throw new AppError_1.AppError('Order not found.', 404);
    const userObj = order.user;
    const isStaff = req.user.role === 'admin' || req.user.role === 'store_manager';
    if (!isStaff && String(userObj._id) !== String(req.user._id)) {
        throw new AppError_1.AppError('Not authorized to download this invoice.', 403);
    }
    (0, invoicePdf_1.streamInvoicePdf)(order, userObj.name || 'Customer', userObj.email || '', res);
}));
// Update order status / delivery assignment / refund (Admin or Store Manager)
router.put('/:id/status', auth_1.authenticate, (0, auth_1.authorize)('store_manager'), (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { status, note, assignedStaff, deliveryZone, isRefunded, refundReason } = req.body;
    const order = await Order_1.Order.findById(req.params.id);
    if (!order)
        throw new AppError_1.AppError('Order not found.', 404);
    const validStatuses = [
        'Placed',
        'Packed',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
    ];
    if (status && validStatuses.includes(status)) {
        if (status === 'Cancelled' && order.status !== 'Cancelled') {
            // Restore stock
            for (const item of order.items) {
                await Product_1.Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
            }
        }
        order.status = status;
        if (status === 'Delivered' && order.paymentMethod === 'cod') {
            order.paymentStatus = 'paid';
        }
        order.statusHistory.push({
            status,
            note: note || `Updated to ${status}`,
            updatedBy: req.user._id,
            timestamp: new Date(),
        });
    }
    if (assignedStaff !== undefined)
        order.assignedStaff = assignedStaff;
    if (deliveryZone !== undefined)
        order.deliveryZone = deliveryZone;
    if (isRefunded === true && !order.isRefunded) {
        order.isRefunded = true;
        order.paymentStatus = 'refunded';
        order.refundReason = refundReason || 'Processed by store';
        await User_1.User.findByIdAndUpdate(order.user, {
            $inc: { walletBalance: order.totalAmount },
        });
    }
    await order.save();
    const populated = await order.populate('user', 'name email phone');
    await Notification_1.Notification.create({
        user: order.user,
        title: `Order #${order.orderNumber} ${order.status}`,
        message: `Your order status is now "${order.status}".`,
        type: 'order',
        link: '/customer?tab=orders',
    });
    await (0, audit_1.logAudit)(req, 'UPDATE_ORDER_STATUS', 'Order', String(order._id), {
        orderNumber: order.orderNumber,
        status: order.status,
        isRefunded: order.isRefunded,
    });
    (0, socket_1.emitEvent)('order:updated', populated);
    res.json({ success: true, message: 'Order updated.', order: populated });
}));
// Customer cancels own Placed order
router.put('/:id/cancel', auth_1.authenticate, (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const order = await Order_1.Order.findById(req.params.id);
    if (!order)
        throw new AppError_1.AppError('Order not found.', 404);
    if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
        throw new AppError_1.AppError('Not authorized to cancel this order.', 403);
    }
    if (order.status !== 'Placed') {
        throw new AppError_1.AppError('Only orders in "Placed" status can be cancelled by the customer.', 400);
    }
    order.status = 'Cancelled';
    order.statusHistory.push({
        status: 'Cancelled',
        note: req.body.reason || 'Cancelled by customer',
        updatedBy: req.user._id,
        timestamp: new Date(),
    });
    for (const item of order.items) {
        await Product_1.Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }
    if (order.paymentStatus === 'paid') {
        order.paymentStatus = 'refunded';
        order.isRefunded = true;
        await User_1.User.findByIdAndUpdate(order.user, {
            $inc: { walletBalance: order.totalAmount },
        });
    }
    await order.save();
    (0, socket_1.emitEvent)('order:updated', order);
    res.json({ success: true, message: 'Order cancelled and stock restored.', order });
}));
exports.default = router;
