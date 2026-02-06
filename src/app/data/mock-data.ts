export type RefundStatus = 'pending' | 'approved' | 'rejected' | 'paid';
export type ExpenseCategory = 'Travel' | 'Food' | 'Equipment' | 'Office Supplies' | 'Other';

export interface RefundRequest {
  id: string;
  requestDate: string;
  requesterId: string;
  requesterName: string;
  department: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  vatIncluded: boolean;
  vatAmount: number;
  totalAmount: number;
  status: RefundStatus;
  evidenceUrl?: string;
  approverId?: string;
  approverName?: string;
  approvedDate?: string;
  rejectedReason?: string;
  paidDate?: string;
  paymentSlipUrl?: string;
}

export interface AuditLog {
  id: string;
  requestId: string;
  actorId: string;
  actorName: string;
  action: 'created' | 'approved' | 'rejected' | 'paid';
  timestamp: string;
  comment?: string;
}

export const MOCK_REFUND_REQUESTS: RefundRequest[] = [
  {
    id: 'REQ-2026-001',
    requestDate: '2026-02-01',
    requesterId: '1',
    requesterName: 'John Doe',
    department: 'Sales',
    title: 'ค่าเดินทางพบลูกค้า - กรุงเทพฯ',
    category: 'Travel',
    amount: 3500,
    vatIncluded: true,
    vatAmount: 245,
    totalAmount: 3745,
    status: 'paid',
    evidenceUrl: 'receipt-001.jpg',
    approverId: '2',
    approverName: 'Sarah Manager',
    approvedDate: '2026-02-02',
    paidDate: '2026-02-03',
    paymentSlipUrl: 'payment-001.jpg',
  },
  {
    id: 'REQ-2026-002',
    requestDate: '2026-02-03',
    requesterId: '1',
    requesterName: 'John Doe',
    department: 'Sales',
    title: 'ค่าอาหารเลี้ยงลูกค้า',
    category: 'Food',
    amount: 2800,
    vatIncluded: true,
    vatAmount: 196,
    totalAmount: 2996,
    status: 'approved',
    evidenceUrl: 'receipt-002.jpg',
    approverId: '2',
    approverName: 'Sarah Manager',
    approvedDate: '2026-02-04',
  },
  {
    id: 'REQ-2026-003',
    requestDate: '2026-02-04',
    requesterId: '5',
    requesterName: 'Emily Chen',
    department: 'Marketing',
    title: 'ซื้ออุปกรณ์ทำงาน - Notebook',
    category: 'Equipment',
    amount: 45000,
    vatIncluded: true,
    vatAmount: 3150,
    totalAmount: 48150,
    status: 'pending',
    evidenceUrl: 'receipt-003.jpg',
  },
  {
    id: 'REQ-2026-004',
    requestDate: '2026-02-05',
    requesterId: '6',
    requesterName: 'David Kim',
    department: 'IT',
    title: 'ค่าเดินทางประชุม - เชียงใหม่',
    category: 'Travel',
    amount: 8500,
    vatIncluded: false,
    vatAmount: 0,
    totalAmount: 8500,
    status: 'pending',
    evidenceUrl: 'receipt-004.jpg',
  },
  {
    id: 'REQ-2026-005',
    requestDate: '2026-02-05',
    requesterId: '7',
    requesterName: 'Lisa Wong',
    department: 'HR',
    title: 'ซื้อเครื่องเขียนสำนักงาน',
    category: 'Office Supplies',
    amount: 1200,
    vatIncluded: true,
    vatAmount: 84,
    totalAmount: 1284,
    status: 'rejected',
    evidenceUrl: 'receipt-005.jpg',
    approverId: '2',
    approverName: 'Sarah Manager',
    approvedDate: '2026-02-06',
    rejectedReason: 'ไม่สอดคล้องกับงบประมาณที่กำหนด กรุณาปรับลดจำนวนเงิน',
  },
  {
    id: 'REQ-2026-006',
    requestDate: '2026-01-28',
    requesterId: '1',
    requesterName: 'John Doe',
    department: 'Sales',
    title: 'ค่าที่พักเดินทางต่างจังหวัด',
    category: 'Travel',
    amount: 2500,
    vatIncluded: true,
    vatAmount: 175,
    totalAmount: 2675,
    status: 'paid',
    evidenceUrl: 'receipt-006.jpg',
    approverId: '2',
    approverName: 'Sarah Manager',
    approvedDate: '2026-01-29',
    paidDate: '2026-01-30',
    paymentSlipUrl: 'payment-006.jpg',
  },
  {
    id: 'REQ-2026-007',
    requestDate: '2026-01-25',
    requesterId: '8',
    requesterName: 'Tom Anderson',
    department: 'Operations',
    title: 'ค่าน้ำมันรถตู้ส่งสินค้า',
    category: 'Other',
    amount: 3200,
    vatIncluded: false,
    vatAmount: 0,
    totalAmount: 3200,
    status: 'paid',
    evidenceUrl: 'receipt-007.jpg',
    approverId: '2',
    approverName: 'Sarah Manager',
    approvedDate: '2026-01-26',
    paidDate: '2026-01-27',
    paymentSlipUrl: 'payment-007.jpg',
  },
];

export const MOCK_AUDIT_LOGS: AuditLog[] = [
  // REQ-2026-001
  {
    id: 'LOG-001',
    requestId: 'REQ-2026-001',
    actorId: '1',
    actorName: 'John Doe',
    action: 'created',
    timestamp: '2026-02-01T09:30:00',
  },
  {
    id: 'LOG-002',
    requestId: 'REQ-2026-001',
    actorId: '2',
    actorName: 'Sarah Manager',
    action: 'approved',
    timestamp: '2026-02-02T14:15:00',
    comment: 'อนุมัติตามเอกสารหลักฐาน',
  },
  {
    id: 'LOG-003',
    requestId: 'REQ-2026-001',
    actorId: '3',
    actorName: 'Mike Accountant',
    action: 'paid',
    timestamp: '2026-02-03T10:00:00',
    comment: 'โอนเงินเรียบร้อยแล้ว',
  },
  // REQ-2026-002
  {
    id: 'LOG-004',
    requestId: 'REQ-2026-002',
    actorId: '1',
    actorName: 'John Doe',
    action: 'created',
    timestamp: '2026-02-03T10:15:00',
  },
  {
    id: 'LOG-005',
    requestId: 'REQ-2026-002',
    actorId: '2',
    actorName: 'Sarah Manager',
    action: 'approved',
    timestamp: '2026-02-04T09:20:00',
    comment: 'ค่าใช้จ่ายสมเหตุสมผล อนุมัติ',
  },
  // REQ-2026-003
  {
    id: 'LOG-006',
    requestId: 'REQ-2026-003',
    actorId: '5',
    actorName: 'Emily Chen',
    action: 'created',
    timestamp: '2026-02-04T14:30:00',
  },
  // REQ-2026-004
  {
    id: 'LOG-007',
    requestId: 'REQ-2026-004',
    actorId: '6',
    actorName: 'David Kim',
    action: 'created',
    timestamp: '2026-02-05T08:45:00',
  },
  // REQ-2026-005
  {
    id: 'LOG-008',
    requestId: 'REQ-2026-005',
    actorId: '7',
    actorName: 'Lisa Wong',
    action: 'created',
    timestamp: '2026-02-05T11:00:00',
  },
  {
    id: 'LOG-009',
    requestId: 'REQ-2026-005',
    actorId: '2',
    actorName: 'Sarah Manager',
    action: 'rejected',
    timestamp: '2026-02-06T10:30:00',
    comment: 'ไม่สอดคล้องกับงบประมาณที่กำหนด กรุณาปรับลดจำนวนเงิน',
  },
  // REQ-2026-006
  {
    id: 'LOG-010',
    requestId: 'REQ-2026-006',
    actorId: '1',
    actorName: 'John Doe',
    action: 'created',
    timestamp: '2026-01-28T16:20:00',
  },
  {
    id: 'LOG-011',
    requestId: 'REQ-2026-006',
    actorId: '2',
    actorName: 'Sarah Manager',
    action: 'approved',
    timestamp: '2026-01-29T09:00:00',
    comment: 'อนุมัติ',
  },
  {
    id: 'LOG-012',
    requestId: 'REQ-2026-006',
    actorId: '3',
    actorName: 'Mike Accountant',
    action: 'paid',
    timestamp: '2026-01-30T11:30:00',
    comment: 'จ่ายเงินผ่านระบบ banking',
  },
  // REQ-2026-007
  {
    id: 'LOG-013',
    requestId: 'REQ-2026-007',
    actorId: '8',
    actorName: 'Tom Anderson',
    action: 'created',
    timestamp: '2026-01-25T13:15:00',
  },
  {
    id: 'LOG-014',
    requestId: 'REQ-2026-007',
    actorId: '2',
    actorName: 'Sarah Manager',
    action: 'approved',
    timestamp: '2026-01-26T08:45:00',
    comment: 'อนุมัติค่าน้ำมัน',
  },
  {
    id: 'LOG-015',
    requestId: 'REQ-2026-007',
    actorId: '3',
    actorName: 'Mike Accountant',
    action: 'paid',
    timestamp: '2026-01-27T15:00:00',
    comment: 'โอนเงินสำเร็จ',
  },
];

// Helper function to get audit logs for a specific request
export function getAuditLogsForRequest(requestId: string): AuditLog[] {
  return MOCK_AUDIT_LOGS.filter((log) => log.requestId === requestId).sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
}