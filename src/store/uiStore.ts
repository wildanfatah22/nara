import { create } from 'zustand';

export type DashboardTab = 'insight' | 'transaksi' | 'growth';

export interface ToastState {
  visible: boolean;
  message: string;
  tone: 'success' | 'error';
}

interface UiState {
  hasSeenSplash: boolean;
  activeDashboardTab: DashboardTab;
  isBalanceHidden: boolean;
  isPortfolioHidden: boolean;
  shouldShowDashboardSkeleton: boolean;
  isAppBackgrounded: boolean;
  toast: ToastState;
  comingSoonTitle: string | null;

  setHasSeenSplash: () => void;
  setActiveDashboardTab: (tab: DashboardTab) => void;
  toggleBalanceHidden: () => void;
  togglePortfolioHidden: () => void;
  setShouldShowDashboardSkeleton: (value: boolean) => void;
  setIsAppBackgrounded: (value: boolean) => void;
  showToast: (message: string, tone?: 'success' | 'error') => void;
  hideToast: () => void;
  openComingSoon: (featureName: string) => void;
  closeComingSoon: () => void;
  resetPrivacyMasks: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  hasSeenSplash: false,
  activeDashboardTab: 'transaksi',
  isBalanceHidden: true,
  isPortfolioHidden: true,
  shouldShowDashboardSkeleton: false,
  isAppBackgrounded: false,
  toast: {
    visible: false,
    message: '',
    tone: 'success',
  },
  comingSoonTitle: null,

  setHasSeenSplash: () => set({ hasSeenSplash: true }),
  setActiveDashboardTab: (tab) => set({ activeDashboardTab: tab }),
  toggleBalanceHidden: () => set((state) => ({ isBalanceHidden: !state.isBalanceHidden })),
  togglePortfolioHidden: () => set((state) => ({ isPortfolioHidden: !state.isPortfolioHidden })),
  setShouldShowDashboardSkeleton: (value) => set({ shouldShowDashboardSkeleton: value }),
  setIsAppBackgrounded: (value) => set({ isAppBackgrounded: value }),
  showToast: (message, tone = 'success') =>
    set({ toast: { visible: true, message, tone } }),
  hideToast: () => set((state) => ({ toast: { ...state.toast, visible: false } })),
  openComingSoon: (featureName) => set({ comingSoonTitle: featureName }),
  closeComingSoon: () => set({ comingSoonTitle: null }),
  resetPrivacyMasks: () =>
    set({
      isBalanceHidden: true,
      isPortfolioHidden: true,
      activeDashboardTab: 'transaksi',
    }),
}));
