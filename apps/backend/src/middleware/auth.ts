import { createMiddleware } from 'hono/factory';
import { verifyToken } from '../utils/jwt.js';
import type { AppVariables } from '../types/context.js';

export const authenticate = createMiddleware<{ Variables: AppVariables }>(
  async (c, next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    const token = authHeader.slice(7);
    try {
      const payload = verifyToken(token);
      c.set('jwtPayload', payload);
      await next();
    } catch {
      return c.json({ success: false, error: 'Invalid or expired token' }, 401);
    }
  }
);

export function authorize(...roles: string[]) {
  return createMiddleware<{ Variables: AppVariables }>(async (c, next) => {
    const payload = c.get('jwtPayload');
    if (!payload) {
      return c.json({ success: false, error: 'Unauthorized' }, 401);
    }

    if (roles.length > 0 && !roles.includes(payload.role)) {
      return c.json({ success: false, error: 'Forbidden' }, 403);
    }

    await next();
  });
}
