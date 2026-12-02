import mongoose, { Document, Schema } from 'mongoose';

export type OrderStatus = 'Placed' | 'Packed' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
export type PaymentMethod = 'cod' | 'stripe_test' | 'razorpay_test' | 'wallet';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  name: string;
  image: string;
  unit: string;
  price: number;
  discountPercent: number;
  quantity: number;
  carbonSavedKg: number;
}

export interface IOrderStatusHistory {
  status: OrderStatus;
  note?: string;
  updatedBy?: mongoose.Types.ObjectId;
  timestamp: Date;
}

export interface IOrder extends Document {
  orderNumber: string;
  user: mongoose.Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  statusHistory: IOrderStatusHistory[];
  deliveryAddress: {
    label?: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  deliverySlot: string;
  deliveryZone?: string;
  assignedStaff?: string;
  totalCarbonSavedKg: number;
  greenPointsEarned: number;
  isRefunded: boolean;
  refundReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true },
        image: { type: String, default: '' },
        unit: { type: String, required: true },
        price: { type: Number, required: true },
        discountPercent: { type: Number, default: 0 },
        quantity: { type: Number, required: true, min: 1 },
        carbonSavedKg: { type: Number, default: 0 },
      },
    ],
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    shippingFee: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    couponCode: { type: String },
    paymentMethod: {
      type: String,
      enum: ['cod', 'stripe_test', 'razorpay_test', 'wallet'],
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    status: {
      type: String,
      enum: ['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'],
      default: 'Placed',
    },
    statusHistory: [
      {
        status: {
          type: String,
          enum: ['Placed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'],
          required: true,
        },
        note: { type: String },
        updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    deliveryAddress: {
      label: { type: String, default: 'Home' },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    deliverySlot: { type: String, required: true, default: 'Morning (8 AM - 11 AM)' },
    deliveryZone: { type: String, default: 'Central Eco Zone' },
    assignedStaff: { type: String, default: '' },
    totalCarbonSavedKg: { type: Number, default: 0 },
    greenPointsEarned: { type: Number, default: 0 },
    isRefunded: { type: Boolean, default: false },
    refundReason: { type: String },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', orderSchema);
