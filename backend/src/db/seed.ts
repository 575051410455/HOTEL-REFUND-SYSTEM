import { db } from './index.js';
import { users, departments, refundRequests, auditLogs } from './schema/index.js';
import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';

async function seed() {
  console.log('Seeding database...');

  const hashPassword = await bcrypt.hash('admin123', 10);

  // Clear existing data
  await db.execute(sql`TRUNCATE audit_logs, notifications, sessions, refund_requests, users, departments CASCADE`);

  // Create departments
  const [salesDept] = await db
    .insert(departments)
    .values({ name: 'Sales', code: 'D001' })
    .returning();

  const [financeDept] = await db
    .insert(departments)
    .values({ name: 'Finance', code: 'D002' })
    .returning();

  const [marketingDept] = await db
    .insert(departments)
    .values({ name: 'Marketing', code: 'D003' })
    .returning();

  const [itDept] = await db
    .insert(departments)
    .values({ name: 'IT', code: 'D004' })
    .returning();

  const [hrDept] = await db
    .insert(departments)
    .values({ name: 'HR', code: 'D005' })
    .returning();

  const [opsDept] = await db
    .insert(departments)
    .values({ name: 'Operations', code: 'D006' })
    .returning();

  console.log('Departments created');

  if (!salesDept || !financeDept || !marketingDept || !itDept || !hrDept || !opsDept ) {
  throw new Error("❌ Error: One or more departments not found/created!");
}

if (!johnDoe || !sarahManager || !mikeAccountant || !adminUser || !emilyChen || !davidKim || !lisaWong || !tomAnderson) {
    throw new Error("❌ Error: Failed to create one or more users!");
  }

  // Create users
  const userPassword = await bcrypt.hash('user123', 10);
  const approverPassword = await bcrypt.hash('approver123', 10);
  const accountantPassword = await bcrypt.hash('accountant123', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);
  const genericPassword = await bcrypt.hash('password123', 10);

  const [johnDoe] = await db
    .insert(users)
    .values({
      email: 'user@company.com',
      password: userPassword,
      fullName: 'John Doe',
      role: 'user',
      departmentId: salesDept.id,
    })
    .returning();

  const [sarahManager] = await db
    .insert(users)
    .values({
      email: 'approver@company.com',
      password: approverPassword,
      fullName: 'Sarah Manager',
      role: 'approver',
      departmentId: salesDept.id,
    })
    .returning();

  const [mikeAccountant] = await db
    .insert(users)
    .values({
      email: 'accountant@company.com',
      password: accountantPassword,
      fullName: 'Mike Accountant',
      role: 'accountant',
      departmentId: financeDept.id,
    })
    .returning();

  const [adminUser] = await db
    .insert(users)
    .values({
      email: 'admin@company.com',
      password: adminPassword,
      fullName: 'Admin User',
      role: 'admin',
      departmentId: financeDept.id,
    })
    .returning();

  const [emilyChen] = await db
    .insert(users)
    .values({
      email: 'emily@company.com',
      password: genericPassword,
      fullName: 'Emily Chen',
      role: 'user',
      departmentId: marketingDept.id,
    })
    .returning();

  const [davidKim] = await db
    .insert(users)
    .values({
      email: 'david@company.com',
      password: genericPassword,
      fullName: 'David Kim',
      role: 'user',
      departmentId: itDept.id,
    })
    .returning();

  const [lisaWong] = await db
    .insert(users)
    .values({
      email: 'lisa@company.com',
      password: genericPassword,
      fullName: 'Lisa Wong',
      role: 'user',
      departmentId: hrDept.id,
    })
    .returning();

  const [tomAnderson] = await db
    .insert(users)
    .values({
      email: 'tom@company.com',
      password: genericPassword,
      fullName: 'Tom Anderson',
      role: 'user',
      departmentId: opsDept.id,
    })
    .returning();

  // Update department managers
  await db
    .update(departments)
    .set({ managerId: sarahManager.id })
    .where(sql`${departments.id} = ${salesDept.id}`);

  console.log('Users created');

  // Create refund requests
  const req1Id = 'REQ-2026-001';
  await db.insert(refundRequests).values({
    id: req1Id,
    requesterId: johnDoe.id,
    departmentId: salesDept.id,
    title: 'ค่าเดินทางพบลูกค้า - กรุงเทพฯ',
    category: 'Travel',
    requestDate: '2026-02-01',
    amount: '3500.00',
    vatIncluded: true,
    vatAmount: '245.00',
    totalAmount: '3745.00',
    status: 'paid',
    evidenceUrl: null,
    approverId: sarahManager.id,
    approvedDate: new Date('2026-02-02T14:15:00Z'),
    paidDate: new Date('2026-02-03T10:00:00Z'),
    paymentSlipUrl: null,
    createdAt: new Date('2026-02-01T09:30:00Z'),
  });

  const req2Id = 'REQ-2026-002';
  await db.insert(refundRequests).values({
    id: req2Id,
    requesterId: johnDoe.id,
    departmentId: salesDept.id,
    title: 'ค่าอาหารเลี้ยงลูกค้า',
    category: 'Food',
    requestDate: '2026-02-03',
    amount: '2800.00',
    vatIncluded: true,
    vatAmount: '196.00',
    totalAmount: '2996.00',
    status: 'approved',
    evidenceUrl: null,
    approverId: sarahManager.id,
    approvedDate: new Date('2026-02-04T09:20:00Z'),
    createdAt: new Date('2026-02-03T10:15:00Z'),
  });

  const req3Id = 'REQ-2026-003';
  await db.insert(refundRequests).values({
    id: req3Id,
    requesterId: emilyChen.id,
    departmentId: marketingDept.id,
    title: 'ซื้ออุปกรณ์ทำงาน - Notebook',
    category: 'Equipment',
    requestDate: '2026-02-04',
    amount: '45000.00',
    vatIncluded: true,
    vatAmount: '3150.00',
    totalAmount: '48150.00',
    status: 'pending',
    evidenceUrl: null,
    createdAt: new Date('2026-02-04T14:30:00Z'),
  });

  const req4Id = 'REQ-2026-004';
  await db.insert(refundRequests).values({
    id: req4Id,
    requesterId: davidKim.id,
    departmentId: itDept.id,
    title: 'ค่าเดินทางประชุม - เชียงใหม่',
    category: 'Travel',
    requestDate: '2026-02-05',
    amount: '8500.00',
    vatIncluded: false,
    vatAmount: '0.00',
    totalAmount: '8500.00',
    status: 'pending',
    evidenceUrl: null,
    createdAt: new Date('2026-02-05T08:45:00Z'),
  });

  const req5Id = 'REQ-2026-005';
  await db.insert(refundRequests).values({
    id: req5Id,
    requesterId: lisaWong.id,
    departmentId: hrDept.id,
    title: 'ซื้อเครื่องเขียนสำนักงาน',
    category: 'Office Supplies',
    requestDate: '2026-02-05',
    amount: '1200.00',
    vatIncluded: true,
    vatAmount: '84.00',
    totalAmount: '1284.00',
    status: 'rejected',
    evidenceUrl: null,
    approverId: sarahManager.id,
    approvedDate: new Date('2026-02-06T10:30:00Z'),
    rejectedReason: 'ไม่สอดคล้องกับงบประมาณที่กำหนด กรุณาปรับลดจำนวนเงิน',
    createdAt: new Date('2026-02-05T11:00:00Z'),
  });

  const req6Id = 'REQ-2026-006';
  await db.insert(refundRequests).values({
    id: req6Id,
    requesterId: johnDoe.id,
    departmentId: salesDept.id,
    title: 'ค่าที่พักเดินทางต่างจังหวัด',
    category: 'Travel',
    requestDate: '2026-01-28',
    amount: '2500.00',
    vatIncluded: true,
    vatAmount: '175.00',
    totalAmount: '2675.00',
    status: 'paid',
    evidenceUrl: null,
    approverId: sarahManager.id,
    approvedDate: new Date('2026-01-29T09:00:00Z'),
    paidDate: new Date('2026-01-30T11:30:00Z'),
    paymentSlipUrl: null,
    createdAt: new Date('2026-01-28T16:20:00Z'),
  });

  const req7Id = 'REQ-2026-007';
  await db.insert(refundRequests).values({
    id: req7Id,
    requesterId: tomAnderson.id,
    departmentId: opsDept.id,
    title: 'ค่าน้ำมันรถตู้ส่งสินค้า',
    category: 'Other',
    requestDate: '2026-01-25',
    amount: '3200.00',
    vatIncluded: false,
    vatAmount: '0.00',
    totalAmount: '3200.00',
    status: 'paid',
    evidenceUrl: null,
    approverId: sarahManager.id,
    approvedDate: new Date('2026-01-26T08:45:00Z'),
    paidDate: new Date('2026-01-27T15:00:00Z'),
    paymentSlipUrl: null,
    createdAt: new Date('2026-01-25T13:15:00Z'),
  });

  console.log('Refund requests created');

  // Create audit logs
  const auditLogData = [
    // REQ-2026-001
    { requestId: req1Id, actorId: johnDoe.id, action: 'created', comment: null, createdAt: new Date('2026-02-01T09:30:00Z') },
    { requestId: req1Id, actorId: sarahManager.id, action: 'approved', comment: 'อนุมัติตามเอกสารหลักฐาน', createdAt: new Date('2026-02-02T14:15:00Z') },
    { requestId: req1Id, actorId: mikeAccountant.id, action: 'paid', comment: 'โอนเงินเรียบร้อยแล้ว', createdAt: new Date('2026-02-03T10:00:00Z') },
    // REQ-2026-002
    { requestId: req2Id, actorId: johnDoe.id, action: 'created', comment: null, createdAt: new Date('2026-02-03T10:15:00Z') },
    { requestId: req2Id, actorId: sarahManager.id, action: 'approved', comment: 'ค่าใช้จ่ายสมเหตุสมผล อนุมัติ', createdAt: new Date('2026-02-04T09:20:00Z') },
    // REQ-2026-003
    { requestId: req3Id, actorId: emilyChen.id, action: 'created', comment: null, createdAt: new Date('2026-02-04T14:30:00Z') },
    // REQ-2026-004
    { requestId: req4Id, actorId: davidKim.id, action: 'created', comment: null, createdAt: new Date('2026-02-05T08:45:00Z') },
    // REQ-2026-005
    { requestId: req5Id, actorId: lisaWong.id, action: 'created', comment: null, createdAt: new Date('2026-02-05T11:00:00Z') },
    { requestId: req5Id, actorId: sarahManager.id, action: 'rejected', comment: 'ไม่สอดคล้องกับงบประมาณที่กำหนด กรุณาปรับลดจำนวนเงิน', createdAt: new Date('2026-02-06T10:30:00Z') },
    // REQ-2026-006
    { requestId: req6Id, actorId: johnDoe.id, action: 'created', comment: null, createdAt: new Date('2026-01-28T16:20:00Z') },
    { requestId: req6Id, actorId: sarahManager.id, action: 'approved', comment: 'อนุมัติ', createdAt: new Date('2026-01-29T09:00:00Z') },
    { requestId: req6Id, actorId: mikeAccountant.id, action: 'paid', comment: 'จ่ายเงินผ่านระบบ banking', createdAt: new Date('2026-01-30T11:30:00Z') },
    // REQ-2026-007
    { requestId: req7Id, actorId: tomAnderson.id, action: 'created', comment: null, createdAt: new Date('2026-01-25T13:15:00Z') },
    { requestId: req7Id, actorId: sarahManager.id, action: 'approved', comment: 'อนุมัติค่าน้ำมัน', createdAt: new Date('2026-01-26T08:45:00Z') },
    { requestId: req7Id, actorId: mikeAccountant.id, action: 'paid', comment: 'โอนเงินสำเร็จ', createdAt: new Date('2026-01-27T15:00:00Z') },
  ];

  await db.insert(auditLogs).values(auditLogData);

  console.log('Audit logs created');
  console.log('Seed completed successfully!');
  console.log('\nTest accounts:');
  console.log('  User:       user@company.com / user123');
  console.log('  Approver:   approver@company.com / approver123');
  console.log('  Accountant: accountant@company.com / accountant123');
  console.log('  Admin:      admin@company.com / admin123');

  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
