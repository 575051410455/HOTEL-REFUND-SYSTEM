import { z } from 'zod';
import { USER_ROLES } from '../constants/index.js';

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  username: z.string().min(1),
  role: z.enum(USER_ROLES),
  department_id: z.string().uuid().optional(),
});

export const userListItemSchema = z.object({
  id: z.string().uuid(),
  username: z.string(),
  email: z.string().email(),
  role: z.enum(USER_ROLES),
  department: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
    })
    .nullable(),
  is_active: z.boolean(),
  created_at: z.string(),
});

export type CreateUser = z.infer<typeof createUserSchema>;
export type UserListItem = z.infer<typeof userListItemSchema>;
