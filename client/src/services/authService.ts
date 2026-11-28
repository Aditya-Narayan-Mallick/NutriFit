import { api } from './api';
import { tokenStorage } from './tokenStorage';
import { User, Profile } from '../types';

export interface AuthResponse {
  message: string;
  token?: string;
  user?: User;
  requiresVerification?: boolean;
  email?: string;
}

export interface SessionInfo {
  id: string;
  deviceType: 'WEB' | 'MOBILE';
  deviceLabel: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export const authService = {
  async register(email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/register', { email, password });
    if (res.token) {
      tokenStorage.setAccessToken(res.token);
    }
    if ((res as any).refreshToken) {
      tokenStorage.setRefreshToken((res as any).refreshToken);
    }
    return res;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/login', { email, password });
    if (res.token) {
      tokenStorage.setAccessToken(res.token);
    }
    if ((res as any).refreshToken) {
      tokenStorage.setRefreshToken((res as any).refreshToken);
    }
    return res;
  },

  async googleLogin(idToken: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/oauth/google', { idToken });
    if (res.token) {
      tokenStorage.setAccessToken(res.token);
    }
    if ((res as any).refreshToken) {
      tokenStorage.setRefreshToken((res as any).refreshToken);
    }
    return res;
  },

  async unlinkOAuthProvider(provider: string): Promise<{ message: string }> {
    return api.delete(`/auth/oauth/${provider}`);
  },

  async getMe(): Promise<{ user: User; profile: Profile | null }> {
    return api.get('/auth/me');
  },

  async refreshToken(): Promise<AuthResponse> {
    const storedRefresh = tokenStorage.getRefreshToken();
    const res = await api.post<AuthResponse>('/auth/refresh', { refreshToken: storedRefresh });
    if (res.token) {
      tokenStorage.setAccessToken(res.token);
    }
    if ((res as any).refreshToken) {
      tokenStorage.setRefreshToken((res as any).refreshToken);
    }
    return res;
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    return api.post('/auth/forgot-password', { email });
  },

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    return api.post('/auth/reset-password', { token, password });
  },

  async verifyEmail(token: string): Promise<{ message: string }> {
    return api.post('/auth/verify-email', { token });
  },

  async verifyOtp(email: string, otp: string): Promise<AuthResponse & { verified: boolean }> {
    const res = await api.post<AuthResponse & { verified: boolean }>('/auth/verify-otp', { email, otp });
    if (res.token) {
      tokenStorage.setAccessToken(res.token);
    }
    if ((res as any).refreshToken) {
      tokenStorage.setRefreshToken((res as any).refreshToken);
    }
    return res;
  },

  async resendVerification(email: string): Promise<{ message: string }> {
    return api.post('/auth/resend-verification', { email });
  },

  async demoSandbox(): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/demo');
    if (res.token) {
      tokenStorage.setAccessToken(res.token);
    }
    if ((res as any).refreshToken) {
      tokenStorage.setRefreshToken((res as any).refreshToken);
    }
    return res;
  },

  async getSessions(): Promise<{ sessions: SessionInfo[] }> {
    return api.get('/auth/sessions');
  },

  async revokeSession(id: string): Promise<{ message: string }> {
    return api.delete(`/auth/sessions/${id}`);
  },

  async logoutAll(): Promise<{ message: string }> {
    const res = await api.post<{ message: string }>('/auth/logout-all');
    tokenStorage.clear();
    return res;
  },

  async saveProfile(profileData: Partial<Profile>): Promise<{ profile: Profile; calculatedTargets: any }> {
    return api.put('/profile', profileData);
  },

  logout(): void {
    api.post('/auth/logout').catch(() => {});
    tokenStorage.clear();
  },

  async exportData(): Promise<any> {
    return api.get('/auth/export-data');
  },

  async deleteAccount(): Promise<{ message: string }> {
    const res = await api.delete<{ message: string }>('/auth/account');
    tokenStorage.clear();
    return res;
  },

  getToken(): string | null {
    return tokenStorage.getAccessToken();
  },
};
