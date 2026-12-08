import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { PERMISSIONS } from '../constants/permissions';
import type { AuthenticatedAdmin } from '../types/auth.types';
import { HTTP_STATUS } from '../constants';
import { AppError } from '../utils/AppError';

/**
 * Allow Next.js server routes to call admin masters with INTERNAL_API_KEY
 * instead of a browser admin JWT.
 */
export function acceptInternalKeyAsAdmin(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const key = env.internalApiKey;
  if (!key) {
    next();
    return;
  }
  const header = req.header('x-internal-key')?.trim() ?? '';
  if (!header || header !== key) {
    next();
    return;
  }

  const admin: AuthenticatedAdmin = {
    adminUserId: 'internal',
    userId: 'internal',
    name: 'Internal service',
    email: 'internal@localhost',
    role: 'super_admin',
    permissions: [
      PERMISSIONS.CATEGORIES_READ,
      PERMISSIONS.CATEGORIES_CREATE,
      PERMISSIONS.CATEGORIES_UPDATE,
      PERMISSIONS.CATEGORIES_DELETE,
    ],
    status: 'active',
  };
  req.admin = admin;
  req.auth = {
    userId: 'internal',
    role: 'admin',
    adminUserId: 'internal',
  };
  next();
}

/** Use after acceptInternalKeyAsAdmin + optional authenticate — require admin somehow. */
export function requireAdminOrInternal(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (req.admin) {
    next();
    return;
  }
  next(new AppError('Admin access required', HTTP_STATUS.FORBIDDEN));
}
