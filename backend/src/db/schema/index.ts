import { pgTable, text, timestamp, uuid, varchar, boolean, pgEnum, integer, decimal, date, jsonb, index, serial } from "drizzle-orm/pg-core";
import { relations } from 'drizzle-orm';


// Departments table
export const departments = pgTable('departments', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 50 }).unique().notNull(),
  managerId: uuid('manager_id'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});


// Users table
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  role: varchar('role', { length: 50 }).notNull(),
  departmentId: uuid("department_id").references(() => departments.id),
  phone: varchar("phone", { length: 20 }),
  avatar: text("avatar"),
  isActive: boolean("is_active").notNull().default(true),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


export const refundRequests = pgTable('refund_requests', {
  id: varchar('id', { length: 50 }).primaryKey(),
  requesterId: uuid('requester_id')
    .notNull()
    .references(() => users.id),
  departmentId: uuid('department_id')
    .notNull()
    .references(() => departments.id),
  title: text('title').notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  requestDate: date('request_date').notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  vatIncluded: boolean('vat_included').default(true),
  vatAmount: decimal('vat_amount', { precision: 10, scale: 2 }).default('0'),
  totalAmount: decimal('total_amount', { precision: 10, scale: 2 }).notNull(),
  status: varchar('status', { length: 50 }).notNull().default('pending'),
  evidenceUrl: text('evidence_url'),
  evidenceFilename: varchar('evidence_filename', { length: 255 }),
  evidenceFileSize: integer('evidence_file_size'),
  evidenceMimeType: varchar('evidence_mime_type', { length: 100 }),
  approverId: uuid('approver_id').references(() => users.id),
  approvedDate: timestamp('approved_date'),
  rejectedReason: text('rejected_reason'),
  paidDate: timestamp('paid_date'),
  paymentSlipUrl: text('payment_slip_url'),
  paymentReference: varchar('payment_reference', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Audit logs table
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  requestId: varchar('request_id', { length: 50 })
    .notNull()
    .references(() => refundRequests.id, { onDelete: 'cascade' }),
  actorId: uuid('actor_id')
    .notNull()
    .references(() => users.id),
  action: varchar('action', { length: 50 }).notNull(),
  comment: text('comment'),
  oldData: jsonb('old_data'),
  newData: jsonb('new_data'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow(),
});


// Refresh tokens table
export const refreshTokens = pgTable("refresh_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  requestId: varchar('request_id', { length: 50 }).references(
    () => refundRequests.id,
    { onDelete: 'cascade' }
  ),
  type: varchar('type', { length: 50 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').default(false),
  readAt: timestamp('read_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Activity logs table (general: login, logout, user management, etc.)
export const activityLogs = pgTable('activity_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  userName: varchar('user_name', { length: 255 }).notNull(),
  action: varchar('action', { length: 50 }).notNull(),
  comment: text('comment'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  token: varchar('token', { length: 500 }).unique().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow(),
});


// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  department: one(departments, {
    fields: [users.departmentId],
    references: [departments.id],
  }),
  requests: many(refundRequests),
  auditLogs: many(auditLogs),
}));

export const departmentsRelations = relations(departments, ({ many }) => ({
  users: many(users),
  requests: many(refundRequests),
}));

export const refundRequestsRelations = relations(
  refundRequests,
  ({ one, many }) => ({
    requester: one(users, {
      fields: [refundRequests.requesterId],
      references: [users.id],
      relationName: 'requester',
    }),
    department: one(departments, {
      fields: [refundRequests.departmentId],
      references: [departments.id],
    }),
    approver: one(users, {
      fields: [refundRequests.approverId],
      references: [users.id],
      relationName: 'approver',
    }),
    auditLogs: many(auditLogs),
  })
);

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  request: one(refundRequests, {
    fields: [auditLogs.requestId],
    references: [refundRequests.id],
  }),
  actor: one(users, {
    fields: [auditLogs.actorId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  request: one(refundRequests, {
    fields: [notifications.requestId],
    references: [refundRequests.id],
  }),
}));

// Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type NewRefreshToken = typeof refreshTokens.$inferInsert;

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert; 

export type Department = typeof departments.$inferSelect;
export type NewDepartment = typeof departments.$inferInsert;

export type RefundRequest = typeof refundRequests.$inferSelect;
export type NewRefundRequest = typeof refundRequests.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
export type NotificationWithRequest = Notification & {
  request?: {
    id: string;
    title: string;
    status: string;
  } | null;
};

export type ActivityLog = typeof activityLogs.$inferSelect;
export type NewActivityLog = typeof activityLogs.$inferInsert;

