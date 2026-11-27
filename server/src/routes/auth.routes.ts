import { Router } from 'express';
import {
  register,
  login,
  logout,
  logoutAll,
  getMe,
  refreshTokenHandler,
  getSessions,
  revokeSessionHandler,
  forgotPassword,
  resetPassword,
  changePassword,
  verifyEmail,
  verifyOtp,
  resendVerification,
  createDemoSandbox,
} from '../controllers/auth.controller.js';
import { googleAuth, unlinkProvider } from '../controllers/oauth.controller.js';
import { deleteAccount, exportUserData } from '../controllers/profile.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import {
  authLimiter,
  forgotPasswordLimiter,
  resendVerificationLimiter,
  demoLimiter,
} from '../middlewares/rateLimiter.middleware.js';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  verifyOtpSchema,
  resendVerificationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '../schemas/auth.schema.js';

const router = Router();

// ─── AUTHENTICATION & SESSION MANAGEMENT ───
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', authLimiter, refreshTokenHandler);
router.post('/logout', logout);
router.post('/logout-all', authenticate, logoutAll);
router.get('/sessions', authenticate, getSessions);
router.delete('/sessions/:id', authenticate, revokeSessionHandler);
router.get('/me', authenticate, getMe);

// ─── EMAIL VERIFICATION & PASSWORD RECOVERY ───
router.post('/verify-email', validate(verifyEmailSchema), verifyEmail);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);
router.post('/resend-verification', resendVerificationLimiter, validate(resendVerificationSchema), resendVerification);
router.post('/forgot-password', forgotPasswordLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/change-password', authenticate, validate(changePasswordSchema), changePassword);

// ─── DEMO SANDBOX ───
router.post('/demo', demoLimiter, createDemoSandbox);

// ─── OAUTH SOCIAL SIGN-IN & LINKING (AR-3.1 - AR-3.5) ───
router.post('/oauth/google', authLimiter, googleAuth);
router.delete('/oauth/:provider', authenticate, unlinkProvider);

// ─── PROFILE & DATA MANAGEMENT ───
router.get('/export-data', authenticate, exportUserData);
router.delete('/account', authenticate, deleteAccount);

export default router;
