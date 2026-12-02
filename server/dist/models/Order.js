"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Order = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const orderSchema = new mongoose_1.Schema({
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
        {
            product: { type: mongoose_1.Schema.Types.ObjectId, ref: 'Product', required: true },
            name: { type: String, required: true },
            image: { type: String, default: '' },
            unit: { type: String, required: true },
            price: { type: Number, required: true },
            discountPercent: { type: Number, default: 0 },
            quantity: { type: Number, required: true, min: 1 },
            carbonSavedKg: { type: Number, default: 0 },
        },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    couponCode: { type: String },
    paymentMethod: {
        type: String,
        enum: ['cod', 'stripe_test', 'razorpay_test', 'wallet'],
        default: 'cod',
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending',
    },
    status: {
        type: String,
        enum: ['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'],
        default: 'Placed',
    },
    statusHistory: [
        {
            status: {
                type: String,
                enum: ['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'],
                required: true,
            },
            note: { type: String },
            updatedBy: { type: mongoose_1.Schema.Types.ObjectId, ref: 'User' },
            timestamp: { type: Date, default: Date.now },
        },
    ],
    deliveryAddress: {
        label: { type: String, default: 'Home' },
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        postalCode: { type: String, required: true },
        country: { type: String, default: 'India' },
    },
    deliverySlot: { type: String, required: true, default: 'Morning (8 AM - 11 AM)' },
    deliveryZone: { type: String, default: 'Central Eco Zone' },
    assignedStaff: { type: String, default: '' },
    totalCarbonSavedKg: { type: Number, default: 0 },
    greenPointsEarned: { type: Number, default: 0 },
    isRefunded: { type: Boolean, default: false },
    refundReason: { type: String },
}, { timestamps: true });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
exports.Order = mongoose_1.default.model('Order', orderSchema);
