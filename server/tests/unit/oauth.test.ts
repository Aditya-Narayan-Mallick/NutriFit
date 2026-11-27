import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';
import { prisma } from '../../src/config/prisma.js';
import { OAuthProvider, DeviceType } from '@prisma/client';
import { generateAccessToken } from '../../src/utils/crypto.utils.js';

describe('OAuth & Google Sign-In Flow (AR-3.1 - AR-3.5)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);
  });

  describe('POST /api/auth/oauth/google', () => {
    it('rejects requests without idToken', async () => {
      const res = await request(app)
        .post('/api/auth/oauth/google')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('TOKEN_REQUIRED');
    });

    it('authenticates existing linked Google OAuth account', async () => {
      const mockOAuth = {
        id: 'oauth-1',
        provider: OAuthProvider.GOOGLE,
        providerUserId: 'google-sub-123',
        user: {
          id: 'user-google-1',
          email: 'googleathlete@example.com',
          role: 'USER',
          profile: { name: 'Google Athlete' },
        },
      };

      vi.spyOn(prisma.oAuthAccount, 'findUnique').mockResolvedValue(mockOAuth as any);
      vi.spyOn(prisma.session, 'create').mockResolvedValue({
        id: 'session-g-1',
        userId: 'user-google-1',
      } as any);

      const res = await request(app)
        .post('/api/auth/oauth/google')
        .send({
          idToken: 'mock-google-token:google-sub-123:googleathlete@example.com:verified',
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/successful/i);
      expect(res.body.user.email).toBe('googleathlete@example.com');
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('returns refresh token in body for mobile client', async () => {
      const mockOAuth = {
        id: 'oauth-1',
        provider: OAuthProvider.GOOGLE,
        providerUserId: 'google-sub-123',
        user: {
          id: 'user-google-1',
          email: 'googleathlete@example.com',
          role: 'USER',
          profile: null,
        },
      };

      vi.spyOn(prisma.oAuthAccount, 'findUnique').mockResolvedValue(mockOAuth as any);
      vi.spyOn(prisma.session, 'create').mockResolvedValue({
        id: 'session-g-2',
        userId: 'user-google-1',
      } as any);

      const res = await request(app)
        .post('/api/auth/oauth/google')
        .set('x-client', 'mobile')
        .send({
          idToken: 'mock-google-token:google-sub-123:googleathlete@example.com:verified',
        });

      expect(res.status).toBe(200);
      expect(res.body.refreshToken).toBeDefined();
      expect(typeof res.body.refreshToken).toBe('string');
    });

    it('links Google account to existing user with verified email (AR-3.3)', async () => {
      vi.spyOn(prisma.oAuthAccount, 'findUnique').mockResolvedValue(null);
      const existingUser = {
        id: 'existing-user-1',
        email: 'verifieduser@example.com',
        isEmailVerified: true,
        role: 'USER',
        profile: { name: 'Verified User' },
      };
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(existingUser as any);
      const createOAuthSpy = vi.spyOn(prisma.oAuthAccount, 'create').mockResolvedValue({} as any);
      vi.spyOn(prisma.session, 'create').mockResolvedValue({ id: 'sess-link-1' } as any);
      vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

      const res = await request(app)
        .post('/api/auth/oauth/google')
        .send({
          idToken: 'mock-google-token:google-sub-999:verifieduser@example.com:verified',
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/linked/i);
      expect(createOAuthSpy).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: 'existing-user-1',
          provider: OAuthProvider.GOOGLE,
          providerUserId: 'google-sub-999',
        }),
      });
    });

    it('refuses auto-linking if existing user email is unverified (AR-3.3 security anti-hijack)', async () => {
      vi.spyOn(prisma.oAuthAccount, 'findUnique').mockResolvedValue(null);
      const unverifiedUser = {
        id: 'unverified-user-1',
        email: 'unverifieduser@example.com',
        isEmailVerified: false,
        role: 'USER',
      };
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(unverifiedUser as any);

      const res = await request(app)
        .post('/api/auth/oauth/google')
        .send({
          idToken: 'mock-google-token:google-sub-444:unverifieduser@example.com:verified',
        });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('ACCOUNT_LINKING_REQUIRED');
    });

    it('registers and provisions a new user when no matching account exists', async () => {
      vi.spyOn(prisma.oAuthAccount, 'findUnique').mockResolvedValue(null);
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(null);

      const newUserCreated = {
        id: 'brand-new-user-1',
        email: 'newgoogleuser@example.com',
        role: 'USER',
        isEmailVerified: true,
      };

      vi.spyOn(prisma, '$transaction').mockImplementation(async (callback: any) => {
        const txMock = {
          user: { create: vi.fn().mockResolvedValue(newUserCreated) },
          oAuthAccount: { create: vi.fn().mockResolvedValue({}) },
          meal: { create: vi.fn().mockResolvedValue({}) },
          nutrient: { findMany: vi.fn().mockResolvedValue([{ id: 'n-1', code: 'FIBER' }]) },
          userNutrientSelection: { create: vi.fn().mockResolvedValue({}) },
        };
        return callback(txMock);
      });

      vi.spyOn(prisma.session, 'create').mockResolvedValue({ id: 'sess-new-1' } as any);
      vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);

      const res = await request(app)
        .post('/api/auth/oauth/google')
        .send({
          idToken: 'mock-google-token:google-new-id:newgoogleuser@example.com:verified',
        });

      expect(res.status).toBe(201);
      expect(res.body.message).toMatch(/registered successfully/i);
      expect(res.body.requiresOnboarding).toBe(true);
      expect(res.body.user.email).toBe('newgoogleuser@example.com');
    });
  });

  describe('DELETE /api/auth/oauth/:provider (AR-3.5 Unlinking Safety)', () => {
    it('prevents unlinking if user has no password and only one provider', async () => {
      const mockUser = {
        id: 'oauth-only-user',
        passwordHash: null,
        oauthAccounts: [{ provider: OAuthProvider.GOOGLE }],
      };
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(mockUser as any);
      const token = generateAccessToken('oauth-only-user', 's-123', 'USER');

      const res = await request(app)
        .delete('/api/auth/oauth/GOOGLE')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('CANNOT_UNLINK_LAST_METHOD');
    });

    it('allows unlinking when user has a password set', async () => {
      const mockUser = {
        id: 'hybrid-user',
        passwordHash: 'argon2-hashed-password',
        oauthAccounts: [{ provider: OAuthProvider.GOOGLE }],
      };
      vi.spyOn(prisma.user, 'findUnique').mockResolvedValue(mockUser as any);
      vi.spyOn(prisma.oAuthAccount, 'deleteMany').mockResolvedValue({ count: 1 });
      vi.spyOn(prisma.auditLog, 'create').mockResolvedValue({} as any);
      const token = generateAccessToken('hybrid-user', 's-456', 'USER');

      const res = await request(app)
        .delete('/api/auth/oauth/GOOGLE')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/successfully unlinked/i);
    });
  });
});
