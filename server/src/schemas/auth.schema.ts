import { z } from 'zod';
import { checkEmailTypo } from '../utils/emailValidator.js';

const passwordComplexity = z
  .string()
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password must not exceed 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character (!@#$%^&* etc.)');

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Invalid email address format')
    .max(255, 'Email address must not exceed 255 characters')
    .refine(
      (val) => {
        const check = checkEmailTypo(val);
        return !check.hasTypo || !check.isEnforcedCorrection;
      },
      (val) => {
        const check = checkEmailTypo(val);
        return {
          message: check.suggestedEmail
            ? `Typo in email domain "${check.originalDomain}". Did you mean "${check.suggestedEmail}"?`
            : 'Invalid email domain',
        };
      }
    ),
  password: passwordComplexity,
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit numeric code'),
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address format'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: passwordComplexity,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordComplexity,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
