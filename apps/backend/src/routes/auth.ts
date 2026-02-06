import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq } from 'drizzle-orm';
import { loginRequestSchema } from '@hotel-refund/shared';
import { db } from '../db/index.js';
import { users, departments } from '../db/schema/index.js';
import { signToken } from '../utils/jwt.js';
import { comparePassword } from '../utils/password.js';
import { success, error } from '../utils/api-response.js';
import { authenticate } from '../middleware/auth.js';
import type { AppVariables } from '../types/context.js';

const auth = new Hono<{ Variables: AppVariables }>();

// POST /api/auth/login
auth.post('/login', zValidator('json', loginRequestSchema), async (c) => {
  const { email, password } = c.req.valid('json');

  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
    with: { department: true },
  });

  if (!user) {
    return error(c, 'Invalid email or password', 401);
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    return error(c, 'Invalid email or password', 401);
  }

  const token = signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    department_id: user.departmentId,
  });

  // Update last login
  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, user.id));

  return success(c, {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      department_id: user.departmentId,
      department_name: user.department?.name ?? null,
    },
  });
});

// POST /api/auth/logout
auth.post('/logout', authenticate, async (c) => {
  return c.json({ success: true, message: 'Logged out successfully' });
});

// GET /api/auth/me
auth.get('/me', authenticate, async (c) => {
  const payload = c.get('jwtPayload');

  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.sub),
    with: { department: true },
  });

  if (!user) {
    return error(c, 'User not found', 404);
  }

  return success(c, {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    department_id: user.departmentId,
    department_name: user.department?.name ?? null,
  });
});

export default auth;
