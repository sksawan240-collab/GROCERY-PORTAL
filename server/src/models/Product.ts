import mongoose, { Document, Schema } from 'mongoose';

export type EcoBadge =
  | 'organic'
  | 'plastic_free'
  | 'locally_sourced'
  | 'carbon_neutral'
  | 'fair_trade';

export type ProductUnit = 'kg' | 'g' | 'litre' | 'ml' | 'pack' | 'piece' | 'dozen';

export interface IProduct extends Document {
  name: string;
  slug: string;
  description: string;
  category: mongoose.Types.ObjectId;
  price: number;
  discountPercent: number;
  unit: ProductUnit;
  stock: number;
  lowStockThreshold: number;
  images: string[];
  ecoBadges: EcoBadge[];
  carbonSavedKg: number;
  expiryDate?: Date;
  tags: string[];
  isFeatured: boolean;
  isDealOfTheDay: boolean;
  dealExpiresAt?: Date;
  isActive: boolean;
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    price: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 95 },
    unit: {
      type: String,
      enum: ['kg', 'g', 'litre', 'ml', 'pack', 'piece', 'dozen'],
      default: 'kg',
    },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    images: { type: [String], default: [] },
    ecoBadges: {
      type: [String],
      enum: ['organic', 'plastic_free', 'locally_sourced', 'carbon_neutral', 'fair_trade'],
      default: ['plastic_free'],
    },
    carbonSavedKg: { type: Number, default: 0.4, min: 0 },
    expiryDate: { type: Date },
    tags: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false },
    isDealOfTheDay: { type: Boolean, default: false },
    dealExpiresAt: { type: Date },
    isActive: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, isActive: 1, createdAt: -1 });

export const Product = mongoose.model<IProduct>('Product', productSchema);
