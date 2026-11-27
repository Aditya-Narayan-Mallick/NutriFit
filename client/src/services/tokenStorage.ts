/**
 * Token Storage Abstraction (AR-2.10, Platform Spec 6.1)
 *
 * Web:
 * - Access Token: stored strictly in JavaScript memory (never written to localStorage or sessionStorage).
 *   This eliminates XSS-based token exfiltration attacks.
 * - Refresh Token: kept in an httpOnly, Secure, SameSite=Lax cookie managed by the browser.
 *
 * Mobile (Capacitor / Expo / Flutter):
 * - Tokens will be persisted in hardware-backed storage (iOS Keychain / Android Keystore).
 */

export interface TokenStorage {
  getAccessToken(): string | null;
  setAccessToken(token: string | null): void;
  clear(): void;
}

let inMemoryAccessToken: string | null = null;

export const webTokenStorage: TokenStorage = {
  getAccessToken: () => inMemoryAccessToken,
  setAccessToken: (token: string | null) => {
    inMemoryAccessToken = token;
  },
  clear: () => {
    inMemoryAccessToken = null;
    // Cleanse any legacy tokens from localStorage
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('nutrifit_token');
    }
  },
};

export const tokenStorage = webTokenStorage;
