import mongoose, { Document, Schema } from 'mongoose';

export interface IBanner {
  title: string;
  subtitle: string;
  badge?: string;
  imageUrl?: string;
  ctaText: string;
  ctaLink: string;
  isActive: boolean;
}

export interface IStoreSettings extends Document {
  key: string;
  storeName: string;
  storeEmail: string;
  storePhone: string;
  storeAddress: string;
  currencySymbol: string;
  taxPercent: number;
  shippingFee: number;
  freeShippingThreshold: number;
  enableCod: boolean;
  enableStripeTest: boolean;
  enableRazorpayTest: boolean;
  deliveryZones: string[];
  deliverySlots: string[];
  heroHeadline: string;
  heroSubheadline: string;
  banners: IBanner[];
  updatedAt: Date;
}

const storeSettingsSchema = new Schema<IStoreSettings>(
  {
    key: { type: String, unique: true, default: 'default' },
    storeName: { type: String, default: 'GreenCart' },
    storeEmail: { type: String, default: 'support@greencart.eco' },
    storePhone: { type: String, default: '+1 (800) 555-0199' },
    storeAddress: { type: String, default: '42 Eco Valley Parkway, Green City' },
    currencySymbol: { type: String, default: '₹' },
    taxPercent: { type: Number, default: 5 },
    shippingFee: { type: Number, default: 30 },
    freeShippingThreshold: { type: Number, default: 500 },
    enableCod: { type: Boolean, default: true },
    enableStripeTest: { type: Boolean, default: true },
    enableRazorpayTest: { type: Boolean, default: true },
    deliveryZones: {
      type: [String],
      default: ['Central Eco Zone', 'North Valley', 'South Meadow', 'East Orchard', 'West Harbor'],
    },
    deliverySlots: {
      type: [String],
      default: [
        'Early Bird (6 AM - 8 AM)',
        'Morning (8 AM - 11 AM)',
        'Afternoon (12 PM - 3 PM)',
        'Evening (4 PM - 7 PM)',
        'Night Eco (7 PM - 9 PM)',
      ],
    },
    heroHeadline: {
      type: String,
      default: 'Farm-Fresh Organic Groceries, Zero-Plastic Delivery.',
    },
    heroSubheadline: {
      type: String,
      default:
        'Shop seasonal harvests directly from local sustainable farms. Every order plants hope and cuts carbon emissions.',
    },
    banners: {
      type: [
        {
          title: String,
          subtitle: String,
          badge: String,
          imageUrl: String,
          ctaText: String,
          ctaLink: String,
          isActive: { type: Boolean, default: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export const StoreSettings = mongoose.model<IStoreSettings>('StoreSettings', storeSettingsSchema);
