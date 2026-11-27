import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AccessTokenPayload {
  sub: string;      // User ID
  sid: string;      // Session ID
  role: string;     // User Role
  type: 'access';
}

/**
 * Generates a cryptographically secure 256-bit (32 bytes) opaque random token
 * used for Refresh Tokens, Email Verification Tokens, and Password Reset Tokens.
 */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Generates a 6-digit numeric OTP code for instant email verification.
 */
export function generateNumericOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Computes a SHA-256 hash of a plaintext opaque token for safe database persistence.
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token.trim()).digest('hex');
}

/**
 * Hashes an IP address using SHA-256 with an environment salt for privacy compliance (GDPR / ANFR-2).
 */
export function hashIp(ip?: string): string | null {
  if (!ip) return null;
  const salt = process.env.IP_SALT || 'nutrifit-ip-salt-2026';
  return crypto.createHash('sha256').update(`${ip}-${salt}`).digest('hex').substring(0, 16);
}

/**
 * Issues a short-lived (15 min) JWT Access Token bound to the user and their specific session ID.
 */
export function generateAccessToken(userId: string, sessionId: string, role: string): string {
  return jwt.sign(
    {
      sub: userId,
      sid: sessionId,
      role,
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    {
      expiresIn: (env.JWT_ACCESS_EXPIRY || '15m') as any,
    }
  );
}

/**
 * Verifies and decodes a JWT Access Token.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as any;
  if (payload.type && payload.type !== 'access') {
    throw new Error('INVALID_TOKEN_TYPE');
  }
  return {
    sub: payload.sub || payload.userId,
    sid: payload.sid || '',
    role: payload.role || 'USER',
    type: 'access',
  };
}
