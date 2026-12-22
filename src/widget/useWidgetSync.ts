import { useEffect, useMemo } from 'react';
import { useAssistantSuggestions } from '@/features/assistant/hooks/useAssistantSuggestions';
import { useAccounts } from '@/features/transaksi/hooks/useTransaksiData';
import { useAuthStore } from '@/store/authStore';
import { buildWidgetSnapshot } from './snapshot';
import { saveWidgetSnapshot } from './widgetStore';

/** Copies the logged-in user's name, main account and own suggestions to the home-screen widget. */
export function useWidgetSync(): void {
  const user = useAuthStore((s) => s.user);
  const { data: accounts } = useAccounts();
  const { suggestions } = useAssistantSuggestions();

  const snapshotJson = useMemo(() => {
    if (!user || !accounts) return null;
    // Only prompts built from the user's own recipients and e-wallets, never the demo examples.
    const prompts = [...suggestions.transferPrompts, suggestions.topupPrompt].filter(
      (prompt): prompt is string => Boolean(prompt)
    );
    return JSON.stringify(buildWidgetSnapshot(user, accounts, prompts));
  }, [user, accounts, suggestions]);

  useEffect(() => {
    if (snapshotJson) void saveWidgetSnapshot(JSON.parse(snapshotJson));
  }, [snapshotJson]);
}
