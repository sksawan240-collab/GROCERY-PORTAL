import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, IUser, UserRole } from '../models/User';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

interface JwtPayload {
  id: string;
  role: UserRole;
}

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;

    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    } catch {
      throw new AppError('Invalid or expired session token. Please log in again.', 401);
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      throw new AppError('User account no longer exists.', 401);
    }

    if (user.isBlocked || !user.isActive) {
      throw new AppError('Your account has been deactivated or blocked. Contact support.', 403);
    }

    req.user = user;
    next();
  }
);

export const optionalAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;

    if (token) {
      try {
        const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
        const user = await User.findById(decoded.id);
        if (user && !user.isBlocked && user.isActive) {
          req.user = user;
        }
      } catch {
        // Ignore invalid token for optional auth
      }
    }
    next();
  }
);

/**
 * Role guard with ADMIN inheriting all Store Manager and Customer permissions.
 */
export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }

    // Admin has ALL permissions of Store Manager and Customer, plus exclusive admin powers.
    if (req.user.role === 'admin') {
      next();
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. Role '${req.user.role}' is not permitted to perform this action.`,
          403
        )
      );
      return;
    }

    next();
  };
}

/**
 * Strict Admin-only guard (still identical since only 'admin' passes, kept explicit for clarity).
 */
export const adminOnly = authorize('admin');
