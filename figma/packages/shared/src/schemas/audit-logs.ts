import { z } from 'zod';
import { AUDIT_ACTIONS } from '../constants/index.js';

export const auditLogResponseSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(AUDIT_ACTIONS),
  actor: z.object({
    id: z.string().uuid(),
    name: z.string(),
  }),
  comment: z.string().nullable(),
  created_at: z.string(),
});

export type AuditLogResponse = z.infer<typeof auditLogResponseSchema>;
