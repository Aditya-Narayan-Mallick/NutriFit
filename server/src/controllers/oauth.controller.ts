import { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { createSession } from '../services/session.service.js';
import { logAuditEvent } from '../services/audit.service.js';
import { AuthenticatedRequest } from '../middlewares/auth.middleware.js';
import { DeviceType, OAuthProvider } from '@prisma/client';

const googleClient = new OAuth2Client();

const ACCESS_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 15 * 60 * 1000,
  path: '/',
};

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

function getAllowedAudiences(): string[] {
  const list = [
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_ID_WEB,
    env.GOOGLE_CLIENT_ID_IOS,
    env.GOOGLE_CLIENT_ID_ANDROID,
  ].filter(Boolean) as string[];

  // In local development or testing without Google credentials configured
  if (list.length === 0) {
    return ['nutrifit-dev-google-client-id'];
  }
  return list;
}

/**
 * Single unified endpoint for Google OAuth Sign-In & Registration (AR-3.1, AR-3.2, AR-3.3).
 * Accepts Google ID token from Web or Native Mobile (iOS/Android) and verifies signature.
 */
export async function googleAuth(req: Request, res: Response): Promise<void> {
  const { idToken, deviceTypeOverride } = req.body;
  const isMobileClient = req.headers['x-client'] === 'mobile' || deviceTypeOverride === 'MOBILE';
  const deviceType = isMobileClient ? DeviceType.MOBILE : DeviceType.WEB;
  const userAgent = req.headers['user-agent'];
  const ip = req.ip || req.socket.remoteAddress;

  if (!idToken) {
    res.status(400).json({ code: 'TOKEN_REQUIRED', message: 'Google ID token is required.' });
    return;
  }

  try {
    let payload: any;

    // Handle mock token for test environments
    if (process.env.NODE_ENV === 'test' && idToken.startsWith('mock-google-token:')) {
      const parts = idToken.split(':');
      payload = {
        sub: parts[1] || 'google-sub-mock',
        email: parts[2] || 'googleuser@example.com',
        email_verified: parts[3] !== 'unverified',
        name: 'Google Mock User',
      };
    } else {
      const audiences = getAllowedAudiences();
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: audiences,
      });
      payload = ticket.getPayload();
    }

    if (!payload || !payload.email || !payload.sub) {
      res.status(401).json({ code: 'INVALID_GOOGLE_TOKEN', message: 'Google ID token verification failed.' });
      return;
    }

    const googleUserId = payload.sub;
    const googleEmail = payload.email.trim().toLowerCase();
    const isGoogleEmailVerified = payload.email_verified === true;

    // 1. Look up existing OAuth account link (AR-3.3)
    const existingOAuth = await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider: OAuthProvider.GOOGLE,
          providerUserId: googleUserId,
        },
      },
      include: {
        user: {
          include: { profile: true },
        },
      },
    });

    if (existingOAuth) {
      const user = existingOAuth.user;
      const { accessToken, refreshToken } = await createSession({
        userId: user.id,
        role: user.role,
        deviceType,
        deviceLabel: isMobileClient ? 'Google Sign-In (Mobile)' : 'Google Sign-In (Web)',
        userAgent,
        ip,
      });

      if (!isMobileClient) {
        res.cookie('accessToken', accessToken, ACCESS_COOKIE_OPTIONS);
        res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
        res.status(200).json({
          message: 'Google sign-in successful.',
          user: { id: user.id, email: user.email, role: user.role, profile: user.profile },
          token: accessToken,
        });
      } else {
        res.status(200).json({
          message: 'Google sign-in successful.',
          user: { id: user.id, email: user.email, role: user.role, profile: user.profile },
          token: accessToken,
          refreshToken,
        });
      }
      return;
    }

    // 2. Check if a User already exists with this email
    const existingUser = await prisma.user.findUnique({
      where: { email: googleEmail },
      include: { profile: true },
    });

    if (existingUser) {
      // Security linking rule (AR-3.3):
      // Only auto-link if BOTH provider email is verified AND existing account's email is verified!
      if (!isGoogleEmailVerified || !existingUser.isEmailVerified) {
        res.status(403).json({
          code: 'ACCOUNT_LINKING_REQUIRED',
          message: 'An account with this email already exists. Please log in with your password to link your Google account.',
        });
        return;
      }

      // Link Google OAuth to existing verified user
      await prisma.oAuthAccount.create({
        data: {
          userId: existingUser.id,
          provider: OAuthProvider.GOOGLE,
          providerUserId: googleUserId,
          email: googleEmail,
          emailVerified: isGoogleEmailVerified,
        },
      });

      await logAuditEvent({
        userId: existingUser.id,
        event: 'OAUTH_ACCOUNT_LINKED',
        ip,
        userAgent,
        meta: { provider: 'GOOGLE' },
      });

      const { accessToken, refreshToken } = await createSession({
        userId: existingUser.id,
        role: existingUser.role,
        deviceType,
        userAgent,
        ip,
      });

      if (!isMobileClient) {
        res.cookie('accessToken', accessToken, ACCESS_COOKIE_OPTIONS);
        res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
        res.status(200).json({
          message: 'Google account linked and signed in.',
          user: { id: existingUser.id, email: existingUser.email, role: existingUser.role, profile: existingUser.profile },
          token: accessToken,
        });
      } else {
        res.status(200).json({
          message: 'Google account linked and signed in.',
          user: { id: existingUser.id, email: existingUser.email, role: existingUser.role, profile: existingUser.profile },
          token: accessToken,
          refreshToken,
        });
      }
      return;
    }

    // 3. User does not exist: Create new User + OAuthAccount + Seed Defaults in single atomic transaction (AR-1.7, AR-3.5)
    const newUser = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email: googleEmail,
          passwordHash: null, // OAuth-only user (AR-3.5)
          isEmailVerified: isGoogleEmailVerified,
          termsVersion: '1.0',
          termsAcceptedAt: new Date(),
          oauthAccounts: {
            create: {
              provider: OAuthProvider.GOOGLE,
              providerUserId: googleUserId,
              email: googleEmail,
              emailVerified: isGoogleEmailVerified,
            },
          },
        },
      });

      // Seed default meal sections
      const defaultMeals = [
        { name: 'Breakfast', position: 1, isDefault: true },
        { name: 'Lunch', position: 2, isDefault: true },
        { name: 'Snacks', position: 3, isDefault: true },
        { name: 'Dinner', position: 4, isDefault: true },
      ];
      for (const meal of defaultMeals) {
        await tx.meal.create({
          data: { ...meal, userId: createdUser.id },
        });
      }

      // Seed default dashboard nutrients
      const initialNutrients = await tx.nutrient.findMany({
        where: { code: { in: ['FIBER', 'SODIUM', 'POTASSIUM', 'CALCIUM', 'IRON', 'VIT_D', 'VIT_B12'] } },
      });
      for (let i = 0; i < initialNutrients.length; i++) {
        await tx.userNutrientSelection.create({
          data: {
            userId: createdUser.id,
            nutrientId: initialNutrients[i].id,
            position: i + 1,
          },
        });
      }

      return createdUser;
    });

    const { accessToken, refreshToken } = await createSession({
      userId: newUser.id,
      role: newUser.role,
      deviceType,
      userAgent,
      ip,
    });

    if (!isMobileClient) {
      res.cookie('accessToken', accessToken, ACCESS_COOKIE_OPTIONS);
      res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
      res.status(201).json({
        message: 'Google account registered successfully.',
        user: { id: newUser.id, email: newUser.email, role: newUser.role, profile: null },
        token: accessToken,
        requiresOnboarding: true,
      });
    } else {
      res.status(201).json({
        message: 'Google account registered successfully.',
        user: { id: newUser.id, email: newUser.email, role: newUser.role, profile: null },
        token: accessToken,
        refreshToken,
        requiresOnboarding: true,
      });
    }
  } catch (err: any) {
    console.warn('⚠️ [OAuth:Google] Error:', err?.message || err);
    res.status(401).json({
      code: 'GOOGLE_AUTH_FAILED',
      message: 'Failed to authenticate with Google. Please try again.',
    });
  }
}

/**
 * Unlinks an OAuth provider from settings (AR-3.5).
 * Cannot unlink if the user has no password and this is their only sign-in method!
 */
export async function unlinkProvider(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { provider } = req.params;
  const userId = req.userId!;

  try {
    const rawProvider = Array.isArray(req.params.provider) ? req.params.provider[0] : req.params.provider;
    const providerUpper = (rawProvider || '').toUpperCase() as OAuthProvider;
    if (!['GOOGLE', 'APPLE'].includes(providerUpper)) {
      res.status(400).json({ code: 'INVALID_PROVIDER', message: 'Unsupported provider.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { oauthAccounts: true },
    });

    if (!user) {
      res.status(404).json({ code: 'USER_NOT_FOUND', message: 'User not found.' });
      return;
    }

    // Safety check: Cannot unlink last remaining login method (AR-3.5)
    if (!user.passwordHash && user.oauthAccounts.length <= 1) {
      res.status(400).json({
        code: 'CANNOT_UNLINK_LAST_METHOD',
        message: 'Cannot unlink your only sign-in method. Please set a password first.',
      });
      return;
    }

    const deleteResult = await prisma.oAuthAccount.deleteMany({
      where: {
        userId,
        provider: providerUpper,
      },
    });

    if (deleteResult.count === 0) {
      res.status(404).json({ code: 'NOT_LINKED', message: 'This provider is not linked to your account.' });
      return;
    }

    await logAuditEvent({
      userId,
      event: 'OAUTH_PROVIDER_UNLINKED',
      meta: { provider: providerUpper },
    });

    res.status(200).json({ message: `${provider} successfully unlinked.` });
  } catch (err: any) {
    res.status(500).json({ message: 'Failed to unlink provider.' });
  }
}
