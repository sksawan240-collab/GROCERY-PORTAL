import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Product, EcoBadge, ProductUnit } from '../models/Product';
import { Category } from '../models/Category';
import { Inventory } from '../models/Inventory';
import { Notification } from '../models/Notification';
import { authenticate, authorize, optionalAuth } from '../middleware/auth';
import { uploadProductImages } from '../middleware/upload';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { emitEvent } from '../utils/socket';
import { logAudit } from '../utils/audit';

const router = Router();

function makeSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'product'}-${Date.now().toString(36)}`;
}

function parseArrayField(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
      } catch {
        // fallback to comma split
      }
    }
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

// Public GET all products (supports filters, search, sorting, live polling)
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const {
      search,
      category,
      featured,
      deal,
      organic,
      inStock,
      minPrice,
      maxPrice,
      minRating,
      sort = 'newest',
      includeInactive,
      page = '1',
      limit = '50',
    } = req.query;

    const filter: Record<string, unknown> = {};
    const isStaff = req.user && (req.user.role === 'admin' || req.user.role === 'store_manager');

    if (!(includeInactive === 'true' && isStaff)) {
      filter.isActive = true;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $elemMatch: { $regex: q, $options: 'i' } } },
      ];
    }

    if (category && String(category).trim() && category !== 'all') {
      const catStr = String(category).trim();
      if (mongoose.Types.ObjectId.isValid(catStr)) {
        filter.category = catStr;
      } else {
        const catDoc = await Category.findOne({ slug: catStr.toLowerCase() });
        if (catDoc) {
          filter.category = catDoc._id;
        } else {
          res.json({ success: true, products: [], total: 0, page: 1, pages: 0 });
          return;
        }
      }
    }

    if (featured === 'true') filter.isFeatured = true;
    if (deal === 'true') filter.isDealOfTheDay = true;
    if (organic === 'true') filter.ecoBadges = 'organic';
    if (inStock === 'true') filter.stock = { $gt: 0 };

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (minPrice !== undefined && minPrice !== '') priceFilter.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') priceFilter.$lte = Number(maxPrice);
      if (Object.keys(priceFilter).length > 0) filter.price = priceFilter;
    }

    if (minRating !== undefined && minRating !== '') {
      filter.ratingAvg = { $gte: Number(minRating) };
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    switch (String(sort)) {
      case 'price_asc':
        sortObj = { price: 1 };
        break;
      case 'price_desc':
        sortObj = { price: -1 };
        break;
      case 'rating':
        sortObj = { ratingAvg: -1, ratingCount: -1 };
        break;
      case 'popular':
        sortObj = { soldCount: -1, createdAt: -1 };
        break;
      case 'discount':
        sortObj = { discountPercent: -1 };
        break;
      default:
        sortObj = { createdAt: -1 };
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug icon color')
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  })
);

// Export products CSV (Admin or Store Manager)
router.get(
  '/export-csv',
  authenticate,
  authorize('store_manager'),
  asyncHandler(async (_req: Request, res: Response) => {
    const products = await Product.find().populate('category', 'name').sort({ createdAt: -1 });
    const header = 'ID,Name,Category,Price,DiscountPercent,Unit,Stock,EcoBadges,CarbonSavedKg,Active\n';
    const rows = products
      .map((p) => {
        const catName = (p.category as unknown as { name?: string })?.name || '';
        const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
        return [
          p._id,
          esc(p.name),
          esc(catName),
          p.price,
          p.discountPercent,
          p.unit,
          p.stock,
          esc(p.ecoBadges.join('|')),
          p.carbonSavedKg,
          p.isActive,
        ].join(',');
      })
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=greencart-products.csv');
    res.send(header + rows);
  })
);

// Public GET single product by ID or slug
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const idOrSlug = String(req.params.id);
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: idOrSlug };

    const product = await Product.findOne(query).populate('category', 'name slug icon color');
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    res.json({ success: true, product });
  })
);

// CREATE Product — ADMIN ONLY (Store managers and customers get 403)
router.post(
  '/',
  authenticate,
  authorize('admin'),
  uploadProductImages.array('images', 5),
  asyncHandler(async (req: Request, res: Response) => {
    const {
      name,
      description,
      category,
      price,
      discountPercent,
      unit,
      stock,
      lowStockThreshold,
      imageUrls,
      images: bodyImages,
      ecoBadges,
      carbonSavedKg,
      expiryDate,
      tags,
      isFeatured,
      isDealOfTheDay,
      dealExpiresAt,
      isActive,
    } = req.body;

    if (!name || !description || !category || price === undefined) {
      throw new AppError('Name, description, category, and price are required.', 400);
    }

    const categoryDoc = mongoose.Types.ObjectId.isValid(category)
      ? await Category.findById(category)
      : await Category.findOne({ slug: String(category).toLowerCase() });

    if (!categoryDoc) {
      throw new AppError('Selected category does not exist.', 400);
    }

    const uploadedFiles = (req.files as Express.Multer.File[]) || [];
    const uploadedPaths = uploadedFiles.map((f) => `/uploads/${f.filename}`);
    const fallbackUrls = parseArrayField(imageUrls || bodyImages);
    const allImages = [...uploadedPaths, ...fallbackUrls];

    const parsedBadges = parseArrayField(ecoBadges) as EcoBadge[];

    const product = await Product.create({
      name: String(name).trim(),
      slug: makeSlug(String(name)),
      description: String(description).trim(),
      category: categoryDoc._id,
      price: Number(price),
      discountPercent: Number(discountPercent) || 0,
      unit: (unit as ProductUnit) || 'kg',
      stock: Number(stock) || 0,
      lowStockThreshold: Number(lowStockThreshold) || 10,
      images: allImages,
      ecoBadges: parsedBadges.length > 0 ? parsedBadges : ['plastic_free'],
      carbonSavedKg: carbonSavedKg !== undefined ? Number(carbonSavedKg) : 0.4,
      expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      tags: parseArrayField(tags),
      isFeatured: isFeatured === true || isFeatured === 'true',
      isDealOfTheDay: isDealOfTheDay === true || isDealOfTheDay === 'true',
      dealExpiresAt: dealExpiresAt ? new Date(dealExpiresAt) : undefined,
      isActive: isActive === undefined ? true : isActive === true || isActive === 'true',
      createdBy: req.user!._id,
    });

    const populated = await product.populate('category', 'name slug icon color');

    if (product.stock > 0) {
      await Inventory.create({
        product: product._id,
        type: 'stock_in',
        quantityChange: product.stock,
        previousStock: 0,
        newStock: product.stock,
        reason: 'Initial product creation',
        status: 'completed',
        performedBy: req.user!._id,
      });
    }

    await Notification.create({
      targetRole: 'all',
      title: 'Fresh Arrival on GreenCart!',
      message: `${product.name} is now available in ${categoryDoc.name}.`,
      type: 'product',
      link: `/customer?tab=shop&product=${product._id}`,
    });

    await logAudit(req, 'CREATE_PRODUCT', 'Product', String(product._id), {
      name: product.name,
      price: product.price,
      stock: product.stock,
    });

    // Real-time broadcast so Home page and Customer Dashboard update immediately
    emitEvent('product:created', populated);

    res.status(201).json({
      success: true,
      message: 'Grocery product created and published live!',
      product: populated,
    });
  })
);

// Bulk import products via CSV rows JSON (ADMIN ONLY)
router.post(
  '/bulk-import',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError('Provide a non-empty array of grocery items to import.', 400);
    }

    const categories = await Category.find();
    const catByName = new Map(categories.map((c) => [c.name.toLowerCase(), c._id]));
    const fallbackCat = categories[0]?._id;
    if (!fallbackCat) {
      throw new AppError('Create at least one category before bulk importing products.', 400);
    }

    const created = [];
    for (const row of items) {
      if (!row.name || row.price === undefined) continue;
      const catId =
        (row.category && catByName.get(String(row.category).trim().toLowerCase())) || fallbackCat;
      const prod = await Product.create({
        name: String(row.name).trim(),
        slug: makeSlug(String(row.name)),
        description: String(row.description || `${row.name} - sustainably sourced grocery item.`),
        category: catId,
        price: Number(row.price),
        discountPercent: Number(row.discountPercent) || 0,
        unit: row.unit || 'kg',
        stock: Number(row.stock) || 0,
        images: row.imageUrl ? [String(row.imageUrl)] : [],
        ecoBadges: Array.isArray(row.ecoBadges) && row.ecoBadges.length ? row.ecoBadges : ['organic'],
        carbonSavedKg: Number(row.carbonSavedKg) || 0.5,
        isFeatured: Boolean(row.isFeatured),
        isActive: true,
        createdBy: req.user!._id,
      });
      await prod.populate('category', 'name slug icon color');
      created.push(prod);
      emitEvent('product:created', prod);
    }

    await logAudit(req, 'BULK_IMPORT_PRODUCTS', 'Product', undefined, { count: created.length });

    res.status(201).json({
      success: true,
      message: `Imported ${created.length} grocery products.`,
      products: created,
    });
  })
);

// UPDATE Product — ADMIN (full edit) or STORE_MANAGER (stock, price, discountPercent, isActive, expiryDate)
router.put(
  '/:id',
  authenticate,
  authorize('store_manager'),
  uploadProductImages.array('images', 5),
  asyncHandler(async (req: Request, res: Response) => {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    const previousStock = product.stock;
    const isAdmin = req.user!.role === 'admin';

    // Fields both Admin and Store Manager can update
    if (req.body.price !== undefined) product.price = Number(req.body.price);
    if (req.body.discountPercent !== undefined)
      product.discountPercent = Number(req.body.discountPercent);
    if (req.body.stock !== undefined) product.stock = Math.max(0, Number(req.body.stock));
    if (req.body.isActive !== undefined)
      product.isActive = req.body.isActive === true || req.body.isActive === 'true';
    if (req.body.expiryDate !== undefined)
      product.expiryDate = req.body.expiryDate ? new Date(req.body.expiryDate) : undefined;

    // Admin-exclusive product fields
    if (isAdmin) {
      if (req.body.name) product.name = String(req.body.name).trim();
      if (req.body.description) product.description = String(req.body.description).trim();
      if (req.body.category) product.category = req.body.category;
      if (req.body.unit) product.unit = req.body.unit;
      if (req.body.lowStockThreshold !== undefined)
        product.lowStockThreshold = Number(req.body.lowStockThreshold);
      if (req.body.carbonSavedKg !== undefined)
        product.carbonSavedKg = Number(req.body.carbonSavedKg);
      if (req.body.ecoBadges !== undefined)
        product.ecoBadges = parseArrayField(req.body.ecoBadges) as EcoBadge[];
      if (req.body.tags !== undefined) product.tags = parseArrayField(req.body.tags);
      if (req.body.isFeatured !== undefined)
        product.isFeatured = req.body.isFeatured === true || req.body.isFeatured === 'true';
      if (req.body.isDealOfTheDay !== undefined)
        product.isDealOfTheDay =
          req.body.isDealOfTheDay === true || req.body.isDealOfTheDay === 'true';
      if (req.body.dealExpiresAt !== undefined)
        product.dealExpiresAt = req.body.dealExpiresAt ? new Date(req.body.dealExpiresAt) : undefined;

      const uploadedFiles = (req.files as Express.Multer.File[]) || [];
      const uploadedPaths = uploadedFiles.map((f) => `/uploads/${f.filename}`);
      const existingOrUrls =
        req.body.imageUrls !== undefined || req.body.images !== undefined
          ? parseArrayField(req.body.imageUrls || req.body.images)
          : product.images;

      if (uploadedPaths.length > 0 || req.body.imageUrls !== undefined || req.body.images !== undefined) {
        product.images = [...existingOrUrls, ...uploadedPaths];
      }
    }

    await product.save();
    const populated = await product.populate('category', 'name slug icon color');

    if (product.stock !== previousStock) {
      const diff = product.stock - previousStock;
      await Inventory.create({
        product: product._id,
        type: diff > 0 ? 'stock_in' : 'adjustment',
        quantityChange: diff,
        previousStock,
        newStock: product.stock,
        reason: `Updated by ${req.user!.role}`,
        status: 'completed',
        performedBy: req.user!._id,
      });
    }

    await logAudit(req, 'UPDATE_PRODUCT', 'Product', String(product._id), {
      name: product.name,
      price: product.price,
      stock: product.stock,
    });

    emitEvent('product:updated', populated);

    res.json({
      success: true,
      message: 'Product updated successfully.',
      product: populated,
    });
  })
);

// DELETE Product — ADMIN ONLY
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    await logAudit(req, 'DELETE_PRODUCT', 'Product', String(req.params.id), {
      name: product.name,
    });

    emitEvent('product:deleted', { id: String(req.params.id) });

    res.json({
      success: true,
      message: 'Product deleted successfully.',
    });
  })
);

export default router;
