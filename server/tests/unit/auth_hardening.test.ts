import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/server.js';
import { registerSchema } from '../../src/schemas/auth.schema.js';

describe('Phase 1 Auth Hardening: Password Entropy Validation', () => {
  it('should reject passwords shorter than 8 characters', () => {
    const res = registerSchema.safeParse({
      email: 'user@example.com',
      password: 'Pass1!',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().password?._errors).toContain('Password must be at least 8 characters long');
    }
  });

  it('should reject passwords lacking uppercase letters', () => {
    const res = registerSchema.safeParse({
      email: 'user@example.com',
      password: 'password123!',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().password?._errors).toContain('Password must contain at least one uppercase letter');
    }
  });

  it('should reject passwords lacking lowercase letters', () => {
    const res = registerSchema.safeParse({
      email: 'user@example.com',
      password: 'PASSWORD123!',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().password?._errors).toContain('Password must contain at least one lowercase letter');
    }
  });

  it('should reject passwords lacking numbers', () => {
    const res = registerSchema.safeParse({
      email: 'user@example.com',
      password: 'PasswordSpecial!',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().password?._errors).toContain('Password must contain at least one number');
    }
  });

  it('should reject passwords lacking special characters', () => {
    const res = registerSchema.safeParse({
      email: 'user@example.com',
      password: 'Password1234',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.format().password?._errors[0]).toMatch(/special character/i);
    }
  });

  it('should accept a compliant high-entropy password', () => {
    const res = registerSchema.safeParse({
      email: 'user@example.com',
      password: 'StrongP@ssw0rd!2026',
    });
    expect(res.success).toBe(true);
  });
});

describe('Phase 1 Auth Hardening: Refresh Token Rotation & Session Management', () => {
  it('should reject refresh requests without a refresh token', async () => {
    const res = await request(app).post('/api/auth/refresh').send({});
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('should reject invalid or forged refresh tokens', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: 'bogus.invalid.token' });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_REFRESH_TOKEN');
  });

  it('should successfully rotate tokens for demo session and set dual cookies', async () => {
    // Perform demo login to get cookies
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@nutrifit.io', password: 'Password123!' });

    expect(loginRes.status).toBe(200);
    const setCookieHeaders = loginRes.header['set-cookie'] || [];
    expect(setCookieHeaders.some((c: string) => c.includes('accessToken'))).toBe(true);
    expect(setCookieHeaders.some((c: string) => c.includes('refreshToken'))).toBe(true);

    const refreshCookie = setCookieHeaders.find((c: string) => c.includes('refreshToken='));
    expect(refreshCookie).toBeDefined();

    // Call /api/auth/refresh with the refresh cookie
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', [refreshCookie]);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.token).toBeDefined();
    expect(refreshRes.body.user).toBeDefined();

    const newCookies = refreshRes.header['set-cookie'] || [];
    expect(newCookies.some((c: string) => c.includes('accessToken'))).toBe(true);
    expect(newCookies.some((c: string) => c.includes('refreshToken'))).toBe(true);
  });

  it('should clear dual cookies upon logout', async () => {
    const logoutRes = await request(app).post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    const clearedCookies = logoutRes.header['set-cookie'] || [];
    expect(clearedCookies.some((c: string) => c.includes('accessToken=;'))).toBe(true);
    expect(clearedCookies.some((c: string) => c.includes('refreshToken=;'))).toBe(true);
  });
});
