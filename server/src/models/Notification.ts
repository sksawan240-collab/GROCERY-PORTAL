import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  user?: mongoose.Types.ObjectId | null;
  targetRole?: 'admin' | 'store_manager' | 'customer' | 'all';
  title: string;
  message: string;
  type: 'order' | 'product' | 'promo' | 'system' | 'stock';
  isReadBy: mongoose.Types.ObjectId[];
  link?: string;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    targetRole: {
      type: String,
      enum: ['admin', 'store_manager', 'customer', 'all'],
      default: 'all',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['order', 'product', 'promo', 'system', 'stock'],
      default: 'system',
    },
    isReadBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    link: { type: String },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
