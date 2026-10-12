import { create } from 'zustand';
import { authService } from '../services/authService';
import { User, Profile } from '../types';

interface AuthState {
  user: User | null;
  profile: Profile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isTransitioning: boolean;
  error: string | null;

  setTransitioning: (val: boolean) => void;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string) => Promise<void>;
  saveProfile: (profile: Partial<Profile>) => Promise<void>;
  logout: () => void;
  deleteAccount: () => Promise<void>;
  exportData: () => Promise<any>;
  initAuth: () => Promise<void>;
  demoLogin: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  token: authService.getToken(),
  isAuthenticated: Boolean(authService.getToken()),
  isLoading: Boolean(authService.getToken()),
  isTransitioning: false,
  error: null,

  setTransitioning: (val: boolean) => set({ isTransitioning: val }),

  initAuth: async () => {
    const token = authService.getToken();
    if (!token) {
      set({ isLoading: false, isAuthenticated: false, user: null, profile: null });
      return;
    }

    try {
      set({ isLoading: true });
      // Race getMe against a 2.5s fallback timeout to prevent stalls
      const timeoutPromise = new Promise<{ user: any; profile: any }>((_, reject) =>
        setTimeout(() => reject(new Error('Auth validation timeout')), 2500)
      );

      const res = await Promise.race([authService.getMe(), timeoutPromise]);
      const effectiveUser = res.user;
      const effectiveProfile = res.profile || (res.user as any)?.profile || null;

      set({
        user: effectiveUser,
        profile: effectiveProfile,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
    } catch {
      // Token might be expired or invalid
      authService.logout();
      set({
        user: null,
        profile: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  demoLogin: async () => {
    try {
      set({ isLoading: true });
      // Use demo account
      const demoEmail = 'demo@nutrifit.io';
      const demoPass = 'Password123!';
      let res;
      try {
        res = await authService.login(demoEmail, demoPass);
      } catch {
        res = await authService.register(demoEmail, demoPass);
        await authService.saveProfile({
          dob: '1998-06-15',
          sex: 'MALE',
          heightCm: 178,
          weightKg: 74,
          activity: 'MODERATE',
          goal: 'MAINTAIN',
          dietType: 'NON_VEG',
        });
      }

      const me = await authService.getMe();
      set({
        user: me.user,
        profile: me.profile,
        token: res.token,
        isAuthenticated: true,
        isLoading: false,
        isTransitioning: true,
        error: null,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
    }
  },

  login: async (email: string, pass: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.login(email, pass);
      const me = await authService.getMe();
      set({
        user: me.user,
        profile: me.profile,
        token: res.token,
        isAuthenticated: true,
        isLoading: false,
        isTransitioning: true,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  register: async (email: string, pass: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.register(email, pass);
      const me = await authService.getMe();
      set({
        user: me.user,
        profile: me.profile,
        token: res.token,
        isAuthenticated: true,
        isLoading: false,
        isTransitioning: true,
      });
    } catch (err: any) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  saveProfile: async (profileData: Partial<Profile>) => {
    try {
      const res = await authService.saveProfile(profileData);
      set({ profile: res.profile });
    } catch (err: any) {
      set({ error: err.message });
      throw err;
    }
  },

  logout: () => {
    authService.logout();
    set({
      user: null,
      profile: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      isTransitioning: false,
    });
  },

  deleteAccount: async () => {
    await authService.deleteAccount();
    set({
      user: null,
      profile: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      isTransitioning: false,
    });
  },

  exportData: async () => {
    return authService.exportData();
  },
}));
