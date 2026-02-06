import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../lib/api-client';
import type { RequestListResponse, RequestResponse } from '@hotel-refund/shared';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export function useRequests(params?: Record<string, string>) {
  const searchParams = new URLSearchParams(params);
  const queryString = searchParams.toString();

  return useQuery({
    queryKey: ['requests', params],
    queryFn: () =>
      apiClient<ApiResponse<RequestListResponse>>(
        `/requests${queryString ? `?${queryString}` : ''}`
      ),
  });
}

export function useRequest(id: string | undefined) {
  return useQuery({
    queryKey: ['requests', id],
    queryFn: () => apiClient<ApiResponse<RequestResponse>>(`/requests/${id}`),
    enabled: !!id,
  });
}

export function useCreateRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      return apiClient<ApiResponse<RequestResponse>>('/requests', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}
