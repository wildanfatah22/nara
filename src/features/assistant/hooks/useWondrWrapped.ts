import { useQuery } from '@tanstack/react-query';
import { ENV } from '@/config/env';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';
import { getDefaultActivePeriod } from '@/utils/periodUtils';

/** wondr Wrapped for a `YYYY-MM` period. 403 means wrapped analytics is off in the vault. */
export function useWondrWrapped(period = getDefaultActivePeriod(ENV.USE_MOCK_API)) {
  return useQuery({
    queryKey: queryKeys.assistant.wrapped(period),
    queryFn: () => apiService.getWondrWrapped(period),
    retry: false,
  });
}
