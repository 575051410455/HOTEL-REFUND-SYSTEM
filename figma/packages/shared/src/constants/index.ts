export const USER_ROLES = ['user', 'approver', 'accountant', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'paid'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const EXPENSE_CATEGORIES = ['Travel', 'Food', 'Equipment', 'Office Supplies', 'Other'] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const AUDIT_ACTIONS = ['created', 'approved', 'rejected', 'paid', 'updated', 'deleted'] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];
