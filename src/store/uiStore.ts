import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { ENV } from '@/config/env';
import type { TransactionHistoryFilter } from '@/services/api/types';
import { getDefaultActivePeriod } from '@/utils/periodUtils';

export type DashboardTab = 'insight' | 'transaksi' | 'growth';

const INITIAL_PERIOD = getDefaultActivePeriod(ENV.USE_MOCK_API);

export const DEFAULT_HISTORY_FILTER: TransactionHistoryFilter = {
  monthKey: INITIAL_PERIOD,
  sourceIds: [],
  periodPreset: null,
  customStartDate: null,
  customEndDate: null,
  methods: [],
  statuses: [],
};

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
  isBiometricPromptActive: boolean;
  /** Password login on a device without biometric login: offer activation on the Dashboard. */
  isBiometricOfferPending: boolean;
  toast: ToastState;
  comingSoonTitle: string | null;
  selectedInsightAccountIds: string[];
  selectedInsightPeriod: string;
  transactionHistoryFilter: TransactionHistoryFilter;
  shouldShowHistorySkeleton: boolean;
  selectedVoucherId: string | null;
  hasSeenProfileHint: boolean;
  hasViewedWrapped: boolean;
  hasDismissedDockNudge: boolean;

  setHasSeenSplash: () => void;
  setActiveDashboardTab: (tab: DashboardTab) => void;
  toggleBalanceHidden: () => void;
  togglePortfolioHidden: () => void;
  setShouldShowDashboardSkeleton: (value: boolean) => void;
  setIsAppBackgrounded: (value: boolean) => void;
  setIsBiometricPromptActive: (value: boolean) => void;
  setBiometricOfferPending: (value: boolean) => void;
  showToast: (message: string, tone?: 'success' | 'error') => void;
  hideToast: () => void;
  openComingSoon: (featureName: string) => void;
  closeComingSoon: () => void;
  setSelectedInsightAccountIds: (ids: string[]) => void;
  setSelectedInsightPeriod: (period: string) => void;
  setTransactionHistoryFilter: (filter: TransactionHistoryFilter) => void;
  resetTransactionHistoryFilter: () => void;
  setShouldShowHistorySkeleton: (value: boolean) => void;
  setSelectedVoucherId: (id: string | null) => void;
  dismissProfileHint: () => void;
  markWrappedViewed: () => void;
  dismissDockNudge: () => void;
  resetPrivacyMasks: () => void;
  /** Logout: forget everything tied to the previous user (selected accounts, filters, voucher). */
  resetUserScopedState: () => void;
}

// persist(immer(...)), as in Sesi 4: setters may write `state.x = y` on a draft.
export const useUiStore = create<UiState>()(
  persist(
    immer((set) => ({
      hasSeenSplash: false,
      activeDashboardTab: 'transaksi',
      isBalanceHidden: true,
      isPortfolioHidden: true,
      shouldShowDashboardSkeleton: false,
      isAppBackgrounded: false,
      isBiometricPromptActive: false,
      isBiometricOfferPending: false,
      toast: {
        visible: false,
        message: '',
        tone: 'success',
      },
      comingSoonTitle: null,
      selectedInsightAccountIds: [],
      selectedInsightPeriod: INITIAL_PERIOD,
      transactionHistoryFilter: DEFAULT_HISTORY_FILTER,
      shouldShowHistorySkeleton: false,
      selectedVoucherId: null,
      hasSeenProfileHint: false,
      hasViewedWrapped: false,
      hasDismissedDockNudge: false,

      setHasSeenSplash: () => set({ hasSeenSplash: true }),
      setActiveDashboardTab: (tab) => set({ activeDashboardTab: tab }),
      toggleBalanceHidden: () =>
        set((state) => {
          state.isBalanceHidden = !state.isBalanceHidden;
        }),
      togglePortfolioHidden: () =>
        set((state) => {
          state.isPortfolioHidden = !state.isPortfolioHidden;
        }),
      setShouldShowDashboardSkeleton: (value) => set({ shouldShowDashboardSkeleton: value }),
      setIsAppBackgrounded: (value) => set({ isAppBackgrounded: value }),
      setIsBiometricPromptActive: (value) => set({ isBiometricPromptActive: value }),
      setBiometricOfferPending: (value) => set({ isBiometricOfferPending: value }),
      showToast: (message, tone = 'success') => set({ toast: { visible: true, message, tone } }),
      hideToast: () =>
        set((state) => {
          state.toast.visible = false;
        }),
      openComingSoon: (featureName) => set({ comingSoonTitle: featureName }),
      closeComingSoon: () => set({ comingSoonTitle: null }),
      setSelectedInsightAccountIds: (ids) => set({ selectedInsightAccountIds: ids }),
      setSelectedInsightPeriod: (period) => set({ selectedInsightPeriod: period }),
      setTransactionHistoryFilter: (filter) => set({ transactionHistoryFilter: filter }),
      resetTransactionHistoryFilter: () =>
        set({ transactionHistoryFilter: DEFAULT_HISTORY_FILTER }),
      setShouldShowHistorySkeleton: (value) => set({ shouldShowHistorySkeleton: value }),
      setSelectedVoucherId: (id) => set({ selectedVoucherId: id }),
      dismissProfileHint: () => set({ hasSeenProfileHint: true }),
      markWrappedViewed: () => set({ hasViewedWrapped: true }),
      dismissDockNudge: () => set({ hasDismissedDockNudge: true }),
      resetPrivacyMasks: () =>
        set({
          isBalanceHidden: true,
          isPortfolioHidden: true,
          activeDashboardTab: 'transaksi',
        }),
      resetUserScopedState: () => {
        // Re-read the period so a session that spans a month change starts on the current month.
        const period = getDefaultActivePeriod(ENV.USE_MOCK_API);
        set({
          isBalanceHidden: true,
          isPortfolioHidden: true,
          activeDashboardTab: 'transaksi',
          selectedInsightAccountIds: [],
          selectedInsightPeriod: period,
          transactionHistoryFilter: { ...DEFAULT_HISTORY_FILTER, monthKey: period },
          selectedVoucherId: null,
          hasSeenProfileHint: false,
          hasViewedWrapped: false,
          hasDismissedDockNudge: false,
          comingSoonTitle: null,
          isBiometricOfferPending: false,
        });
      },
    })),
    {
      name: 'wondr_ui_prefs',
      // Non-sensitive UI flags only, so AsyncStorage (not SecureStore) is the right place.
      storage: createJSONStorage(() => AsyncStorage),
      // Balance masks, filters and selections are left out on purpose: every login starts clean.
      partialize: (s) => ({
        hasSeenProfileHint: s.hasSeenProfileHint,
        hasDismissedDockNudge: s.hasDismissedDockNudge,
        hasViewedWrapped: s.hasViewedWrapped,
      }),
    }
  )
);
