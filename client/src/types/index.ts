export type UserRole = 'admin' | 'store_manager' | 'customer';

export interface Address {
  _id?: string;
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  avatar?: string;
  addresses: Address[];
  loyaltyPoints: number;
  carbonSavedKg: number;
  walletBalance: number;
  referralCode: string;
  isBlocked?: boolean;
  isActive?: boolean;
  createdAt?: string;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  icon: string;
  color: string;
  image?: string;
  isActive: boolean;
  sortOrder: number;
  productCount?: number;
}

export type EcoBadge =
  | 'organic'
  | 'plastic_free'
  | 'locally_sourced'
  | 'carbon_neutral'
  | 'fair_trade';

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  category: Category | string;
  price: number;
  discountPercent: number;
  unit: 'kg' | 'g' | 'litre' | 'ml' | 'pack' | 'piece' | 'dozen';
  stock: number;
  lowStockThreshold: number;
  images: string[];
  ecoBadges: EcoBadge[];
  carbonSavedKg: number;
  expiryDate?: string;
  tags: string[];
  isFeatured: boolean;
  isDealOfTheDay: boolean;
  dealExpiresAt?: string;
  isActive: boolean;
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CartState {
  items: CartItem[];
  appliedCoupon: { code: string; discountType: string; discountValue: number } | null;
  summary: {
    subtotal: number;
    discountAmount: number;
    taxAmount: number;
    shippingFee: number;
    totalAmount: number;
    totalCarbonSavedKg: number;
    freeShippingThreshold: number;
  };
}

export type OrderStatus = 'Placed' | 'Packed' | 'Out for Delivery' | 'Delivered' | 'Cancelled';

export interface Order {
  _id: string;
  orderNumber: string;
  user: { _id: string; name: string; email: string; phone?: string } | string;
  items: {
    product: string;
    name: string;
    image: string;
    unit: string;
    price: number;
    discountPercent: number;
    quantity: number;
    carbonSavedKg: number;
  }[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponCode?: string;
  paymentMethod: 'cod' | 'stripe_test' | 'razorpay_test' | 'wallet';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  status: OrderStatus;
  statusHistory: { status: OrderStatus; note?: string; timestamp: string }[];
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
  createdAt: string;
}

export interface StoreSettings {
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
  banners: {
    title: string;
    subtitle: string;
    badge?: string;
    imageUrl?: string;
    ctaText: string;
    ctaLink: string;
    isActive: boolean;
  }[];
}
