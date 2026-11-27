import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  generateOpaqueToken,
  hashToken,
  hashIp,
  generateAccessToken,
  verifyAccessToken,
} from '../../src/utils/crypto.utils.js';
import {
  createSession,
  rotateSession,
  revokeSession,
  revokeAllUserSessions,
} from '../../src/services/session.service.js';
import { prisma } from '../../src/config/prisma.js';
import { DeviceType } from '@prisma/client';

describe('Crypto & Token Utilities (AR-2.4, AR-2.7)', () => {
  it('generates a 256-bit (64 hex characters) opaque token', () => {
    const token = generateOpaqueToken();
    expect(typeof token).toBe('string');
    expect(token.length).toBe(64);
    expect(/^[0-9a-f]{64}$/.test(token)).toBe(true);
  });

  it('hashes an opaque token deterministically with SHA-256', () => {
    const token = 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890';
    const hash1 = hashToken(token);
    const hash2 = hashToken(token);
    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64);
    expect(hash1).not.toBe(token);
  });

  it('anonymously hashes an IP address with salt (GDPR ANFR-2)', () => {
    const ip = '192.168.1.100';
    const hashed = hashIp(ip);
    expect(typeof hashed).toBe('string');
    expect(hashed?.length).toBe(16);
    expect(hashed).not.toContain('192.168');
  });

  it('issues and verifies a short-lived access token with bound session ID', () => {
    const userId = 'user-uuid-123';
    const sessionId = 'session-uuid-456';
    const role = 'USER';

    const token = generateAccessToken(userId, sessionId, role);
    const verified = verifyAccessToken(token);

    expect(verified.sub).toBe(userId);
    expect(verified.sid).toBe(sessionId);
    expect(verified.role).toBe(role);
    expect(verified.type).toBe('access');
  });
});

describe('Session Service Engine & Reuse Detection (AR-2.5, AR-2.6)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a new session and returns opaque refresh token + bound JWT', async () => {
    const mockSession = {
      id: 'session-1',
      familyId: 'family-1',
      deviceType: DeviceType.WEB,
      deviceLabel: 'Web Browser',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    };

    vi.spyOn(prisma.session, 'create').mockResolvedValue(mockSession as any);
    vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

    const result = await createSession({
      userId: 'test-user',
      role: 'USER',
      deviceType: DeviceType.WEB,
    });

    expect(result.refreshToken.length).toBe(64);
    expect(typeof result.accessToken).toBe('string');
    expect(result.session.id).toBe('session-1');
  });

  it('triggers REUSE DETECTION if an already-rotated token is presented', async () => {
    const token = generateOpaqueToken();
    const tokenHash = hashToken(token);

    const alreadyRotatedSession = {
      id: 'session-old',
      familyId: 'family-xyz',
      userId: 'user-xyz',
      revokedAt: new Date(), // Already revoked/rotated!
      replacedById: 'session-new',
      expiresAt: new Date(Date.now() + 50000),
      user: { id: 'user-xyz', email: 'compromised@nutrifit.io', role: 'USER', isEmailVerified: true },
    };

    vi.spyOn(prisma.session, 'findUnique').mockResolvedValue(alreadyRotatedSession as any);
    const updateManySpy = vi.spyOn(prisma.session, 'updateMany').mockResolvedValue({ count: 2 });
    vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

    await expect(rotateSession(token, { ip: '1.2.3.4' })).rejects.toThrow(
      /Refresh token reuse detected/i
    );

    // Assert that the ENTIRE family was revoked
    expect(updateManySpy).toHaveBeenCalledWith({
      where: { familyId: 'family-xyz', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('successfully rotates a valid refresh token', async () => {
    const token = generateOpaqueToken();
    const validSession = {
      id: 'session-active',
      familyId: 'family-abc',
      userId: 'user-abc',
      revokedAt: null,
      replacedById: null,
      expiresAt: new Date(Date.now() + 500000),
      deviceType: DeviceType.WEB,
      deviceLabel: 'Chrome',
      userAgent: 'Mozilla',
      ipHash: 'somehash',
      user: { id: 'user-abc', email: 'athlete@nutrifit.io', role: 'USER', isEmailVerified: true },
    };

    vi.spyOn(prisma.session, 'findUnique').mockResolvedValue(validSession as any);
    vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
      return cb({
        session: {
          create: vi.fn().mockResolvedValue({ id: 'session-replacement' }),
          update: vi.fn().mockResolvedValue({}),
        },
      });
    });

    const result = await rotateSession(token, { ip: '127.0.0.1' });

    expect(result.refreshToken.length).toBe(64);
    expect(result.refreshToken).not.toBe(token);
    expect(typeof result.accessToken).toBe('string');
    expect(result.user.email).toBe('athlete@nutrifit.io');
  });

  it('revokes an individual session', async () => {
    vi.spyOn(prisma.session, 'updateMany').mockResolvedValue({ count: 1 });
    vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

    const revoked = await revokeSession('sess-1', 'user-1');
    expect(revoked).toBe(true);
  });

  it('revokes all sessions on logout-all or password reset', async () => {
    vi.spyOn(prisma.session, 'updateMany').mockResolvedValue({ count: 4 });
    vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

    const count = await revokeAllUserSessions('user-1');
    expect(count).toBe(4);
  });
});
