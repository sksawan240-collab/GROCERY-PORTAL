import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { z } from 'zod';
import { User } from '../models/User';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { authenticate } from '../middleware/auth';
import { sendEmail } from '../utils/email';

const router = Router();

function signToken(userId: string, role: string): string {
  return jwt.sign({ id: userId, role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().min(6, 'Valid phone number is required').max(20),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.string().optional(),
  address: z
    .object({
      label: z.string().optional(),
      street: z.string().trim().min(2),
      city: z.string().trim().min(2),
      state: z.string().trim().min(2),
      postalCode: z.string().trim().min(3),
      country: z.string().trim().optional(),
    })
    .optional(),
  referralCode: z.string().trim().optional(),
});

// Public registration — STRICTLY customer only
router.post(
  '/register',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('; '), 400);
    }

    const { name, email, phone, password, role, address, referralCode } = parsed.data;

    // Reject any attempt to register with a non-customer role
    if (role && role.toLowerCase() !== 'customer') {
      throw new AppError(
        'Public registration is allowed strictly for customers. Admin and Store Manager accounts cannot self-register.',
        403
      );
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    let referredBy: string | undefined;
    if (referralCode) {
      const referrer = await User.findOne({ referralCode: referralCode.toUpperCase() });
      if (referrer) {
        referredBy = referrer.referralCode;
        referrer.loyaltyPoints += 50;
        await referrer.save();
      }
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone,
      password,
      role: 'customer', // Hardcoded customer role
      addresses: address
        ? [{ ...address, label: address.label || 'Home', country: address.country || 'India', isDefault: true }]
        : [],
      referredBy,
      loyaltyPoints: referredBy ? 50 : 20, // Welcome eco bonus
    });

    res.status(201).json({
      success: true,
      message: 'Welcome to GreenCart! Registration successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  })
);

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

router.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.errors.map((e) => e.message).join('; '), 400);
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (user.isBlocked || !user.isActive) {
      throw new AppError('Your account is currently blocked or inactive. Please contact admin.', 403);
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(String(user._id), user.role);

    res.json({
      success: true,
      message: `Access Granted. Welcome back, ${user.name}!`,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        addresses: user.addresses,
        loyaltyPoints: user.loyaltyPoints,
        carbonSavedKg: user.carbonSavedKg,
        walletBalance: user.walletBalance,
        referralCode: user.referralCode,
      },
    });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        addresses: user.addresses,
        loyaltyPoints: user.loyaltyPoints,
        carbonSavedKg: user.carbonSavedKg,
        walletBalance: user.walletBalance,
        referralCode: user.referralCode,
        createdAt: user.createdAt,
      },
    });
  })
);

router.put(
  '/me',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { name, phone, avatar, addresses } = req.body;
    const user = await User.findById(req.user!._id);
    if (!user) throw new AppError('User not found', 404);

    if (name) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (avatar !== undefined) user.avatar = String(avatar).trim();
    if (Array.isArray(addresses)) user.addresses = addresses;

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        addresses: user.addresses,
        loyaltyPoints: user.loyaltyPoints,
        carbonSavedKg: user.carbonSavedKg,
        walletBalance: user.walletBalance,
        referralCode: user.referralCode,
      },
    });
  })
);

router.put(
  '/change-password',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      throw new AppError('Provide current password and a new password of at least 6 characters.', 400);
    }

    const user = await User.findById(req.user!._id).select('+password');
    if (!user) throw new AppError('User not found', 404);

    const valid = await user.comparePassword(String(currentPassword));
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400);
    }

    user.password = String(newPassword);
    await user.save();

    res.json({ success: true, message: 'Password updated successfully.' });
  })
);

router.post(
  '/forgot-password',
  asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email) throw new AppError('Email is required.', 400);

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      // Avoid user enumeration while returning clean message
      res.json({
        success: true,
        message: 'If an account exists for that email, a reset OTP has been sent.',
      });
      return;
    }

    const otp = String(crypto.randomInt(100000, 999999));
    user.resetOtp = crypto.createHash('sha256').update(otp).digest('hex');
    user.resetOtpExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    await sendEmail(
      user.email,
      'GreenCart Password Reset OTP',
      `<h2>GreenCart Password Reset</h2><p>Your 6-digit OTP is: <strong>${otp}</strong></p><p>It expires in 15 minutes.</p>`
    );

    res.json({
      success: true,
      message: 'Password reset OTP sent. Please check your email (or server logs in development).',
      ...(env.nodeEnv === 'development' ? { devOtpHint: otp } : {}),
    });
  })
);

router.post(
  '/reset-password',
  asyncHandler(async (req: Request, res: Response) => {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword || String(newPassword).length < 6) {
      throw new AppError('Email, 6-digit OTP, and new password (min 6 chars) are required.', 400);
    }

    const hashedOtp = crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
    const user = await User.findOne({
      email: String(email).toLowerCase().trim(),
      resetOtp: hashedOtp,
      resetOtpExpires: { $gt: new Date() },
    }).select('+resetOtp +resetOtpExpires');

    if (!user) {
      throw new AppError('Invalid or expired OTP.', 400);
    }

    user.password = String(newPassword);
    user.resetOtp = undefined;
    user.resetOtpExpires = undefined;
    await user.save();

    res.json({ success: true, message: 'Password reset successful. You can now log in.' });
  })
);

export default router;
