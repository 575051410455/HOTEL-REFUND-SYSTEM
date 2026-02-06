import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, setToken, clearToken } from '../lib/api-client';
import type { UserResponse, LoginResponse } from '@hotel-refund/shared';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export function useCurrentUser() {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => apiClient<ApiResponse<UserResponse>>('/auth/me'),
    retry: false,
    enabled: !!localStorage.getItem('auth_token'),
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const result = await apiClient<ApiResponse<LoginResponse>>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(credentials),
        }
      );
      return result;
    },
    onSuccess: (data) => {
      setToken(data.data.token);
      queryClient.setQueryData(['auth', 'me'], {
        success: true,
        data: data.data.user,
      });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await apiClient('/auth/logout', { method: 'POST' });
      } catch {
        // Logout even if API fails
      }
    },
    onSettled: () => {
      clearToken();
      queryClient.clear();
    },
  });
}
