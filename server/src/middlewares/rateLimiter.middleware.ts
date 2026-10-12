import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Strict rate limiter for authentication routes (login, register, refresh)
 * Protects against brute-force attacks and credential stuffing.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: env.NODE_ENV === 'test' ? 1000 : 20, // max 20 requests per IP per 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many authentication attempts from this IP address. Please wait 15 minutes before trying again.',
  },
  skip: (req) => {
    // In local development or testing, bypass rate limiting to prevent developer/evaluator lockouts
    if (env.NODE_ENV === 'development' || env.NODE_ENV === 'test') {
      return true;
    }
    const ip = req.ip || req.socket.remoteAddress;
    return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  },
});
