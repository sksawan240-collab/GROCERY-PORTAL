import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

export type UserRole = 'admin' | 'store_manager' | 'customer';

export interface IAddress {
  _id?: mongoose.Types.ObjectId;
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  avatar?: string;
  isBlocked: boolean;
  isActive: boolean;
  addresses: IAddress[];
  loyaltyPoints: number;
  carbonSavedKg: number;
  walletBalance: number;
  referralCode: string;
  referredBy?: string;
  resetOtp?: string;
  resetOtpExpires?: Date;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const addressSchema = new Schema<IAddress>(
  {
    label: { type: String, required: true, trim: true, default: 'Home' },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    postalCode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true, default: 'India' },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ['admin', 'store_manager', 'customer'],
      default: 'customer',
      required: true,
    },
    avatar: { type: String, default: '' },
    isBlocked: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    addresses: { type: [addressSchema], default: [] },
    loyaltyPoints: { type: Number, default: 0, min: 0 },
    carbonSavedKg: { type: Number, default: 0, min: 0 },
    walletBalance: { type: Number, default: 0, min: 0 },
    referralCode: { type: String, unique: true, sparse: true },
    referredBy: { type: String },
    resetOtp: { type: String, select: false },
    resetOtpExpires: { type: Date, select: false },
    lastLogin: { type: Date },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.referralCode) {
    const prefix = this.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'GREEN';
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.referralCode = `${prefix}${rand}`;
  }
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
