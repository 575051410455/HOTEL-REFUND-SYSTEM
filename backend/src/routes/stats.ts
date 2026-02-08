import { Hono } from 'hono';
import { eq } from 'drizzle-orm';
import { db } from '../db';
import { refundRequests } from '../db/schema';
import { authMiddleware } from '../middleware/auth';
import { success } from '../utils/api-response';

const stats = new Hono()
  .use('/*', authMiddleware)
  // GET /api/stats/dashboard
  .get('/dashboard', async (c) => {
    const user = c.get('user');

    // Base condition for role-based filtering
    const roleCondition =
      user.role === 'user' || user.role === 'staff'
        ? eq(refundRequests.requesterId, user.userId)
        : undefined;

    const allRequests = await db.query.refundRequests.findMany({
      where: roleCondition,
    });

    const totalRequested = allRequests.reduce(
      (sum, r) => sum + Number(r.totalAmount),
      0
    );
    const totalRequests = allRequests.length;
    const pendingCount = allRequests.filter((r) => r.status === 'pending').length;
    const approvedCount = allRequests.filter(
      (r) => r.status === 'approved'
    ).length;
    const paidCount = allRequests.filter((r) => r.status === 'paid').length;
    const rejectedCount = allRequests.filter(
      (r) => r.status === 'rejected'
    ).length;

    // Paid this month
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const paidThisMonth = allRequests
      .filter(
        (r) => r.status === 'paid' && r.paidDate && r.paidDate >= monthStart
      )
      .reduce((sum, r) => sum + Number(r.totalAmount), 0);

    // By category
    const byCategory: Record<string, number> = {};
    for (const r of allRequests) {
      byCategory[r.category] =
        (byCategory[r.category] || 0) + Number(r.totalAmount);
    }

    // By month
    const byMonthMap: Record<string, { total: number; count: number }> = {};
    for (const r of allRequests) {
      const d = r.createdAt ? new Date(r.createdAt) : new Date(r.requestDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!byMonthMap[key]) byMonthMap[key] = { total: 0, count: 0 };
      byMonthMap[key].total += Number(r.totalAmount);
      byMonthMap[key].count++;
    }
    const byMonth = Object.entries(byMonthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({ month, ...data }));

    return success(c, {
      total_requested: totalRequested,
      total_requests: totalRequests,
      pending_count: pendingCount,
      approved_count: approvedCount,
      paid_count: paidCount,
      rejected_count: rejectedCount,
      paid_this_month: paidThisMonth,
      by_category: byCategory,
      by_month: byMonth,
    });
  });

export default stats;
