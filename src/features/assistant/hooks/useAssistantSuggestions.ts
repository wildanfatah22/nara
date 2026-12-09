import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ENV } from '@/config/env';
import { useRecipients } from '@/features/transfer/hooks/useTransferData';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import { resolveAssistantCapabilities } from '../utils/assistantCapabilities';
import { buildAssistantSuggestions, buildQuickPrompts } from '../utils/quickPrompts';

const CAPABILITIES = resolveAssistantCapabilities(ENV.USE_MOCK_API);

/** Capabilities of the active mode plus prompts built from the user's own recipients and e-wallets. */
export function useAssistantSuggestions() {
  const { data: recent } = useRecipients('recent', '');
  const { data: saved } = useRecipients('saved', '');
  const { data: ewallets } = useQuery({
    queryKey: queryKeys.ewalletSummary,
    queryFn: () => apiService.getEwalletSummaries(),
  });

  const suggestions = useMemo(
    () => buildAssistantSuggestions(recent?.items ?? [], saved?.items ?? [], ewallets ?? []),
    [recent?.items, saved?.items, ewallets]
  );
  const quickPrompts = useMemo(() => buildQuickPrompts(suggestions, CAPABILITIES), [suggestions]);

  return { capabilities: CAPABILITIES, suggestions, quickPrompts };
}
