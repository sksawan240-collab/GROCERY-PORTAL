import mongoose, { Document, Schema } from 'mongoose';

export type InventoryActionType =
  | 'stock_in'
  | 'stock_out'
  | 'wastage'
  | 'restock_request'
  | 'adjustment';

export interface IInventory extends Document {
  product: mongoose.Types.ObjectId;
  type: InventoryActionType;
  quantityChange: number;
  previousStock: number;
  newStock: number;
  reason: string;
  status: 'completed' | 'pending' | 'approved' | 'rejected';
  performedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const inventorySchema = new Schema<IInventory>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    type: {
      type: String,
      enum: ['stock_in', 'stock_out', 'wastage', 'restock_request', 'adjustment'],
      required: true,
    },
    quantityChange: { type: Number, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['completed', 'pending', 'approved', 'rejected'],
      default: 'completed',
    },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

inventorySchema.index({ product: 1, createdAt: -1 });

export const Inventory = mongoose.model<IInventory>('Inventory', inventorySchema);
