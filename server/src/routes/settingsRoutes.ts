import { Router, Request, Response } from 'express';
import { StoreSettings } from '../models/StoreSettings';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { logAudit } from '../utils/audit';

const router = Router();

router.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    let settings = await StoreSettings.findOne({ key: 'default' });
    if (!settings) {
      settings = await StoreSettings.create({ key: 'default' });
    }
    res.json({ success: true, settings });
  })
);

router.put(
  '/',
  authenticate,
  authorize('admin'),
  asyncHandler(async (req: Request, res: Response) => {
    const settings = await StoreSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: req.body },
      { new: true, upsert: true }
    );
    await logAudit(req, 'UPDATE_STORE_SETTINGS', 'StoreSettings', String(settings._id));
    res.json({ success: true, message: 'Store settings updated.', settings });
  })
);

export default router;
