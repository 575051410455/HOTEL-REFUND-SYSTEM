import { z } from "zod";
import type { JWTPayload } from '../utils/jwt.ts';

export type AppVariables = {
  jwtPayload: JWTPayload;
};


// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export const USER_ROLES = ['user', 'approver', 'accountant', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'paid'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const EXPENSE_CATEGORIES = ['Travel', 'Food', 'Equipment', 'Office Supplies', 'Other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const AUDIT_ACTIONS = ['created', 'approved', 'rejected', 'paid', 'updated', 'deleted'] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];


export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const userResponseSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  email: z.string().email(),
  role: z.enum(USER_ROLES),
  departmentId: z.string().uuid().nullable(),
  phone: z.string().nullable().optional(),
  avatar: z.string().nullable().optional(),
  isActive: z.boolean(),
});

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  user: userResponseSchema,
});



// Login schema
export const loginSchema = z.object({
  email: z.string().email("อีเมลไม่ถูกต้อง"),
  password: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
});
export type LoginInput = z.infer<typeof loginSchema>;

// Register/Create user schema
export const createUserSchema = z.object({
  email: z.string().email("อีเมลไม่ถูกต้อง"),
  password: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
  fullName: z.string().min(2, "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร"),
  role: z.enum(USER_ROLES).optional().default('user'),
  department: z.string().optional(),
  phone: z.string().optional(),
  avatar: z.string().optional(),
  isActive: z.boolean().optional().default(true),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

// Update user schema
export const updateUserSchema = z.object({
  email: z.string().email("อีเมลไม่ถูกต้อง").optional(),
  fullName: z.string().min(2, "ชื่อต้องมีอย่างน้อย 2 ตัวอักษร").optional(),
  role: z.enum(USER_ROLES).optional(),
  department: z.string().optional(),
  phone: z.string().optional(),
  avatar: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

// Change password schema
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, "รหัสผ่านปัจจุบันต้องมีอย่างน้อย 6 ตัวอักษร"),
  newPassword: z.string().min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร"),
  confirmPassword: z.string().min(6, "ยืนยันรหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน",
  path: ["confirmPassword"],
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// Admin reset password schema
export const adminResetPasswordSchema = z.object({
  newPassword: z.string().min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร"),
});
export type AdminResetPasswordInput = z.infer<typeof adminResetPasswordSchema>;

// Refresh token schema
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token จำเป็น"),
});
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

// Query params schema
export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  search: z.string().optional(),
  role: z.enum(USER_ROLES).optional(),
  isActive: z.coerce.boolean().optional(),
  sortBy: z.enum(["createdAt", "fullName", "email", "role"]).optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});
export type PaginationInput = z.infer<typeof paginationSchema>;

// Activity log query schema
export const activityLogQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  userId: z.string().uuid().optional(),
  action: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});
export type ActivityLogQueryInput = z.infer<typeof activityLogQuerySchema>;

// ID param schema (for guests - number ID)
export const idParamSchema = z.object({
  id: z.coerce.number(),
});

// User ID param schema (for users - UUID string)
export const userIdParamSchema = z.object({
  id: z.string().uuid("Invalid user ID format"),
});




export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type UserResponse = z.infer<typeof userResponseSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;