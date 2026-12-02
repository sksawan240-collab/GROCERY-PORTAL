"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedInitialData = seedInitialData;
const User_1 = require("../models/User");
const Category_1 = require("../models/Category");
const StoreSettings_1 = require("../models/StoreSettings");
const env_1 = require("../config/env");
const DEFAULT_CATEGORIES = [
    {
        name: 'Fruits',
        slug: 'fruits',
        description: 'Fresh seasonal & orchard-picked fruits',
        icon: 'Apple',
        color: '#ef4444',
        sortOrder: 1,
    },
    {
        name: 'Vegetables',
        slug: 'vegetables',
        description: 'Crisp farm-fresh & leafy vegetables',
        icon: 'Carrot',
        color: '#f97316',
        sortOrder: 2,
    },
    {
        name: 'Dairy',
        slug: 'dairy',
        description: 'Pasture-raised milk, cheese, yogurt & plant alternatives',
        icon: 'Milk',
        color: '#0ea5e9',
        sortOrder: 3,
    },
    {
        name: 'Bakery',
        slug: 'bakery',
        description: 'Artisan sourdough, whole-grain loaves & baked goods',
        icon: 'Croissant',
        color: '#d97706',
        sortOrder: 4,
    },
    {
        name: 'Grains',
        slug: 'grains',
        description: 'Organic rice, quinoa, lentils, millets & pulses',
        icon: 'Wheat',
        color: '#eab308',
        sortOrder: 5,
    },
    {
        name: 'Beverages',
        slug: 'beverages',
        description: 'Cold-pressed juices, herbal teas & fair-trade coffee',
        icon: 'Coffee',
        color: '#10b981',
        sortOrder: 6,
    },
    {
        name: 'Snacks',
        slug: 'snacks',
        description: 'Wholesome nuts, seeds & guilt-free eco snacks',
        icon: 'Cookie',
        color: '#84cc16',
        sortOrder: 7,
    },
    {
        name: 'Organic',
        slug: 'organic',
        description: '100% certified organic pantry & superfoods',
        icon: 'Sprout',
        color: '#22c55e',
        sortOrder: 8,
    },
    {
        name: 'Household',
        slug: 'household',
        description: 'Biodegradable cleaners, reusable bags & eco essentials',
        icon: 'Sparkles',
        color: '#06b6d4',
        sortOrder: 9,
    },
];
/**
 * Seeds ONLY the default admin (from .env), default categories, and default store settings.
 * Intentionally does NOT seed any fake products or fake orders.
 */
async function seedInitialData() {
    const existingAdmin = await User_1.User.findOne({ role: 'admin' });
    if (!existingAdmin) {
        await User_1.User.create({
            name: env_1.env.adminName,
            email: env_1.env.adminEmail.toLowerCase(),
            phone: env_1.env.adminPhone,
            password: env_1.env.adminPassword,
            role: 'admin',
            isActive: true,
            isBlocked: false,
        });
        console.log(`Seeded default admin account: ${env_1.env.adminEmail}`);
    }
    const categoryCount = await Category_1.Category.countDocuments();
    if (categoryCount === 0) {
        await Category_1.Category.insertMany(DEFAULT_CATEGORIES);
        console.log(`Seeded ${DEFAULT_CATEGORIES.length} default eco categories.`);
    }
    const settings = await StoreSettings_1.StoreSettings.findOne({ key: 'default' });
    if (!settings) {
        await StoreSettings_1.StoreSettings.create({ key: 'default' });
        console.log('Initialized default store settings.');
    }
}
