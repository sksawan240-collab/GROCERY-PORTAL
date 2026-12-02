import { Router, Request, Response } from 'express';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { logAudit } from '../utils/audit';
import { emitEvent } from '../utils/socket';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    const [categories, productCounts] = await Promise.all([
      Category.find().sort({ sortOrder: 1, name: 1 }),
      Product.aggregate([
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
  })
);

// Admin only create category
router.post(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const { name, description, icon, color, image, sortOrder, isActive } = req.body;
    if (!name) throw new AppError('Category name is required.', 400);

    const slug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const category = await Category.create({
      name: String(name).trim(),
      slug,
      description: description || '',
      icon: icon || 'Leaf',
      color: color || '#22c55e',
      image: image || '',
      sortOrder: Number(sortOrder) || 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    await logAudit(req, 'CREATE_CATEGORY', 'Category', String(category._id), { name: category.name });
    emitEvent('category:updated', category);

    res.status(201).json({ success: true, message: 'Category created.', category });
  })
);

router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const category = await Category.findById(req.params.id);
    if (!category) throw new AppError('Category not found.', 404);

    const { name, description, icon, color, image, sortOrder, isActive } = req.body;
    if (name) {
      category.name = String(name).trim();
      category.slug = String(name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
    if (description !== undefined) category.description = description;
    if (icon !== undefined) category.icon = icon;
    if (color !== undefined) category.color = color;
    if (image !== undefined) category.image = image;
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder);
    if (isActive !== undefined) category.isActive = Boolean(isActive);

    await category.save();
    await logAudit(req, 'UPDATE_CATEGORY', 'Category', String(category._id), { name: category.name });
    emitEvent('category:updated', category);

    res.json({ success: true, message: 'Category updated.', category });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const linkedProducts = await Product.countDocuments({ category: req.params.id });
    if (linkedProducts > 0) {
      throw new AppError(
        `Cannot delete category with ${linkedProducts} active/existing product(s). Reassign them first.`,
        400
      );
    }

    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) throw new AppError('Category not found.', 404);

    await logAudit(req, 'DELETE_CATEGORY', 'Category', String(req.params.id), { name: category.name });
    emitEvent('category:updated', { deletedId: req.params.id });

    res.json({ success: true, message: 'Category deleted.' });
  })
);

export default router;
