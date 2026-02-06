import { z } from 'zod';
import { REQUEST_STATUSES, EXPENSE_CATEGORIES } from '../constants/index.js';

export const createRequestSchema = z.object({
  title: z.string().min(3).max(255),
  category: z.enum(EXPENSE_CATEGORIES),
  request_date: z.string(),
  amount: z.number().positive(),
  vat_included: z.boolean().default(true),
});

export const requestQuerySchema = z.object({
  status: z.enum(REQUEST_STATUSES).optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const requesterSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
});

export const departmentSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
});

export const approverSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
}).nullable();

export const requestResponseSchema = z.object({
  id: z.string(),
  request_date: z.string(),
  requester: requesterSchema,
  department: departmentSchema,
  title: z.string(),
  category: z.enum(EXPENSE_CATEGORIES),
  amount: z.number(),
  vat_included: z.boolean(),
  vat_amount: z.number(),
  total_amount: z.number(),
  status: z.enum(REQUEST_STATUSES),
  evidence_url: z.string().nullable(),
  evidence_filename: z.string().nullable().optional(),
  approver: approverSchema.optional(),
  approved_date: z.string().nullable().optional(),
  rejected_reason: z.string().nullable().optional(),
  paid_date: z.string().nullable().optional(),
  payment_slip_url: z.string().nullable().optional(),
  payment_reference: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string().optional(),
});

export const requestListResponseSchema = z.object({
  requests: z.array(requestResponseSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    total_pages: z.number(),
  }),
});

export const approveRequestSchema = z.object({
  comment: z.string().optional(),
});

export const rejectRequestSchema = z.object({
  reason: z.string().min(1, 'Reason is required'),
});

export type CreateRequest = z.infer<typeof createRequestSchema>;
export type RequestQuery = z.infer<typeof requestQuerySchema>;
export type RequestResponse = z.infer<typeof requestResponseSchema>;
export type RequestListResponse = z.infer<typeof requestListResponseSchema>;
export type ApproveRequest = z.infer<typeof approveRequestSchema>;
export type RejectRequest = z.infer<typeof rejectRequestSchema>;
