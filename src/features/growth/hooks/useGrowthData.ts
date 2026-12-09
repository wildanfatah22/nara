import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services';
import { queryKeys } from '@/services/api/queryKeys';

export function useGrowthOverview() {
  return useQuery({
    queryKey: queryKeys.growthOverview,
    queryFn: () => apiService.getGrowthOverview(),
  });
}
