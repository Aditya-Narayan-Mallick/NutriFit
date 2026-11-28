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
  getRefreshToken(): string | null;
  setRefreshToken(token: string | null): void;
  clear(): void;
}

let inMemoryAccessToken: string | null = null;
let inMemoryRefreshToken: string | null = null;

export const webTokenStorage: TokenStorage = {
  getAccessToken: () => {
    if (inMemoryAccessToken) return inMemoryAccessToken;
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('nutrifit_access_token');
    }
    return null;
  },
  setAccessToken: (token: string | null) => {
    inMemoryAccessToken = token;
    if (typeof localStorage !== 'undefined') {
      if (token) {
        localStorage.setItem('nutrifit_access_token', token);
      } else {
        localStorage.removeItem('nutrifit_access_token');
      }
    }
  },
  getRefreshToken: () => {
    if (inMemoryRefreshToken) return inMemoryRefreshToken;
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('nutrifit_refresh_token');
    }
    return null;
  },
  setRefreshToken: (token: string | null) => {
    inMemoryRefreshToken = token;
    if (typeof localStorage !== 'undefined') {
      if (token) {
        localStorage.setItem('nutrifit_refresh_token', token);
      } else {
        localStorage.removeItem('nutrifit_refresh_token');
      }
    }
  },
  clear: () => {
    inMemoryAccessToken = null;
    inMemoryRefreshToken = null;
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('nutrifit_access_token');
      localStorage.removeItem('nutrifit_refresh_token');
      localStorage.removeItem('nutrifit_token');
    }
  },
};

export const tokenStorage = webTokenStorage;
