import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, setToken, clearToken, unwrap, userQueryOptions } from '../lib/api';

export function useCurrentUser() {
  return useQuery(userQueryOptions);
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const res = await api.auth.login.$post({ json: credentials });
      return unwrap<{ success: boolean; data: { accessToken: string; refreshToken: string; user: any } }>(res);
    },
    onSuccess: (data) => {
      setToken(data.data.accessToken, data.data.refreshToken);
      queryClient.setQueryData(['get-current-user'], {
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
        const res = await api.auth.logout.$post();
        await unwrap(res);
      } catch {
        // Logout even if API fails
      }
    },
    onSettled: () => {
      clearToken();
      queryClient.clear();
      window.location.href = "/";
    },
  });
}
