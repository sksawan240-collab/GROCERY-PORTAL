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
exports.StoreSettings = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const storeSettingsSchema = new mongoose_1.Schema({
    key: { type: String, unique: true, default: 'default' },
    storeName: { type: String, default: 'GreenCart' },
    storeEmail: { type: String, default: 'support@greencart.eco' },
    storePhone: { type: String, default: '+1 (800) 555-0199' },
    storeAddress: { type: String, default: '42 Eco Valley Parkway, Green City' },
    currencySymbol: { type: String, default: '₹' },
    taxPercent: { type: Number, default: 5 },
    shippingFee: { type: Number, default: 30 },
    freeShippingThreshold: { type: Number, default: 500 },
    enableCod: { type: Boolean, default: true },
    enableStripeTest: { type: Boolean, default: true },
    enableRazorpayTest: { type: Boolean, default: true },
    deliveryZones: {
        type: [String],
        default: ['Central Eco Zone', 'North Valley', 'South Meadow', 'East Orchard', 'West Harbor'],
    },
    deliverySlots: {
        type: [String],
        default: [
            'Early Bird (6 AM - 8 AM)',
            'Morning (8 AM - 11 AM)',
            'Afternoon (12 PM - 3 PM)',
            'Evening (4 PM - 7 PM)',
            'Night Eco (7 PM - 9 PM)',
        ],
    },
    heroHeadline: {
        type: String,
        default: 'Farm-Fresh Organic Groceries, Zero-Plastic Delivery.',
    },
    heroSubheadline: {
        type: String,
        default: 'Shop seasonal harvests directly from local sustainable farms. Every order plants hope and cuts carbon emissions.',
    },
    banners: {
        type: [
            {
                title: String,
                subtitle: String,
                badge: String,
                imageUrl: String,
                ctaText: String,
                ctaLink: String,
                isActive: { type: Boolean, default: true },
            },
        ],
        default: [],
    },
}, { timestamps: true });
exports.StoreSettings = mongoose_1.default.model('StoreSettings', storeSettingsSchema);
