import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import {
  generateOpaqueToken,
  hashToken,
  hashIp,
  generateAccessToken,
} from '../utils/crypto.utils.js';
import { logAuditEvent } from './audit.service.js';
import { DeviceType } from '@prisma/client';

export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface CreateSessionParams {
  userId: string;
  role: string;
  deviceType?: DeviceType;
  deviceLabel?: string;
  userAgent?: string;
  ip?: string;
}

export interface SessionResult {
  accessToken: string;
  refreshToken: string;
  session: {
    id: string;
    familyId: string;
    deviceType: DeviceType;
    deviceLabel: string | null;
    expiresAt: Date;
    createdAt: Date;
  };
}

/**
 * Creates a brand-new login session with a new rotation familyId.
 * Generates an opaque refresh token (stored hashed) and a bound JWT access token.
 */
export async function createSession(params: CreateSessionParams): Promise<SessionResult> {
  const familyId = crypto.randomUUID();
  const rawRefreshToken = generateOpaqueToken();
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
  const deviceType = params.deviceType || DeviceType.WEB;

  const session = await prisma.session.create({
    data: {
      userId: params.userId,
      familyId,
      tokenHash,
      deviceType,
      deviceLabel: params.deviceLabel || (deviceType === DeviceType.MOBILE ? 'Mobile App' : 'Web Browser'),
      userAgent: params.userAgent?.substring(0, 500) || null,
      ipHash: hashIp(params.ip),
      expiresAt,
    },
    select: {
      id: true,
      familyId: true,
      deviceType: true,
      deviceLabel: true,
      expiresAt: true,
      createdAt: true,
    },
  });

  const accessToken = generateAccessToken(params.userId, session.id, params.role);

  await logAuditEvent({
    userId: params.userId,
    event: 'LOGIN',
    ip: params.ip,
    userAgent: params.userAgent,
    meta: { sessionId: session.id, deviceType },
  });

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    session,
  };
}

/**
 * Rotates an existing refresh token with automatic reuse detection (AR-2.5, AR-2.6).
 * If a previously rotated or revoked token is presented, invalidates the entire session family.
 */
export async function rotateSession(
  rawRefreshToken: string,
  meta: { userAgent?: string; ip?: string }
): Promise<{
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; role: string; isEmailVerified: boolean };
}> {
  const tokenHash = hashToken(rawRefreshToken);

  const existingSession = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          isEmailVerified: true,
        },
      },
    },
  });

  if (!existingSession) {
    const error: any = new Error('Invalid refresh token.');
    error.code = 'INVALID_REFRESH_TOKEN';
    throw error;
  }

  // ─── REUSE DETECTION (AR-2.6) ──────────────────────────────────
  // If this token was already rotated (has replacedById) or revoked, revoke its entire family!
  if (existingSession.revokedAt != null || existingSession.replacedById != null) {
    await prisma.session.updateMany({
      where: {
        familyId: existingSession.familyId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    await logAuditEvent({
      userId: existingSession.userId,
      event: 'TOKEN_REUSE_DETECTED',
      ip: meta.ip,
      userAgent: meta.userAgent,
      meta: {
        familyId: existingSession.familyId,
        revokedSessionId: existingSession.id,
      },
    });

    const error: any = new Error('Security alert: Refresh token reuse detected. All sessions in this group have been terminated.');
    error.code = 'TOKEN_REUSE_DETECTED';
    throw error;
  }

  // Check expiration
  if (existingSession.expiresAt < new Date()) {
    await prisma.session.update({
      where: { id: existingSession.id },
      data: { revokedAt: new Date() },
    });
    const error: any = new Error('Refresh token has expired. Please sign in again.');
    error.code = 'REFRESH_TOKEN_EXPIRED';
    throw error;
  }

  // Issue new opaque token for rotation
  const newRawRefreshToken = generateOpaqueToken();
  const newTokenHash = hashToken(newRawRefreshToken);
  const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  // Atomic rotation transaction: create replacement session and mark previous as rotated
  const newSession = await prisma.$transaction(async (tx) => {
    const replacement = await tx.session.create({
      data: {
        userId: existingSession.userId,
        familyId: existingSession.familyId,
        tokenHash: newTokenHash,
        deviceType: existingSession.deviceType,
        deviceLabel: existingSession.deviceLabel,
        userAgent: meta.userAgent?.substring(0, 500) || existingSession.userAgent,
        ipHash: hashIp(meta.ip) || existingSession.ipHash,
        expiresAt: newExpiresAt,
      },
    });

    await tx.session.update({
      where: { id: existingSession.id },
      data: {
        revokedAt: new Date(),
        replacedById: replacement.id,
        lastUsedAt: new Date(),
      },
    });

    return replacement;
  });

  const accessToken = generateAccessToken(
    existingSession.userId,
    newSession.id,
    existingSession.user.role
  );

  return {
    accessToken,
    refreshToken: newRawRefreshToken,
    user: existingSession.user,
  };
}

/**
 * Revokes a single session by its ID (AR-2.8, AR-2.9).
 */
export async function revokeSession(sessionId: string, userId: string): Promise<boolean> {
  const result = await prisma.session.updateMany({
    where: {
      id: sessionId,
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });

  await logAuditEvent({
    userId,
    event: 'SESSION_REVOKED',
    meta: { sessionId },
  });

  return result.count > 0;
}

/**
 * Revokes all active sessions for a user (AR-2.8, AR-5.4).
 */
export async function revokeAllUserSessions(userId: string): Promise<number> {
  const result = await prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });

  await logAuditEvent({
    userId,
    event: 'ALL_SESSIONS_REVOKED',
    meta: { count: result.count },
  });

  return result.count;
}

/**
 * Lists all active (non-revoked and non-expired) sessions for the user's Devices view (AR-2.9).
 */
export async function getUserSessions(userId: string) {
  return prisma.session.findMany({
    where: {
      userId,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      deviceType: true,
      deviceLabel: true,
      userAgent: true,
      createdAt: true,
      lastUsedAt: true,
      expiresAt: true,
    },
    orderBy: {
      lastUsedAt: 'desc',
    },
  });
}
