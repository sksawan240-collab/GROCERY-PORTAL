import { Router, Request, Response } from 'express';
import { Inventory } from '../models/Inventory';
import { Product } from '../models/Product';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';
import { emitEvent } from '../utils/socket';
import { logAudit } from '../utils/audit';

const router = Router();

router.get(
  '/',
  authenticate,
  authorize('store_manager'),
  asyncHandler(async (_req: Request, res: Response) => {
    const soon = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const [logs, lowStockProducts, expiringProducts, pendingRequests] = await Promise.all([
      Inventory.find()
        .populate('product', 'name unit stock')
        .populate('performedBy', 'name role')
        .sort({ createdAt: -1 })
        .limit(100),
      Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } })
        .populate('category', 'name')
        .sort({ stock: 1 }),
      Product.find({ expiryDate: { $exists: true, $ne: null, $lte: soon } })
        .populate('category', 'name')
        .sort({ expiryDate: 1 }),
      Inventory.find({ type: 'restock_request', status: 'pending' })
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
  })
);

router.post(
  '/',
  authenticate,
  authorize('store_manager'),
  asyncHandler(async (req: Request, res: Response) => {
    const { productId, type, quantity, reason } = req.body;
    const qty = Number(quantity);
    if (!productId || !type || !qty || qty <= 0 || !reason) {
      throw new AppError('Product, type, positive quantity, and reason are required.', 400);
    }

    const product = await Product.findById(productId);
    if (!product) throw new AppError('Product not found.', 404);

    const previousStock = product.stock;
    let newStock = previousStock;
    let quantityChange = qty;
    let status: 'completed' | 'pending' = 'completed';

    if (type === 'restock_request') {
      status = 'pending';
    } else if (type === 'stock_in') {
      newStock = previousStock + qty;
    } else if (type === 'stock_out' || type === 'wastage') {
      newStock = Math.max(0, previousStock - qty);
      quantityChange = -qty;
    } else if (type === 'adjustment') {
      newStock = Math.max(0, qty);
      quantityChange = newStock - previousStock;
    } else {
      throw new AppError('Invalid inventory action type.', 400);
    }

    if (status === 'completed') {
      product.stock = newStock;
      await product.save();
      emitEvent('product:updated', await product.populate('category', 'name slug icon color'));
    }

    const entry = await Inventory.create({
      product: product._id,
      type,
      quantityChange,
      previousStock,
      newStock,
      reason: String(reason).trim(),
      status,
      performedBy: req.user!._id,
    });

    await logAudit(req, `INVENTORY_${type.toUpperCase()}`, 'Inventory', String(entry._id), {
      product: product.name,
      quantityChange,
      newStock,
    });

    res.status(201).json({ success: true, message: 'Inventory record saved.', entry });
  })
);

// Admin resolves restock request from Store Manager
router.put(
  '/:id/resolve',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const { decision } = req.body; // 'approved' | 'rejected'
    const entry = await Inventory.findById(req.params.id);
    if (!entry || entry.type !== 'restock_request') {
      throw new AppError('Restock request not found.', 404);
    }
    if (entry.status !== 'pending') {
      throw new AppError('Restock request already resolved.', 400);
    }

    if (decision === 'approved') {
      const product = await Product.findById(entry.product);
      if (product) {
        entry.previousStock = product.stock;
        product.stock += Math.abs(entry.quantityChange);
        entry.newStock = product.stock;
        await product.save();
        emitEvent('product:updated', await product.populate('category', 'name slug icon color'));
      }
      entry.status = 'approved';
    } else {
      entry.status = 'rejected';
    }

    await entry.save();
    await logAudit(req, 'RESOLVE_RESTOCK_REQUEST', 'Inventory', String(entry._id), {
      decision: entry.status,
    });

    res.json({ success: true, message: `Restock request ${entry.status}.`, entry });
  })
);

export default router;
