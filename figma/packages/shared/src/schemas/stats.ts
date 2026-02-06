import { z } from 'zod';

export const dashboardStatsSchema = z.object({
  total_requested: z.number(),
  total_requests: z.number(),
  pending_count: z.number(),
  approved_count: z.number(),
  paid_count: z.number(),
  rejected_count: z.number(),
  paid_this_month: z.number(),
  by_category: z.record(z.string(), z.number()),
  by_month: z.array(
    z.object({
      month: z.string(),
      total: z.number(),
      count: z.number(),
    })
  ),
});

export type DashboardStats = z.infer<typeof dashboardStatsSchema>;
