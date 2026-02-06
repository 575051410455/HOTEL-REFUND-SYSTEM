import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { AuditLogResponse } from '@hotel-refund/shared';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export function useAuditLogs(requestId: string | undefined) {
  return useQuery({
    queryKey: ['audit-logs', requestId],
    queryFn: () =>
      apiClient<ApiResponse<AuditLogResponse[]>>(
        `/requests/${requestId}/audit-logs`
      ),
    enabled: !!requestId,
  });
}
