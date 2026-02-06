import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq } from 'drizzle-orm';
import { createUserSchema } from '@hotel-refund/shared';
import { db } from '../db/index.js';
import { users, departments } from '../db/schema/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { hashPassword } from '../utils/password.js';
import { success, error } from '../utils/api-response.js';
import type { AppVariables } from '../types/context.js';

const usersRoute = new Hono<{ Variables: AppVariables }>();

usersRoute.use('/*', authenticate);
usersRoute.use('/*', authorize('admin'));

// GET /api/users
usersRoute.get('/', async (c) => {
  const allUsers = await db.query.users.findMany({
    with: { department: true },
  });

  return success(
    c,
    allUsers.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      department: u.department
        ? { id: u.department.id, name: u.department.name }
        : null,
      is_active: u.isActive,
      created_at: u.createdAt?.toISOString() ?? '',
    }))
  );
});

// POST /api/users
usersRoute.post('/', zValidator('json', createUserSchema), async (c) => {
  const body = c.req.valid('json');

  const existing = await db.query.users.findFirst({
    where: eq(users.email, body.email),
  });

  if (existing) {
    return error(c, 'Email already exists', 400);
  }

  const passwordHash = await hashPassword(body.password);

  const [newUser] = await db
    .insert(users)
    .values({
      email: body.email,
      passwordHash,
      username: body.username,
      role: body.role,
      departmentId: body.department_id ?? null,
    })
    .returning();

  return success(
    c,
    {
      id: newUser.id,
      username: newUser.username,
      email: newUser.email,
      role: newUser.role,
      department_id: newUser.departmentId,
    },
    'สร้างผู้ใช้สำเร็จ',
    201
  );
});

export default usersRoute;
