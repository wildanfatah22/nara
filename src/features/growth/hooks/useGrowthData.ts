import { useQuery } from '@tanstack/react-query';
import { apiService } from '@/services';

export function useGrowthOverview() {
  return useQuery({
    queryKey: ['growth', 'overview'],
    queryFn: () => apiService.getGrowthOverview(),
  });
}
