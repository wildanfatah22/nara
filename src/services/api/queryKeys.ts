import type { PromoPlacement, RecapType, RecipientTab, TransactionHistoryFilter } from './types';

function joinIds(ids: readonly string[]): string {
  return ids.join(',') || 'ALL';
}

/**
 * TanStack Query keys in one place. Each feature's `all` key is the prefix used for
 * invalidation, so `invalidateQueries({ queryKey: queryKeys.insights.recapAll })` hits
 * every recap variant.
 */
export const queryKeys = {
  accounts: ['accounts'] as const,
  ewalletSummary: ['ewallets', 'summary'] as const,
  promos: (placement: PromoPlacement) => ['promos', placement] as const,
  growthOverview: ['growth', 'overview'] as const,

  transfers: {
    recipientsAll: ['transfers', 'recipients'] as const,
    recipients: (tab: RecipientTab, search: string) =>
      ['transfers', 'recipients', tab, search] as const,
    banks: ['transfers', 'banks'] as const,
  },

  insights: {
    highlight: ['insights', 'highlight'] as const,
    settings: ['insights', 'settings'] as const,
    recapAll: ['insights', 'recap'] as const,
    recap: (period: string, accountIds: readonly string[], type: RecapType) =>
      ['insights', 'recap', period, joinIds(accountIds), type] as const,
    categoryTxAll: ['insights', 'category-tx'] as const,
    categoryTx: (
      period: string,
      accountIds: readonly string[],
      categoryCode: string,
      type: RecapType
    ) => ['insights', 'category-tx', period, joinIds(accountIds), categoryCode, type] as const,
  },

  history: {
    all: ['transactions', 'history'] as const,
    list: (filter: TransactionHistoryFilter) =>
      [
        'transactions',
        'history',
        filter.monthKey ?? 'ALL',
        filter.sourceIds.join(','),
        filter.periodPreset ?? 'NONE',
        filter.customStartDate ?? '',
        filter.customEndDate ?? '',
        filter.methods.join(','),
        filter.statuses.join(','),
      ] as const,
  },

  assistant: {
    rewards: ['assistant', 'rewards'] as const,
    recurring: ['assistant', 'recurring'] as const,
    privacy: ['assistant', 'privacy'] as const,
    wrappedAll: ['assistant', 'wrapped'] as const,
    wrapped: (period: string) => ['assistant', 'wrapped', period] as const,
  },
} as const;

/** Queries whose numbers change after any money movement (transfer, top-up, QRIS). */
export const BALANCE_AFFECTED_KEYS = [
  queryKeys.accounts,
  queryKeys.insights.recapAll,
  queryKeys.insights.categoryTxAll,
  queryKeys.history.all,
  queryKeys.assistant.rewards,
  queryKeys.assistant.wrappedAll,
  queryKeys.insights.highlight,
] as const;
