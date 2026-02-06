import { db } from '../db/index.js';
import { refundRequests } from '../db/schema/index.js';
import { sql } from 'drizzle-orm';

export async function generateRequestId(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `REQ-${year}-`;

  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(refundRequests)
    .where(sql`${refundRequests.id} LIKE ${prefix + '%'}`);

  const nextNum = (result[0]?.count ?? 0) + 1;
  return `${prefix}${String(nextNum).padStart(3, '0')}`;
}
