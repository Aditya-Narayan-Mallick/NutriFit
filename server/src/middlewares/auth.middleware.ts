import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/crypto.utils.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  sessionId?: string;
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
    const payload = verifyAccessToken(token);

    req.userId = payload.sub;
    req.sessionId = payload.sid;
    req.userRole = payload.role;
    req.user = {
      id: payload.sub,
      role: payload.role,
    };
    next();
  } catch (error: any) {
    if (error?.message === 'INVALID_TOKEN_TYPE') {
      res.status(401).json({
        code: 'INVALID_TOKEN_TYPE',
        message: 'Invalid access token provided.',
      });
      return;
    }

    res.status(401).json({
      code: 'INVALID_TOKEN',
      message: 'Token is invalid or has expired.',
    });
  }
}

export const requireAuth = authenticate;
