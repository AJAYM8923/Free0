import { create } from 'zustand';

interface AuthState {
  isHydrated: boolean;
  isAuthenticated: boolean;
  setHydrated: (value: boolean) => void;
  setAuthenticated: (value: boolean) => void;
  resetAuth: () => void;
}

/**
 * Minimal client-side auth state.
 * Server user/profile data lives in TanStack Query (['me']), never duplicated here.
 */
export const useAuthStore = create<AuthState>((set) => ({
  isHydrated: false,
  isAuthenticated: false,
  setHydrated: (value) => set({ isHydrated: value }),
  setAuthenticated: (value) => set({ isAuthenticated: value }),
  resetAuth: () => set({ isAuthenticated: false, isHydrated: true }),
}));
