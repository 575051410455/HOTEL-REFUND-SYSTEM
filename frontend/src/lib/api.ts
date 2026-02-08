import { hc } from "hono/client";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiRoutes } from "@backend/app";
import type { ApiResponse, CreateUserInput, UpdateUserInput, UserRole } from "@backend/src/types";
import type { ActivityLog, User } from "@backend/src/db/schema";


// Re-export shared types for convenience
export type { ApiResponse, CreateUserInput, UpdateUserInput, User, ActivityLog, UserRole };

// Frontend-specific filter types
export interface UserFilters {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: string;
}

export interface LogFilters {
  page?: number;
  limit?: number;
  userId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}


// Create client with auth headers
const client = hc<ApiRoutes>("/", {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => {
    const token = localStorage.getItem("accessToken");
    const headers = new Headers(init?.headers);

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(input, {
      ...init,
      headers,
    });
  },
});

export const api = client.api;

export async function unwrap<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    clearToken();
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "An error occurred");
  }

  return data as T;
}

export function setToken(accessToken: string, refreshToken?: string) {
  localStorage.setItem("accessToken", accessToken);
  if (refreshToken) {
    localStorage.setItem("refreshToken", refreshToken);
  }
}

export function clearToken() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}



async function getCurrentUser() {
  const res = await api.auth.me.$get();
  // console.log("[getCurrentUser] Response status:", res.status);

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    // console.error("[getCurrentUser] Error response:", res.status, errorData);
    throw new Error("ไม่สามารถดึงข้อมูลผู้ใช้ได้");
  }

  const data = await res.json();
  // console.log("[getCurrentUser] Success:", data);
  return data;
}

// Get current user
export const userQueryOptions = queryOptions({
  queryKey: ["get-current-user"],
  queryFn: getCurrentUser,
  retry: false,
  staleTime: 1000 * 60 * 5, // 5 minutes
  enabled: !!localStorage.getItem("accessToken"),
});

// Get users list
export const usersQueryOptions = (params?: {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}) =>
  queryOptions({
    queryKey: ["users", params],
    queryFn: async () => {
      const res = await api.users.$get({
        query: {
          page: params?.page?.toString(),
          limit: params?.limit?.toString(),
          search: params?.search,
          role: params?.role,
          isActive: params?.isActive?.toString(),
        },
      });
      if (!res.ok) {
        throw new Error("ไม่สามารถดึงข้อมูลผู้ใช้ได้");
      }
      return res.json();
    },
  });

// Get single user
export const userByIdQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["user", id],
    queryFn: async () => {
      const res = await api.users[":id"].$get({
        param: { id },
      });
      if (!res.ok) {
        throw new Error("ไม่สามารถดึงข้อมูลผู้ใช้ได้");
      }
      return res.json();
    },
    enabled: !!id,
  });

// Get activity logs
export const logsQueryOptions = (params?: {
  page?: number;
  limit?: number;
  userId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}) =>
  queryOptions({
    queryKey: ["logs", params],
    queryFn: async () => {
      const res = await api.logs.$get({
        query: {
          page: params?.page?.toString(),
          limit: params?.limit?.toString(),
          userId: params?.userId,
          action: params?.action,
          startDate: params?.startDate,
          endDate: params?.endDate,
        },
      });
      if (!res.ok) {
        throw new Error("ไม่สามารถดึงข้อมูล logs ได้");
      }
      return res.json();
    },
  });

// Get logs stats
export const logsStatsQueryOptions = queryOptions({
  queryKey: ["logs", "stats"],
  queryFn: async () => {
    const res = await api.logs.stats.$get();
    if (!res.ok) {
      throw new Error("ไม่สามารถดึงข้อมูลสถิติได้");
    }
    return res.json();
  },
});



// ============================================
// Requests
// ============================================

export interface RequestFilters {
  page?: number;
  limit?: number;
  status?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
}

export const requestKeys = {
  all: ["requests"] as const,
  lists: () => [...requestKeys.all, "list"] as const,
  list: (filters?: RequestFilters) => [...requestKeys.lists(), filters] as const,
};

export const requestsQueryOptions = (params?: RequestFilters) =>
  queryOptions({
    queryKey: requestKeys.list(params),
    queryFn: async () => {
      const res = await api.requests.$get({
        query: {
          page: params?.page?.toString(),
          limit: params?.limit?.toString(),
          status: params?.status as any,
          category: params?.category as any,
          date_from: params?.date_from,
          date_to: params?.date_to,
          search: params?.search,
        },
      });
      if (!res.ok) {
        throw new Error("ไม่สามารถดึงข้อมูลคำขอได้");
      }
      return res.json();
    },
  });

export function useRequests(filters?: RequestFilters) {
  return useQuery(requestsQueryOptions(filters));
}

// ============================================
// Uploads
// ============================================



// Upload image mutation
export function useUploadImage() {
  return useMutation({
    mutationFn: async (file: File): Promise<{ url: string; filename: string }> => {
      const formData = new FormData();
      formData.append("file", file);
      
      // ใช้ fetch ตรงๆ สำหรับ multipart/form-data เพราะ Hono RPC ไม่รองรับ
      const res = await fetch("/api/upload/image", {
        method: "POST",
        body: formData,
      });
      
      if (!res.ok) {
        const error = await res.json().catch(() => ({ error: "Upload failed" }));
        throw new Error(error.error || "Failed to upload image");
      }
      
      const result = await res.json();
      if (!result.success || !result.data) {
        throw new Error(result.error || "Failed to upload image");
      }
      return result.data;
    },
  });
}

// Delete image mutation
export function useDeleteImage() {
  return useMutation({
    mutationFn: async (filename: string): Promise<void> => {
      const res = await api.upload[":filename"].$delete({
        param: { filename },
      });
      if (!res.ok) {
        throw new Error("Failed to delete image");
      }
    },
  });
}



// ============================================
// Users
// ============================================

// Query keys
export const userKeys = {
  all: ["users"] as const,
  lists: () => [...userKeys.all, "list"] as const,
  list: (filters?: UserFilters) => [...userKeys.lists(), filters] as const,
  details: () => [...userKeys.all, "detail"] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
};

// Hooks
export function useUsers(filters?: UserFilters) {
  return useQuery(usersQueryOptions(filters));
}

export function useUser(id: string) {
  return useQuery(userByIdQueryOptions(id));
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateUserInput) => {
      const res = await api.users.$post({
        json: data,
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "ไม่สามารถสร้างผู้ใช้ได้" }));
        throw new Error((error as any).message || "ไม่สามารถสร้างผู้ใช้ได้");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateUserInput }) => {
      console.log("[useUpdateUser] Request:", { id, data });
      const res = await api.users[":id"].$put({
        param: { id },
        json: data,
      });
      console.log("[useUpdateUser] Response status:", res.status);
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "ไม่สามารถอัปเดตผู้ใช้ได้" }));
        console.error("[useUpdateUser] Error response:", error);
        throw new Error((error as any).message || "ไม่สามารถอัปเดตผู้ใช้ได้");
      }
      const result = await res.json();
      console.log("[useUpdateUser] Success:", result);
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      queryClient.invalidateQueries({ queryKey: userKeys.detail(variables.id) });
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateUserInput) => {
      const res = await api.users["update-profile"].$put({
        json: data,
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "ไม่สามารถอัปเดตโปรไฟล์ได้" }));
        throw new Error((error as any).message || "ไม่สามารถอัปเดตโปรไฟล์ได้");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["get-current-user"] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      console.log("[useDeleteUser] Deleting user:", id);
      const res = await api.users[":id"].$delete({
        param: { id },
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "ไม่สามารถลบผู้ใช้ได้" }));
        console.error("[useDeleteUser] Failed:", res.status, error);
        throw new Error((error as any).message || "ไม่สามารถลบผู้ใช้ได้");
      }

      const result = await res.json();
      console.log("[useDeleteUser] Success:", result);
      return result;
    },
    onSuccess: () => {
      // Invalidate all queries that start with ["users"]
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ id, newPassword }: { id: string; newPassword: string }) => {
      const res = await api.users[":id"]["reset-password"].$post({
        param: { id },
        json: { newPassword },
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "ไม่สามารถรีเซ็ตรหัสผ่านได้" }));
        throw new Error((error as any).message || "ไม่สามารถรีเซ็ตรหัสผ่านได้");
      }
      return res.json();
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    }) => {
      const res = await api.users["change-password"].$post({
        json: data,
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "ไม่สามารถเปลี่ยนรหัสผ่านได้" }));
        throw new Error((error as any).message || "ไม่สามารถเปลี่ยนรหัสผ่านได้");
      }
      return res.json();
    },
  });
}

export function useToggleUserActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.users[":id"]["toggle-active"].$post({
        param: { id },
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({ message: "ไม่สามารถเปลี่ยนสถานะผู้ใช้ได้" }));
        throw new Error((error as any).message || "ไม่สามารถเปลี่ยนสถานะผู้ใช้ได้");
      }
      return res.json();
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      queryClient.invalidateQueries({ queryKey: userKeys.detail(id) });
    },
  });
}

// ============================================
// Activity Logs
// ============================================

// Query keys
export const logKeys = {
  all: ["logs"] as const,
  lists: () => [...logKeys.all, "list"] as const,
  list: (filters?: LogFilters) => [...logKeys.lists(), filters] as const,
  stats: () => [...logKeys.all, "stats"] as const,
};

export function useLogs(filters?: LogFilters) {
  return useQuery(logsQueryOptions(filters));
}

export function useLogsStats() {
  return useQuery(logsStatsQueryOptions);
}

