import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const isBypass = (req: any) => {
  if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
    return true;
  }
  const ip = req.ip || req.socket.remoteAddress;
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
};

/**
 * Strict rate limiter for authentication routes (login, register, refresh)
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many authentication attempts from this IP address. Please wait 15 minutes before trying again.',
  },
  skip: isBypass,
});

/**
 * Rate limiter for forgot-password requests (AR-5.1, AR-8.1)
 */
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many password reset requests. Please wait 15 minutes before requesting another link.',
  },
  skip: isBypass,
});

/**
 * Rate limiter for resending verification emails (AR-4.3, AR-8.1)
 */
export const resendVerificationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: env.NODE_ENV === 'test' ? 1000 : 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Maximum verification email limit reached (3 per hour). Please check your spam folder.',
  },
  skip: isBypass,
});

/**
 * Rate limiter for demo account creation (AR-6.4)
 */
export const demoLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: env.NODE_ENV === 'test' ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Demo account creation limit reached from this IP address. Please try again later.',
  },
  skip: isBypass,
});
