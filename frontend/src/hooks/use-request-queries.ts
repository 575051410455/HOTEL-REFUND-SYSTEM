import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, unwrap } from '@/lib/api';
import { toast } from 'sonner';

export interface DashboardStats {
  total_requested: number;
  total_requests: number;
  pending_count: number;
  approved_count: number;
  paid_count: number;
  rejected_count: number;
  paid_this_month: number;
  by_category: Record<string, number>;
  by_month: Array<{ month: string; total: number; count: number }>;
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['stats', 'dashboard'],
    queryFn: async () => {
      const res = await api.stats.dashboard.$get();
      return unwrap<{ data: DashboardStats }>(res);
    },
  });
}

export function useRequests(params?: Record<string, string>) {
  return useQuery({
    queryKey: ['requests', params],
    queryFn: async () => {
      const res = await api.requests.$get({ query: params ?? {} });
      return unwrap(res);
    },
  });
}

export function useRequest(id: string | undefined) {
  return useQuery({
    queryKey: ['requests', id],
    queryFn: async () => {
      const res = await api.requests[':id'].$get({ param: { id: id! } });
      return unwrap(res);
    },
    enabled: !!id,
  });
}

export function useRequestAuditLogs(id: string | undefined) {
  return useQuery({
    queryKey: ['requests', id, 'audit-logs'],
    queryFn: async () => {
      const res = await api.requests[':id']['audit-logs'].$get({ param: { id: id! } });
      return unwrap(res);
    },
    enabled: !!id,
  });
}

export function useApproveRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, comment }: { id: string; comment?: string }) => {
      const res = await api.requests[':id'].approve.$patch({
        param: { id },
        json: { comment },
      });
      return unwrap(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      toast.success('อนุมัติคำขอสำเร็จ');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useRejectRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const res = await api.requests[':id'].reject.$patch({
        param: { id },
        json: { reason },
      });
      return unwrap(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      toast.success('ปฏิเสธคำขอสำเร็จ');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function usePayRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, paymentReference, paymentSlip }: {
      id: string;
      paymentReference?: string;
      paymentSlip?: File | null;
    }) => {
      const formData = new FormData();
      if (paymentReference) formData.append('payment_reference', paymentReference);
      if (paymentSlip) formData.append('payment_slip', paymentSlip);

      const url = api.requests[':id'].pay.$url({ param: { id } });
      const token = localStorage.getItem('accessToken');
      const res = await fetch(url, {
        method: 'PATCH',
        body: formData,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return unwrap(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      toast.success('บันทึกการจ่ายเงินสำเร็จ');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

// ============================================
// Notifications
// ============================================

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  request_id: string | null;
  created_at: string;
}

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.notifications.$get();
      return unwrap<{ data: { notifications: Array<Notification>; unread_count: number } }>(res);
    },
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.notifications[':id'].read.$patch({
        param: { id },
      });
      return unwrap(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await api.notifications['read-all'].$patch();
      return unwrap(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useCreateRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      const url = api.requests.$url();
      const token = localStorage.getItem('auth_token');
      const res = await fetch(url, {
        method: 'POST',
        body: formData,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return unwrap(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['requests'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
}
