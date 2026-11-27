import { env } from '../config/env.js';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

/**
 * Universal transactional email sender (ANFR-4).
 * Supports Resend, Brevo (Sendinblue), or standard dev console logger with zero mandatory external API keys.
 */
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const clientUrl = env.CLIENT_URL || 'http://localhost:5173';

  // 1. Resend API support (Free 3,000 emails/mo)
  if (process.env.RESEND_API_KEY) {
    try {
      const fromAddress = process.env.EMAIL_FROM || 'NutriFit <onboarding@resend.dev>';
      console.log(`📡 [EmailService:Resend] Dispatching email to ${options.to} via Resend...`);
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn('⚠️ [EmailService:Resend] Failed to send email:', errText);
        // Fall back to console logger in dev so the user is never blocked
        console.log(`\n================== ✉️ FALLBACK DEV OTP ✉️ ==================`);
        console.log(`To: ${options.to}`);
        console.log(`Subject: ${options.subject}`);
        console.log(`Content:\n${options.text || options.html}`);
        console.log(`==========================================================\n`);
        return false;
      }
      const data = (await res.json()) as any;
      console.log(`✅ [EmailService:Resend] Email delivered successfully! ID:`, data.id);
      return true;
    } catch (err: any) {
      console.warn('⚠️ [EmailService:Resend] Request failed:', err?.message || err);
      return false;
    }
  }

  // 2. Brevo API support (Free 300 emails/day)
  if (process.env.BREVO_API_KEY) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'NutriFit', email: process.env.EMAIL_FROM_ADDR || 'no-reply@nutrifit.io' },
          to: [{ email: options.to }],
          subject: options.subject,
          htmlContent: options.html,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn('⚠️ [EmailService:Brevo] Failed to send email:', errText);
        return false;
      }
      return true;
    } catch (err: any) {
      console.warn('⚠️ [EmailService:Brevo] Request failed:', err?.message || err);
      return false;
    }
  }

  // 3. Fallback Development & Testing Logger
  console.log(`\n================== ✉️ OUTGOING EMAIL ✉️ ==================`);
  console.log(`To: ${options.to}`);
  console.log(`Subject: ${options.subject}`);
  console.log(`Content:\n${options.text || options.html}`);
  console.log(`==========================================================\n`);
  return true;
}

/**
 * Sends 6-digit OTP verification email for account registration
 */
export async function sendOtpVerificationEmail(email: string, otpCode: string): Promise<boolean> {
  return sendEmail({
    to: email,
    subject: `Your NutriFit Verification Code is ${otpCode}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; color: #1e293b; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0;">
        <h2 style="color: #2563eb; margin-bottom: 8px;">Welcome to NutriFit!</h2>
        <p style="font-size: 14px; line-height: 1.5; color: #475569; margin-bottom: 20px;">
          Use the 6-digit verification code below to verify your email and activate your account:
        </p>
        <div style="background: #f1f5f9; padding: 16px; border-radius: 10px; text-align: center; margin: 20px 0; border: 1px dashed #cbd5e1;">
          <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #1e293b; font-family: monospace;">
            ${otpCode}
          </span>
        </div>
        <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin-top: 16px;">
          This code will expire in <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `,
    text: `Your NutriFit verification code is: ${otpCode}. It expires in 10 minutes.`,
  });
}

/**
 * Sends single-use email verification link with URL fragment (AR-4.1)
 */
export async function sendVerificationEmail(email: string, rawToken: string): Promise<boolean> {
  const clientUrl = env.CLIENT_URL || 'http://localhost:5173';
  const verifyLink = `${clientUrl}/verify-email#token=${rawToken}`;

  return sendEmail({
    to: email,
    subject: 'Verify your NutriFit account',
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; color: #1e293b;">
        <h2 style="color: #2563eb; margin-bottom: 12px;">Welcome to NutriFit!</h2>
        <p style="font-size: 15px; line-height: 1.6; color: #475569;">
          Thank you for signing up. Please verify your email address to unlock full tracking and data export features.
        </p>
        <div style="margin: 24px 0;">
          <a href="${verifyLink}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
            Verify Email Address
          </a>
        </div>
        <p style="font-size: 13px; color: #94a3b8; line-height: 1.5;">
          This link will expire in 24 hours. If you did not create a NutriFit account, you can safely ignore this email.
        </p>
      </div>
    `,
    text: `Welcome to NutriFit! Please verify your email address by opening this link: ${verifyLink}`,
  });
}

/**
 * Sends single-use password reset link with URL fragment (AR-5.3)
 */
export async function sendPasswordResetEmail(email: string, rawToken: string): Promise<boolean> {
  const clientUrl = env.CLIENT_URL || 'http://localhost:5173';
  const resetLink = `${clientUrl}/reset-password#token=${rawToken}`;

  return sendEmail({
    to: email,
    subject: 'Reset your NutriFit password',
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; color: #1e293b;">
        <h2 style="color: #2563eb; margin-bottom: 12px;">Password Reset Request</h2>
        <p style="font-size: 15px; line-height: 1.6; color: #475569;">
          We received a request to reset your password. Click the button below to choose a new password:
        </p>
        <div style="margin: 24px 0;">
          <a href="${resetLink}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="font-size: 13px; color: #94a3b8; line-height: 1.5;">
          This reset link will expire in 30 minutes and can only be used once. If you did not request a password reset, no action is needed.
        </p>
      </div>
    `,
    text: `Reset your NutriFit password using this link (expires in 30 minutes): ${resetLink}`,
  });
}

/**
 * Sends notification when registration is attempted on an existing email (AR-1.5 anti-enumeration)
 */
export async function sendAccountExistsEmail(email: string): Promise<boolean> {
  const clientUrl = env.CLIENT_URL || 'http://localhost:5173';
  const loginLink = `${clientUrl}/login`;
  const resetLink = `${clientUrl}/forgot-password`;

  return sendEmail({
    to: email,
    subject: 'Sign-up attempt on your NutriFit account',
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; margin: 0 auto; padding: 24px; color: #1e293b;">
        <h2 style="color: #2563eb; margin-bottom: 12px;">Account Notice</h2>
        <p style="font-size: 15px; line-height: 1.6; color: #475569;">
          Someone recently attempted to create a new NutriFit account using your email address. Since an account already exists with this email, no new account was created.
        </p>
        <div style="margin: 20px 0;">
          <a href="${loginLink}" style="background-color: #2563eb; color: #ffffff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: bold; display: inline-block; margin-right: 12px;">
            Sign In
          </a>
          <a href="${resetLink}" style="color: #2563eb; text-decoration: underline; font-size: 14px;">
            Forgot Password?
          </a>
        </div>
      </div>
    `,
    text: `Someone attempted to create a NutriFit account with your email. An account already exists. Sign in at: ${loginLink}`,
  });
}
