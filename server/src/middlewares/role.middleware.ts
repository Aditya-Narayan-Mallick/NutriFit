import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware.js';
import { Role } from '@prisma/client';

export function requireRole(requiredRole: Role) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user || req.user.role !== requiredRole) {
      res.status(403).json({
        code: 'FORBIDDEN',
        message: `Forbidden: Requires ${requiredRole} privileges.`,
      });
      return;
    }
    next();
  };
}

export const requireAdmin = requireRole(Role.ADMIN);
