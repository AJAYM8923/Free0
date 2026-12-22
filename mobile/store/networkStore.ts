import { create } from 'zustand';

interface NetworkState {
  isOffline: boolean;
  slowRequestCount: number;
  setOffline: (offline: boolean) => void;
  incrementSlow: () => void;
  decrementSlow: () => void;
}

export const useNetworkStore = create<NetworkState>((set) => ({
  isOffline: false,
  slowRequestCount: 0,
  setOffline: (isOffline) => set({ isOffline }),
  incrementSlow: () =>
    set((state) => ({ slowRequestCount: state.slowRequestCount + 1 })),
  decrementSlow: () =>
    set((state) => ({ slowRequestCount: Math.max(0, state.slowRequestCount - 1) })),
}));
