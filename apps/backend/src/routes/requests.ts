import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { eq, and, sql, ilike, or, gte, lte, desc, count } from 'drizzle-orm';
import {
  createRequestSchema,
  requestQuerySchema,
  approveRequestSchema,
  rejectRequestSchema,
} from '@hotel-refund/shared';
import { db } from '../db/index.js';
import {
  refundRequests,
  users,
  departments,
  auditLogs,
} from '../db/schema/index.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { success, error } from '../utils/api-response.js';
import { generateRequestId } from '../utils/request-id.js';
import { calculateVAT } from '../utils/vat.js';
import type { AppVariables } from '../types/context.js';
import { saveUploadedFile } from '../services/upload.js';

const requests = new Hono<{ Variables: AppVariables }>();

requests.use('/*', authenticate);

function formatRequest(req: any) {
  return {
    id: req.id,
    request_date: req.requestDate,
    requester: {
      id: req.requester.id,
      name: req.requester.username,
    },
    department: {
      id: req.department.id,
      name: req.department.name,
    },
    title: req.title,
    category: req.category,
    amount: Number(req.amount),
    vat_included: req.vatIncluded,
    vat_amount: Number(req.vatAmount),
    total_amount: Number(req.totalAmount),
    status: req.status,
    evidence_url: req.evidenceUrl,
    evidence_filename: req.evidenceFilename ?? null,
    approver: req.approver
      ? { id: req.approver.id, name: req.approver.username }
      : null,
    approved_date: req.approvedDate?.toISOString() ?? null,
    rejected_reason: req.rejectedReason ?? null,
    paid_date: req.paidDate?.toISOString() ?? null,
    payment_slip_url: req.paymentSlipUrl ?? null,
    payment_reference: req.paymentReference ?? null,
    created_at: req.createdAt?.toISOString() ?? '',
    updated_at: req.updatedAt?.toISOString() ?? '',
  };
}

// GET /api/requests
requests.get('/', zValidator('query', requestQuerySchema), async (c) => {
  const payload = c.get('jwtPayload');
  const query = c.req.valid('query');

  const conditions: any[] = [];

  // Role-based filtering
  if (payload.role === 'user') {
    conditions.push(eq(refundRequests.requesterId, payload.sub));
  } else if (payload.role === 'accountant') {
    conditions.push(
      or(
        eq(refundRequests.status, 'approved'),
        eq(refundRequests.status, 'paid')
      )
    );
  }
  // approver and admin see all

  if (query.status) {
    conditions.push(eq(refundRequests.status, query.status));
  }
  if (query.category) {
    conditions.push(eq(refundRequests.category, query.category));
  }
  if (query.date_from) {
    conditions.push(gte(refundRequests.requestDate, query.date_from));
  }
  if (query.date_to) {
    conditions.push(lte(refundRequests.requestDate, query.date_to));
  }
  if (query.search) {
    const searchPattern = `%${query.search}%`;
    conditions.push(
      or(
        ilike(refundRequests.id, searchPattern),
        ilike(refundRequests.title, searchPattern)
      )
    );
  }

  const whereClause =
    conditions.length > 0 ? and(...conditions) : undefined;

  const offset = (query.page - 1) * query.limit;

  const [requestRows, totalResult] = await Promise.all([
    db.query.refundRequests.findMany({
      where: whereClause,
      with: {
        requester: true,
        department: true,
        approver: true,
      },
      orderBy: [desc(refundRequests.createdAt)],
      limit: query.limit,
      offset,
    }),
    db
      .select({ count: count() })
      .from(refundRequests)
      .where(whereClause),
  ]);

  const total = totalResult[0]?.count ?? 0;

  return success(c, {
    requests: requestRows.map(formatRequest),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      total_pages: Math.ceil(total / query.limit),
    },
  });
});

// GET /api/requests/:id
requests.get('/:id', async (c) => {
  const id = c.req.param('id');

  const req = await db.query.refundRequests.findFirst({
    where: eq(refundRequests.id, id),
    with: {
      requester: true,
      department: true,
      approver: true,
    },
  });

  if (!req) {
    return error(c, 'Request not found', 404);
  }

  return success(c, formatRequest(req));
});

// POST /api/requests
requests.post('/', async (c) => {
  const payload = c.get('jwtPayload');
  const formData = await c.req.formData();

  const title = formData.get('title') as string;
  const category = formData.get('category') as string;
  const request_date = formData.get('request_date') as string;
  const amountStr = formData.get('amount') as string;
  const vat_included = formData.get('vat_included') === 'true';
  const evidence = formData.get('evidence') as File | null;

  if (!title || !category || !request_date || !amountStr) {
    return error(c, 'Missing required fields', 400);
  }

  const amount = parseFloat(amountStr);
  if (isNaN(amount) || amount <= 0) {
    return error(c, 'Invalid amount', 400);
  }

  const { vatAmount, totalAmount } = calculateVAT(amount, vat_included);
  const requestId = await generateRequestId();

  let evidenceUrl: string | null = null;
  let evidenceFilename: string | null = null;
  let evidenceFileSize: number | null = null;
  let evidenceMimeType: string | null = null;

  if (evidence && evidence.size > 0) {
    const result = await saveUploadedFile(evidence, 'receipts');
    evidenceUrl = result.url;
    evidenceFilename = result.filename;
    evidenceFileSize = result.size;
    evidenceMimeType = result.mimeType;
  }

  // Get user's department
  const user = await db.query.users.findFirst({
    where: eq(users.id, payload.sub),
  });

  if (!user || !user.departmentId) {
    return error(c, 'User department not found', 400);
  }

  await db.insert(refundRequests).values({
    id: requestId,
    requesterId: payload.sub,
    departmentId: user.departmentId,
    title,
    category,
    requestDate: request_date,
    amount: amount.toFixed(2),
    vatIncluded: vat_included,
    vatAmount: vatAmount.toFixed(2),
    totalAmount: totalAmount.toFixed(2),
    status: 'pending',
    evidenceUrl,
    evidenceFilename,
    evidenceFileSize,
    evidenceMimeType,
  });

  // Create audit log
  await db.insert(auditLogs).values({
    requestId,
    actorId: payload.sub,
    action: 'created',
    newData: { title, category, amount, vat_included },
  });

  return success(
    c,
    {
      id: requestId,
      request_date,
      title,
      category,
      amount,
      vat_included,
      vat_amount: vatAmount,
      total_amount: totalAmount,
      status: 'pending',
      evidence_url: evidenceUrl,
      created_at: new Date().toISOString(),
    },
    'สร้างคำขอเบิกเงินสำเร็จ',
    201
  );
});

// PATCH /api/requests/:id/approve
requests.patch(
  '/:id/approve',
  authorize('approver', 'admin'),
  zValidator('json', approveRequestSchema),
  async (c) => {
    const payload = c.get('jwtPayload');
    const id = c.req.param('id');
    const body = c.req.valid('json');

    const req = await db.query.refundRequests.findFirst({
      where: eq(refundRequests.id, id),
    });

    if (!req) {
      return error(c, 'Request not found', 404);
    }

    if (req.status !== 'pending') {
      return error(c, 'Request is not pending', 400);
    }

    const now = new Date();
    await db
      .update(refundRequests)
      .set({
        status: 'approved',
        approverId: payload.sub,
        approvedDate: now,
        updatedAt: now,
      })
      .where(eq(refundRequests.id, id));

    await db.insert(auditLogs).values({
      requestId: id,
      actorId: payload.sub,
      action: 'approved',
      comment: body.comment ?? null,
      oldData: { status: 'pending' },
      newData: { status: 'approved' },
    });

    const approver = await db.query.users.findFirst({
      where: eq(users.id, payload.sub),
    });

    return success(
      c,
      {
        id,
        status: 'approved',
        approver: approver
          ? { id: approver.id, name: approver.username }
          : null,
        approved_date: now.toISOString(),
      },
      'อนุมัติคำขอสำเร็จ'
    );
  }
);

// PATCH /api/requests/:id/reject
requests.patch(
  '/:id/reject',
  authorize('approver', 'admin'),
  zValidator('json', rejectRequestSchema),
  async (c) => {
    const payload = c.get('jwtPayload');
    const id = c.req.param('id');
    const { reason } = c.req.valid('json');

    const req = await db.query.refundRequests.findFirst({
      where: eq(refundRequests.id, id),
    });

    if (!req) {
      return error(c, 'Request not found', 404);
    }

    if (req.status !== 'pending') {
      return error(c, 'Request is not pending', 400);
    }

    const now = new Date();
    await db
      .update(refundRequests)
      .set({
        status: 'rejected',
        approverId: payload.sub,
        approvedDate: now,
        rejectedReason: reason,
        updatedAt: now,
      })
      .where(eq(refundRequests.id, id));

    await db.insert(auditLogs).values({
      requestId: id,
      actorId: payload.sub,
      action: 'rejected',
      comment: reason,
      oldData: { status: 'pending' },
      newData: { status: 'rejected' },
    });

    const approver = await db.query.users.findFirst({
      where: eq(users.id, payload.sub),
    });

    return success(
      c,
      {
        id,
        status: 'rejected',
        rejected_reason: reason,
        approver: approver
          ? { id: approver.id, name: approver.username }
          : null,
        approved_date: now.toISOString(),
      },
      'ไม่อนุมัติคำขอแล้ว'
    );
  }
);

// PATCH /api/requests/:id/pay
requests.patch(
  '/:id/pay',
  authorize('accountant', 'admin'),
  async (c) => {
    const payload = c.get('jwtPayload');
    const id = c.req.param('id');

    const req = await db.query.refundRequests.findFirst({
      where: eq(refundRequests.id, id),
    });

    if (!req) {
      return error(c, 'Request not found', 404);
    }

    if (req.status !== 'approved') {
      return error(c, 'Request is not approved', 400);
    }

    const formData = await c.req.formData();
    const paymentReference = (formData.get('payment_reference') as string) || '';
    const comment = (formData.get('comment') as string) || '';
    const paymentSlip = formData.get('payment_slip') as File | null;

    let paymentSlipUrl: string | null = null;
    if (paymentSlip && paymentSlip.size > 0) {
      const result = await saveUploadedFile(paymentSlip, 'payments');
      paymentSlipUrl = result.url;
    }

    const now = new Date();
    await db
      .update(refundRequests)
      .set({
        status: 'paid',
        paidDate: now,
        paymentSlipUrl,
        paymentReference: paymentReference || null,
        updatedAt: now,
      })
      .where(eq(refundRequests.id, id));

    await db.insert(auditLogs).values({
      requestId: id,
      actorId: payload.sub,
      action: 'paid',
      comment: comment || null,
      oldData: { status: 'approved' },
      newData: { status: 'paid' },
    });

    return success(
      c,
      {
        id,
        status: 'paid',
        paid_date: now.toISOString(),
        payment_reference: paymentReference || null,
        payment_slip_url: paymentSlipUrl,
      },
      'บันทึกการจ่ายเงินสำเร็จ'
    );
  }
);

// GET /api/requests/:id/audit-logs
requests.get('/:id/audit-logs', async (c) => {
  const id = c.req.param('id');

  const logs = await db.query.auditLogs.findMany({
    where: eq(auditLogs.requestId, id),
    with: { actor: true },
    orderBy: [auditLogs.createdAt],
  });

  return success(
    c,
    logs.map((log) => ({
      id: log.id,
      action: log.action,
      actor: {
        id: log.actor.id,
        name: log.actor.username,
      },
      comment: log.comment,
      created_at: log.createdAt?.toISOString() ?? '',
    }))
  );
});

export default requests;
