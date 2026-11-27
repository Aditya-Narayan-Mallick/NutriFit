import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';
import { prisma } from '../../src/config/prisma.js';
import { hashToken, generateOpaqueToken } from '../../src/utils/crypto.utils.js';

describe('Step 3: Password Recovery, Email Verification & Sandbox (AR-4, AR-5, AR-6)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('BREVO_API_KEY', '');
  });

  describe('Password Reset Flow (AR-5.1 - AR-5.4)', () => {
    it('returns generic response for unknown email on forgot-password (AR-5.1 anti-enumeration)', async () => {
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'nonexistent@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/if an account exists/i);
    });

    it('creates a hashed single-use token on valid forgot-password request', async () => {
      const mockUser = { id: 'user-reset-1', email: 'athlete@example.com' };
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(mockUser as any);
      vi.spyOn(prisma.passwordResetToken, 'updateMany').mockResolvedValue({ count: 1 });
      const createTokenSpy = vi.spyOn(prisma.passwordResetToken, 'create').mockResolvedValue({} as any);
      vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

      const res = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'athlete@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/if an account exists/i);
      expect(createTokenSpy).toHaveBeenCalledWith({
        data: {
          userId: 'user-reset-1',
          tokenHash: expect.any(String),
          expiresAt: expect.any(Date),
        },
      });
    });

    it('rejects expired or used reset tokens', async () => {
      vi.spyOn(prisma.passwordResetToken, 'findUnique').mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: 'expired-or-invalid-token',
          password: 'NewStrongPassword123!',
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_RESET_TOKEN');
    });

    it('successfully resets password and revokes all active sessions (AR-5.4)', async () => {
      const rawToken = generateOpaqueToken();
      const mockResetRecord = {
        id: 'reset-rec-1',
        userId: 'user-target-1',
        usedAt: null,
        expiresAt: new Date(Date.now() + 100000),
        user: { id: 'user-target-1', email: 'reset@example.com' },
      };

      vi.spyOn(prisma.passwordResetToken, 'findUnique').mockResolvedValue(mockResetRecord as any);
      vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
        return cb({
          user: { update: vi.fn().mockResolvedValue({}) },
          passwordResetToken: { update: vi.fn().mockResolvedValue({}) },
        });
      });
      const revokeSpy = vi.spyOn(prisma.session, 'updateMany').mockResolvedValue({ count: 3 });
      vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

      const res = await request(app)
        .post('/api/auth/reset-password')
        .send({
          token: rawToken,
          password: 'BrandNewSecurePassword123!',
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/successfully reset/i);
      // All user sessions must be revoked!
      expect(revokeSpy).toHaveBeenCalledWith({
        where: { userId: 'user-target-1', revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });

  describe('Email Verification Flow (AR-4.1 - AR-4.3)', () => {
    it('verifies user email with valid single-use token', async () => {
      const rawToken = generateOpaqueToken();
      const mockRecord = {
        id: 'verify-rec-1',
        userId: 'unverified-user-1',
        usedAt: null,
        expiresAt: new Date(Date.now() + 500000),
      };

      vi.spyOn(prisma.emailVerificationToken, 'findUnique').mockResolvedValue(mockRecord as any);
      vi.spyOn(prisma, '$transaction').mockImplementation(async (cb: any) => {
        return cb({
          user: { update: vi.fn().mockResolvedValue({}) },
          emailVerificationToken: { update: vi.fn().mockResolvedValue({}) },
        });
      });
      vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

      const res = await request(app)
        .post('/api/auth/verify-email')
        .send({ token: rawToken });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/verified successfully/i);
    });

    it('rejects invalid or expired email verification tokens', async () => {
      vi.spyOn(prisma.emailVerificationToken, 'findUnique').mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/verify-email')
        .send({ token: 'bogus-token' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_VERIFICATION_TOKEN');
    });

    it('returns generic response on resend-verification (AR-4.3 anti-enumeration)', async () => {
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/resend-verification')
        .send({ email: 'somebody@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/if an unverified account exists/i);
    });
  });

  describe('Demo Sandbox Creation (AR-6.1 - AR-6.4)', () => {
    it('creates an ephemeral demo user with role USER and active session', async () => {
      const mockDemoUser = {
        id: 'sandbox-user-1',
        email: 'demo-abcd@sandbox.nutrifit.io',
        role: 'USER',
        isDemo: true,
      };

      vi.spyOn(prisma, '$transaction').mockResolvedValue(mockDemoUser as any);
      vi.spyOn(prisma.session, 'create').mockResolvedValue({
        id: 'sandbox-session-1',
        familyId: 'sandbox-family-1',
        deviceType: 'WEB',
        deviceLabel: 'Demo Sandbox Session',
        expiresAt: new Date(Date.now() + 500000),
        createdAt: new Date(),
      } as any);
      vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

      const res = await request(app).post('/api/auth/demo');

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
      expect(res.body.user.isDemo).toBe(true);
      expect(res.body.token).toBeDefined();

      const setCookies = res.header['set-cookie'] || [];
      expect(setCookies.some((c: string) => c.includes('refreshToken='))).toBe(true);
    });
  });
});
