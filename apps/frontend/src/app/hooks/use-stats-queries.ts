import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { DashboardStats } from '@hotel-refund/shared';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['stats', 'dashboard'],
    queryFn: () => apiClient<ApiResponse<DashboardStats>>('/stats/dashboard'),
  });
}
