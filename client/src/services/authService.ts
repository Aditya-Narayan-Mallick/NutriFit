import { api } from './api';
import { User, Profile } from '../types';

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export const authService = {
  async register(email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/register', { email, password });
    if (res.token) {
      localStorage.setItem('nutrifit_token', res.token);
    }
    return res;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/login', { email, password });
    if (res.token) {
      localStorage.setItem('nutrifit_token', res.token);
    }
    return res;
  },

  async getMe(): Promise<{ user: User; profile: Profile | null }> {
    return api.get('/auth/me');
  },

  async refreshToken(): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/auth/refresh');
    if (res.token) {
      localStorage.setItem('nutrifit_token', res.token);
    }
    return res;
  },

  async saveProfile(profileData: Partial<Profile>): Promise<{ profile: Profile; calculatedTargets: any }> {
    return api.put('/profile', profileData);
  },

  logout(): void {
    api.post('/auth/logout').catch(() => {});
    localStorage.removeItem('nutrifit_token');
  },

  async exportData(): Promise<any> {
    return api.get('/auth/export-data');
  },

  async deleteAccount(): Promise<{ message: string }> {
    const res = await api.delete<{ message: string }>('/auth/account');
    localStorage.removeItem('nutrifit_token');
    return res;
  },

  getToken(): string | null {
    return localStorage.getItem('nutrifit_token');
  },
};
