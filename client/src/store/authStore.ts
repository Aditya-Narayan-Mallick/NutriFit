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
  register: (email: string, pass: string) => Promise<{ requiresVerification?: boolean }>;
  verifyOtpAndLogin: (email: string, otp: string) => Promise<void>;
  googleLogin: (idToken: string) => Promise<void>;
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
  isLoading: true, // Initially true while silent refresh checks cookie on startup
  isTransitioning: false,
  error: null,

  setTransitioning: (val: boolean) => set({ isTransitioning: val }),

  initAuth: async () => {
    const isAuthPage = typeof window !== 'undefined' && 
      ['/login', '/register', '/auth', '/signin', '/signup', '/reset-password', '/verify-email'].some(p => 
        window.location.pathname.toLowerCase().startsWith(p)
      );

    try {
      set({ isLoading: true });

      // 1. Check if we already have a saved token in localStorage
      const existingToken = authService.getToken();
      if (existingToken) {
        try {
          const me = await authService.getMe();
          if (me && me.user) {
            set({
              user: me.user,
              profile: me.profile || (me.user as any)?.profile || null,
              token: existingToken,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
            return;
          }
        } catch {
          // Token expired or invalid, fall through to refresh
        }
      }

      // 2. Exchange refresh token / cookie for a fresh access token
      const res = await authService.refreshToken();
      if (res && res.token) {
        const me = await authService.getMe();
        set({
          user: me.user,
          profile: me.profile || (me.user as any)?.profile || null,
          token: res.token,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
        return;
      }
    } catch {
      // Refresh token is missing, expired, or invalid
    }

    if (!isAuthPage) {
      authService.logout();
    }

    set({
      user: null,
      profile: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  demoLogin: async () => {
    try {
      set({ isLoading: true, error: null });
      const res = await authService.demoSandbox();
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
      throw err;
    }
  },

  login: async (email: string, pass: string) => {
    set({ error: null, isAuthenticated: false, user: null, token: null });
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
      authService.logout();
      set({
        user: null,
        profile: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        isTransitioning: false,
        error: err.message,
      });
      throw err;
    }
  },

  register: async (email: string, pass: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.register(email, pass);
      set({ isLoading: false });
      return { requiresVerification: res.requiresVerification };
    } catch (err: any) {
      set({
        isLoading: false,
        error: err.message,
      });
      throw err;
    }
  },

  verifyOtpAndLogin: async (email: string, otp: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.verifyOtp(email, otp);
      const me = await authService.getMe();
      set({
        user: me.user,
        profile: me.profile,
        token: res.token || null,
        isAuthenticated: true,
        isLoading: false,
        isTransitioning: true,
      });
    } catch (err: any) {
      set({
        isLoading: false,
        error: err.message,
      });
      throw err;
    }
  },

  googleLogin: async (idToken: string) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.googleLogin(idToken);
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
      authService.logout();
      set({
        user: null,
        profile: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        isTransitioning: false,
        error: err.message,
      });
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
