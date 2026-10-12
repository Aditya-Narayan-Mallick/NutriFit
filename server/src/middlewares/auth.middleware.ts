import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userRole?: string;
  user?: {
    id: string;
    role: string;
  };
}

export type AuthRequest = AuthenticatedRequest;

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  let token = req.cookies?.accessToken;
  if (!token && authHeader?.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (!token && authHeader) {
    token = authHeader;
  }

  if (!token) {
    res.status(401).json({
      code: 'UNAUTHORIZED',
      message: 'Authentication token required.',
    });
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
      userId: string;
      role: string;
      type?: string;
    };

    if (payload.type && payload.type !== 'access') {
      res.status(401).json({
        code: 'INVALID_TOKEN_TYPE',
        message: 'Invalid access token provided.',
      });
      return;
    }

    req.userId = payload.userId;
    req.userRole = payload.role;
    req.user = {
      id: payload.userId,
      role: payload.role,
    };
    next();
  } catch (error) {
    res.status(401).json({
      code: 'INVALID_TOKEN',
      message: 'Token is invalid or has expired.',
    });
  }
}

export const requireAuth = authenticate;
