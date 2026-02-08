import { Hono } from 'hono';
import { eq, desc, and, count } from 'drizzle-orm';
import { db } from '../db';
import { notifications } from '../db/schema';
import { authMiddleware } from '../middleware/auth';
import { success, error } from '../utils/api-response';

const notificationsRouter = new Hono()
  .use('/*', authMiddleware)

  // GET /api/notifications
  .get('/', async (c) => {
    const user = c.get('user');

    const [items, [unreadResult]] = await Promise.all([
      db.query.notifications.findMany({
        where: eq(notifications.userId, user.userId),
        orderBy: [desc(notifications.createdAt)],
        limit: 50,
      }),
      db
        .select({ count: count() })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, user.userId),
            eq(notifications.isRead, false)
          )
        ),
    ]);

    return success(c, {
      notifications: items.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        is_read: n.isRead,
        request_id: n.requestId,
        created_at: n.createdAt?.toISOString() ?? '',
      })),
      unread_count: unreadResult?.count ?? 0,
    });
  })

  // PATCH /api/notifications/read-all
  .patch('/read-all', async (c) => {
    const user = c.get('user');
    const now = new Date();

    await db
      .update(notifications)
      .set({ isRead: true, readAt: now })
      .where(
        and(
          eq(notifications.userId, user.userId),
          eq(notifications.isRead, false)
        )
      );

    return success(c, { message: 'ทำเครื่องหมายอ่านทั้งหมดแล้ว' });
  })

  // PATCH /api/notifications/:id/read
  .patch('/:id/read', async (c) => {
    const user = c.get('user');
    const id = c.req.param('id');

    const notif = await db.query.notifications.findFirst({
      where: and(
        eq(notifications.id, id),
        eq(notifications.userId, user.userId)
      ),
    });

    if (!notif) {
      return error(c, 'Notification not found', 404);
    }

    await db
      .update(notifications)
      .set({ isRead: true, readAt: new Date() })
      .where(eq(notifications.id, id));

    return success(c, { id, is_read: true });
  });

export default notificationsRouter;
