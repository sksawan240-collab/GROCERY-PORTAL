"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const compression_1 = __importDefault(require("compression"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const path_1 = __importDefault(require("path"));
const env_1 = require("./config/env");
const errorHandler_1 = require("./middleware/errorHandler");
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const productRoutes_1 = __importDefault(require("./routes/productRoutes"));
const categoryRoutes_1 = __importDefault(require("./routes/categoryRoutes"));
const cartRoutes_1 = __importDefault(require("./routes/cartRoutes"));
const wishlistRoutes_1 = __importDefault(require("./routes/wishlistRoutes"));
const orderRoutes_1 = __importDefault(require("./routes/orderRoutes"));
const reviewRoutes_1 = __importDefault(require("./routes/reviewRoutes"));
const couponRoutes_1 = __importDefault(require("./routes/couponRoutes"));
const userRoutes_1 = __importDefault(require("./routes/userRoutes"));
const managerRoutes_1 = __importDefault(require("./routes/managerRoutes"));
const inventoryRoutes_1 = __importDefault(require("./routes/inventoryRoutes"));
const analyticsRoutes_1 = __importDefault(require("./routes/analyticsRoutes"));
const newsletterRoutes_1 = __importDefault(require("./routes/newsletterRoutes"));
const ticketRoutes_1 = __importDefault(require("./routes/ticketRoutes"));
const subscriptionRoutes_1 = __importDefault(require("./routes/subscriptionRoutes"));
const notificationRoutes_1 = __importDefault(require("./routes/notificationRoutes"));
const settingsRoutes_1 = __importDefault(require("./routes/settingsRoutes"));
exports.app = (0, express_1.default)();
exports.app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
exports.app.use((0, cors_1.default)({
    origin: [env_1.env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
}));
exports.app.use((0, compression_1.default)());
exports.app.use(express_1.default.json({ limit: '10mb' }));
exports.app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
if (env_1.env.nodeEnv === 'development') {
    exports.app.use((0, morgan_1.default)('dev'));
}
const apiLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
});
exports.app.use('/api', apiLimiter);
// Serve uploaded product images
exports.app.use('/uploads', express_1.default.static(path_1.default.resolve(process.cwd(), 'uploads')));
exports.app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'GreenCart API healthy', timestamp: new Date().toISOString() });
});
exports.app.use('/api/auth', authRoutes_1.default);
exports.app.use('/api/products', productRoutes_1.default);
exports.app.use('/api/categories', categoryRoutes_1.default);
exports.app.use('/api/cart', cartRoutes_1.default);
exports.app.use('/api/wishlist', wishlistRoutes_1.default);
exports.app.use('/api/orders', orderRoutes_1.default);
exports.app.use('/api/reviews', reviewRoutes_1.default);
exports.app.use('/api/coupons', couponRoutes_1.default);
exports.app.use('/api/users', userRoutes_1.default);
exports.app.use('/api/managers', managerRoutes_1.default);
exports.app.use('/api/inventory', inventoryRoutes_1.default);
exports.app.use('/api/analytics', analyticsRoutes_1.default);
exports.app.use('/api/newsletter', newsletterRoutes_1.default);
exports.app.use('/api/tickets', ticketRoutes_1.default);
exports.app.use('/api/subscriptions', subscriptionRoutes_1.default);
exports.app.use('/api/notifications', notificationRoutes_1.default);
exports.app.use('/api/settings', settingsRoutes_1.default);
exports.app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'API endpoint not found.' });
});
exports.app.use(errorHandler_1.errorHandler);
