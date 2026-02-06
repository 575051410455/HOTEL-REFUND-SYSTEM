# Expense Refund System - Backend Documentation

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Database Schema](#database-schema)
3. [API Endpoints](#api-endpoints)
4. [Authentication & Authorization](#authentication--authorization)
5. [Business Logic & Workflows](#business-logic--workflows)
6. [File Upload & Storage](#file-upload--storage)
7. [Notification System](#notification-system)
8. [Implementation Recommendations](#implementation-recommendations)

---

## 🎯 System Overview

### User Roles
| Role | Permissions |
|------|-------------|
| **User** | สร้างคำขอเบิกเงิน, ดูคำขอของตัวเอง |
| **Approver** | อนุมัติ/ปฏิเสธคำขอ, ดูคำขอทั้งหมด |
| **Accountant** | จ่ายเงิน, ดูคำขอที่อนุมัติแล้ว, อัพโหลด payment slip |
| **Admin** | สิทธิ์ทั้งหมด, จัดการผู้ใช้, ดู Audit Logs |

### Request Status Flow
```
pending → approved → paid
    ↓
  rejected
```

---

## 🗄️ Database Schema

### 1. Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  username VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('user', 'approver', 'accountant', 'admin')),
  department_id UUID REFERENCES departments(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP,
  
  INDEX idx_users_email (email),
  INDEX idx_users_role (role),
  INDEX idx_users_department (department_id)
);
```

### 2. Departments Table
```sql
CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  manager_id UUID REFERENCES users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_departments_code (code)
);
```

### 3. Refund Requests Table
```sql
CREATE TABLE refund_requests (
  id VARCHAR(50) PRIMARY KEY, -- REQ-YYYY-XXX format
  requester_id UUID NOT NULL REFERENCES users(id),
  department_id UUID NOT NULL REFERENCES departments(id),
  
  -- Request Details
  title TEXT NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('Travel', 'Food', 'Equipment', 'Office Supplies', 'Other')),
  request_date DATE NOT NULL,
  
  -- Amount Details
  amount DECIMAL(10, 2) NOT NULL,
  vat_included BOOLEAN DEFAULT true,
  vat_amount DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL,
  
  -- Status & Workflow
  status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  
  -- Evidence
  evidence_url TEXT,
  evidence_filename VARCHAR(255),
  evidence_file_size INTEGER,
  evidence_mime_type VARCHAR(100),
  
  -- Approval Details
  approver_id UUID REFERENCES users(id),
  approved_date TIMESTAMP,
  rejected_reason TEXT,
  
  -- Payment Details
  paid_date TIMESTAMP,
  payment_slip_url TEXT,
  payment_reference VARCHAR(255),
  
  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_requests_requester (requester_id),
  INDEX idx_requests_status (status),
  INDEX idx_requests_date (request_date),
  INDEX idx_requests_department (department_id),
  INDEX idx_requests_approver (approver_id)
);
```

### 4. Audit Logs Table
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id VARCHAR(50) NOT NULL REFERENCES refund_requests(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES users(id),
  
  action VARCHAR(50) NOT NULL CHECK (action IN ('created', 'approved', 'rejected', 'paid', 'updated', 'deleted')),
  comment TEXT,
  
  -- Snapshot of changed data (JSONB for flexibility)
  old_data JSONB,
  new_data JSONB,
  
  ip_address VARCHAR(45),
  user_agent TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_audit_request (request_id),
  INDEX idx_audit_actor (actor_id),
  INDEX idx_audit_action (action),
  INDEX idx_audit_created (created_at)
);
```

### 5. Notifications Table (Optional)
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  request_id VARCHAR(50) REFERENCES refund_requests(id) ON DELETE CASCADE,
  
  type VARCHAR(50) NOT NULL, -- 'request_created', 'request_approved', 'request_rejected', 'payment_completed'
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_notifications_user (user_id),
  INDEX idx_notifications_read (is_read),
  INDEX idx_notifications_created (created_at)
);
```

### 6. Sessions Table (for JWT alternative)
```sql
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(500) UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  INDEX idx_sessions_user (user_id),
  INDEX idx_sessions_token (token),
  INDEX idx_sessions_expires (expires_at)
);
```

---

## 🔌 API Endpoints

### Authentication Endpoints

#### POST `/api/auth/login`
เข้าสู่ระบบ

**Request:**
```json
{
  "email": "user@company.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "uuid",
      "username": "John Doe",
      "email": "user@company.com",
      "role": "user",
      "department_id": "uuid",
      "department_name": "Sales"
    }
  }
}
```

**Response (401):**
```json
{
  "success": false,
  "error": "Invalid email or password"
}
```

---

#### POST `/api/auth/logout`
ออกจากระบบ

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

#### GET `/api/auth/me`
ดึงข้อมูลผู้ใช้ที่ล็อกอินอยู่

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "username": "John Doe",
    "email": "user@company.com",
    "role": "user",
    "department_id": "uuid",
    "department_name": "Sales"
  }
}
```

---

### Refund Request Endpoints

#### GET `/api/requests`
ดึงรายการคำขอทั้งหมด (กรองตาม role)

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `status` - pending, approved, rejected, paid (optional)
- `category` - Travel, Food, Equipment, Office Supplies, Other (optional)
- `date_from` - YYYY-MM-DD (optional)
- `date_to` - YYYY-MM-DD (optional)
- `search` - ค้นหาจาก title, id, requester name (optional)
- `page` - หน้าที่ต้องการ (default: 1)
- `limit` - จำนวนต่อหน้า (default: 20)

**Business Logic:**
- **User**: เห็นเฉพาะคำขอของตัวเอง
- **Approver**: เห็นคำขอทั้งหมด
- **Accountant**: เห็นคำขอที่ approved และ paid
- **Admin**: เห็นคำขอทั้งหมด

**Response (200):**
```json
{
  "success": true,
  "data": {
    "requests": [
      {
        "id": "REQ-2026-001",
        "request_date": "2026-02-01",
        "requester": {
          "id": "uuid",
          "name": "John Doe"
        },
        "department": {
          "id": "uuid",
          "name": "Sales"
        },
        "title": "ค่าเดินทางพบลูกค้า - กรุงเทพฯ",
        "category": "Travel",
        "amount": 3500.00,
        "vat_included": true,
        "vat_amount": 245.00,
        "total_amount": 3745.00,
        "status": "paid",
        "evidence_url": "https://storage.example.com/receipts/receipt-001.jpg",
        "approver": {
          "id": "uuid",
          "name": "Sarah Manager"
        },
        "approved_date": "2026-02-02T14:15:00Z",
        "paid_date": "2026-02-03T10:00:00Z",
        "created_at": "2026-02-01T09:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 50,
      "total_pages": 3
    }
  }
}
```

---

#### GET `/api/requests/:id`
ดึงรายละเอียดคำขอ

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "REQ-2026-001",
    "request_date": "2026-02-01",
    "requester": {
      "id": "uuid",
      "name": "John Doe",
      "email": "user@company.com"
    },
    "department": {
      "id": "uuid",
      "name": "Sales",
      "code": "D001"
    },
    "title": "ค่าเดินทางพบลูกค้า - กรุงเทพฯ",
    "category": "Travel",
    "amount": 3500.00,
    "vat_included": true,
    "vat_amount": 245.00,
    "total_amount": 3745.00,
    "status": "paid",
    "evidence_url": "https://storage.example.com/receipts/receipt-001.jpg",
    "evidence_filename": "receipt-001.jpg",
    "approver": {
      "id": "uuid",
      "name": "Sarah Manager"
    },
    "approved_date": "2026-02-02T14:15:00Z",
    "paid_date": "2026-02-03T10:00:00Z",
    "payment_slip_url": "https://storage.example.com/payments/payment-001.jpg",
    "payment_reference": "PAY-2026-001",
    "created_at": "2026-02-01T09:30:00Z",
    "updated_at": "2026-02-03T10:00:00Z"
  }
}
```

---

#### POST `/api/requests`
สร้างคำขอเบิกเงินใหม่

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`

**Form Data:**
```
title: "ค่าเดินทางพบลูกค้า"
category: "Travel"
request_date: "2026-02-06"
amount: 3500.00
vat_included: true
evidence: <file>
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "REQ-2026-008",
    "request_date": "2026-02-06",
    "title": "ค่าเดินทางพบลูกค้า",
    "category": "Travel",
    "amount": 3500.00,
    "vat_included": true,
    "vat_amount": 245.00,
    "total_amount": 3745.00,
    "status": "pending",
    "evidence_url": "https://storage.example.com/receipts/receipt-008.jpg",
    "created_at": "2026-02-06T10:30:00Z"
  },
  "message": "สร้างคำขอเบิกเงินสำเร็จ"
}
```

**Business Logic:**
1. Validate file upload (image only, max 10MB)
2. Upload file to storage (S3, Cloud Storage, etc.)
3. Calculate VAT if vat_included is true
4. Generate request ID (REQ-YYYY-XXX)
5. Create audit log entry (action: 'created')
6. Send notification to approvers

---

#### PATCH `/api/requests/:id/approve`
อนุมัติคำขอ (Approver, Admin only)

**Headers:** `Authorization: Bearer <token>`

**Request:**
```json
{
  "comment": "อนุมัติตามเอกสารหลักฐาน"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "REQ-2026-003",
    "status": "approved",
    "approver": {
      "id": "uuid",
      "name": "Sarah Manager"
    },
    "approved_date": "2026-02-06T14:20:00Z"
  },
  "message": "อนุมัติคำขอสำเร็จ"
}
```

**Business Logic:**
1. Check user role (must be approver or admin)
2. Check request status (must be pending)
3. Update request status to 'approved'
4. Set approver_id and approved_date
5. Create audit log entry (action: 'approved')
6. Send notification to requester and accountants

---

#### PATCH `/api/requests/:id/reject`
ไม่อนุมัติคำขอ (Approver, Admin only)

**Headers:** `Authorization: Bearer <token>`

**Request:**
```json
{
  "reason": "ไม่สอดคล้องกับนโยบายบริษัท"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "REQ-2026-003",
    "status": "rejected",
    "rejected_reason": "ไม่สอดคล้องกับนโยบายบริษัท",
    "approver": {
      "id": "uuid",
      "name": "Sarah Manager"
    },
    "approved_date": "2026-02-06T14:25:00Z"
  },
  "message": "ไม่อนุมัติคำขอแล้ว"
}
```

**Business Logic:**
1. Check user role (must be approver or admin)
2. Check request status (must be pending)
3. Validate reason is provided
4. Update request status to 'rejected'
5. Set approver_id, approved_date, and rejected_reason
6. Create audit log entry (action: 'rejected')
7. Send notification to requester

---

#### PATCH `/api/requests/:id/pay`
จ่ายเงิน (Accountant, Admin only)

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`

**Form Data:**
```
payment_reference: "PAY-2026-008"
payment_slip: <file>
comment: "โอนเงินเรียบร้อยแล้ว"
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "REQ-2026-002",
    "status": "paid",
    "paid_date": "2026-02-06T15:00:00Z",
    "payment_reference": "PAY-2026-008",
    "payment_slip_url": "https://storage.example.com/payments/payment-008.jpg"
  },
  "message": "บันทึกการจ่ายเงินสำเร็จ"
}
```

**Business Logic:**
1. Check user role (must be accountant or admin)
2. Check request status (must be approved)
3. Upload payment slip file
4. Update request status to 'paid'
5. Set paid_date, payment_reference, and payment_slip_url
6. Create audit log entry (action: 'paid')
7. Send notification to requester

---

### Statistics Endpoints

#### GET `/api/stats/dashboard`
ดึงสถิติสำหรับ dashboard

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "success": true,
  "data": {
    "total_requested": 125450.00,
    "total_requests": 50,
    "pending_count": 5,
    "approved_count": 10,
    "paid_count": 30,
    "rejected_count": 5,
    "paid_this_month": 45000.00,
    "by_category": {
      "Travel": 45000.00,
      "Food": 15000.00,
      "Equipment": 50000.00,
      "Office Supplies": 5450.00,
      "Other": 10000.00
    },
    "by_month": [
      {
        "month": "2026-01",
        "total": 35000.00,
        "count": 15
      },
      {
        "month": "2026-02",
        "total": 90450.00,
        "count": 35
      }
    ]
  }
}
```

---

### Audit Log Endpoints

#### GET `/api/requests/:id/audit-logs`
ดึง audit logs ของคำขอ

**Headers:** `Authorization: Bearer <token>`

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "action": "created",
      "actor": {
        "id": "uuid",
        "name": "John Doe"
      },
      "comment": null,
      "created_at": "2026-02-01T09:30:00Z"
    },
    {
      "id": "uuid",
      "action": "approved",
      "actor": {
        "id": "uuid",
        "name": "Sarah Manager"
      },
      "comment": "อนุมัติตามเอกสารหลักฐาน",
      "created_at": "2026-02-02T14:15:00Z"
    },
    {
      "id": "uuid",
      "action": "paid",
      "actor": {
        "id": "uuid",
        "name": "Mike Accountant"
      },
      "comment": "โอนเงินเรียบร้อยแล้ว",
      "created_at": "2026-02-03T10:00:00Z"
    }
  ]
}
```

---

### User Management Endpoints (Admin only)

#### GET `/api/users`
ดึงรายการผู้ใช้ทั้งหมด

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `role` - user, approver, accountant, admin (optional)
- `department_id` - UUID (optional)
- `is_active` - true, false (optional)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "username": "John Doe",
      "email": "user@company.com",
      "role": "user",
      "department": {
        "id": "uuid",
        "name": "Sales"
      },
      "is_active": true,
      "created_at": "2026-01-01T00:00:00Z"
    }
  ]
}
```

---

#### POST `/api/users`
สร้างผู้ใช้ใหม่

**Headers:** `Authorization: Bearer <token>`

**Request:**
```json
{
  "email": "newuser@company.com",
  "password": "password123",
  "username": "New User",
  "role": "user",
  "department_id": "uuid"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "username": "New User",
    "email": "newuser@company.com",
    "role": "user",
    "department_id": "uuid"
  },
  "message": "สร้างผู้ใช้สำเร็จ"
}
```

---

## 🔐 Authentication & Authorization

### JWT Token Structure
```json
{
  "sub": "user_id",
  "email": "user@company.com",
  "role": "user",
  "department_id": "uuid",
  "iat": 1234567890,
  "exp": 1234654290
}
```

### Token Expiry
- Access Token: 24 hours
- Refresh Token (optional): 30 days

### Authorization Middleware

**Example in Node.js/Express:**
```javascript
const authorize = (roles = []) => {
  return (req, res, next) => {
    const user = req.user; // from JWT verification
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        error: 'Unauthorized' 
      });
    }
    
    if (roles.length && !roles.includes(user.role)) {
      return res.status(403).json({ 
        success: false, 
        error: 'Forbidden' 
      });
    }
    
    next();
  };
};

// Usage:
app.patch('/api/requests/:id/approve', 
  authenticate, 
  authorize(['approver', 'admin']), 
  approveRequestHandler
);
```

---

## 🔄 Business Logic & Workflows

### Request Creation Flow
```
1. User submits form with file
2. Validate input data
3. Upload file to storage
4. Calculate VAT (if included)
5. Generate request ID
6. Save to database
7. Create audit log
8. Send notification to approvers
9. Return success response
```

### Approval Flow
```
1. Approver views pending request
2. Reviews details and evidence
3. Approves or rejects
4. If approved:
   - Status → approved
   - Notify requester & accountants
5. If rejected:
   - Status → rejected
   - Save rejection reason
   - Notify requester only
```

### Payment Flow
```
1. Accountant views approved requests
2. Processes payment externally
3. Uploads payment slip
4. Updates request status → paid
5. Saves payment details
6. Creates audit log
7. Notifies requester
```

---

## 📁 File Upload & Storage

### Recommendations

#### Option 1: AWS S3
```javascript
const AWS = require('aws-sdk');
const s3 = new AWS.S3();

const uploadFile = async (file, folder) => {
  const params = {
    Bucket: 'expense-refund-bucket',
    Key: `${folder}/${Date.now()}-${file.originalname}`,
    Body: file.buffer,
    ContentType: file.mimetype,
    ACL: 'private' // Require signed URLs for access
  };
  
  const result = await s3.upload(params).promise();
  return result.Location;
};
```

#### Option 2: Cloud Storage (Google Cloud, Azure Blob)
- Similar implementation
- Use signed URLs for secure access
- Set expiry times for URLs

### File Validation
```javascript
const validateFile = (file) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  const maxSize = 10 * 1024 * 1024; // 10MB
  
  if (!allowedTypes.includes(file.mimetype)) {
    throw new Error('Invalid file type. Only JPEG and PNG allowed.');
  }
  
  if (file.size > maxSize) {
    throw new Error('File too large. Maximum size is 10MB.');
  }
};
```

### Secure File Access
```javascript
// Generate signed URL for temporary access
const getSignedUrl = (fileKey) => {
  return s3.getSignedUrl('getObject', {
    Bucket: 'expense-refund-bucket',
    Key: fileKey,
    Expires: 3600 // 1 hour
  });
};
```

---

## 🔔 Notification System

### Notification Triggers

| Event | Recipients |
|-------|-----------|
| Request Created | All Approvers |
| Request Approved | Requester, All Accountants |
| Request Rejected | Requester |
| Payment Completed | Requester |

### Implementation Options

#### Option 1: Email Notifications
```javascript
const sendEmail = async ({ to, subject, html }) => {
  // Using SendGrid, AWS SES, or similar
  await emailService.send({
    to,
    from: 'noreply@company.com',
    subject,
    html
  });
};
```

#### Option 2: In-App Notifications
```javascript
const createNotification = async ({ userId, type, title, message, requestId }) => {
  await db.notifications.create({
    user_id: userId,
    type,
    title,
    message,
    request_id: requestId
  });
  
  // Optional: Send via WebSocket for real-time updates
  io.to(userId).emit('notification', { title, message });
};
```

---

## 🛠️ Implementation Recommendations

### Tech Stack Suggestions

#### Backend Framework
- **Node.js**: Express.js, Fastify, NestJS
- **Python**: Django, FastAPI, Flask
- **Go**: Gin, Echo
- **PHP**: Laravel

#### Database
- **PostgreSQL** (Recommended) - Strong JSONB support for audit logs
- **MySQL** - Good alternative
- **MongoDB** - If using NoSQL

#### File Storage
- **AWS S3** (Recommended)
- **Google Cloud Storage**
- **Azure Blob Storage**
- **Cloudinary** (for images with transformations)

#### Authentication
- **JWT** with refresh tokens
- **Passport.js** (Node.js)
- **OAuth 2.0** for future SSO integration

### Security Best Practices

1. **Password Hashing**
   ```javascript
   const bcrypt = require('bcrypt');
   const saltRounds = 10;
   const hashedPassword = await bcrypt.hash(password, saltRounds);
   ```

2. **Input Validation**
   ```javascript
   const { body, validationResult } = require('express-validator');
   
   app.post('/api/requests',
     body('title').trim().isLength({ min: 3, max: 255 }),
     body('amount').isFloat({ min: 0.01 }),
     body('category').isIn(['Travel', 'Food', 'Equipment', 'Office Supplies', 'Other']),
     validateRequest
   );
   ```

3. **SQL Injection Prevention**
   - Use parameterized queries or ORMs
   - Never concatenate user input into SQL

4. **Rate Limiting**
   ```javascript
   const rateLimit = require('express-rate-limit');
   
   const limiter = rateLimit({
     windowMs: 15 * 60 * 1000, // 15 minutes
     max: 100 // limit each IP to 100 requests per windowMs
   });
   
   app.use('/api/', limiter);
   ```

5. **CORS Configuration**
   ```javascript
   const cors = require('cors');
   
   app.use(cors({
     origin: process.env.FRONTEND_URL,
     credentials: true
   }));
   ```

### Environment Variables
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/expense_refund

# JWT
JWT_SECRET=your-super-secret-key-change-this
JWT_EXPIRES_IN=24h

# File Storage
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_BUCKET_NAME=expense-refund-bucket
AWS_REGION=ap-southeast-1

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=noreply@company.com
SMTP_PASS=your-password

# App
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://expense.company.com
```

### API Response Format
```javascript
// Success response
{
  "success": true,
  "data": { ... },
  "message": "Operation successful" // optional
}

// Error response
{
  "success": false,
  "error": "Error message",
  "details": [ ... ] // optional validation errors
}
```

### Error Handling Middleware
```javascript
const errorHandler = (err, req, res, next) => {
  console.error(err);
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: err.details
    });
  }
  
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized'
    });
  }
  
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
};

app.use(errorHandler);
```

---

## 📊 Performance Optimization

### Database Indexing
```sql
-- Already included in schema above, but key indexes:
CREATE INDEX idx_requests_status_date ON refund_requests(status, request_date DESC);
CREATE INDEX idx_requests_requester_status ON refund_requests(requester_id, status);
CREATE INDEX idx_audit_request_created ON audit_logs(request_id, created_at DESC);
```

### Caching Strategy
```javascript
const Redis = require('redis');
const client = Redis.createClient();

// Cache frequently accessed data
const getRequestWithCache = async (requestId) => {
  const cacheKey = `request:${requestId}`;
  
  // Try cache first
  const cached = await client.get(cacheKey);
  if (cached) return JSON.parse(cached);
  
  // Fetch from database
  const request = await db.refundRequests.findById(requestId);
  
  // Store in cache (expires in 5 minutes)
  await client.setEx(cacheKey, 300, JSON.stringify(request));
  
  return request;
};
```

### Pagination
```javascript
const getRequests = async ({ page = 1, limit = 20 }) => {
  const offset = (page - 1) * limit;
  
  const [requests, total] = await Promise.all([
    db.refundRequests.findMany({ 
      limit, 
      offset,
      orderBy: { created_at: 'desc' }
    }),
    db.refundRequests.count()
  ]);
  
  return {
    requests,
    pagination: {
      page,
      limit,
      total,
      total_pages: Math.ceil(total / limit)
    }
  };
};
```

---

## 🧪 Testing Recommendations

### Unit Tests
```javascript
describe('Request Creation', () => {
  it('should calculate VAT correctly', () => {
    const amount = 1000;
    const result = calculateVAT(amount, true);
    
    expect(result.vatAmount).toBe(70);
    expect(result.totalAmount).toBe(1070);
  });
});
```

### Integration Tests
```javascript
describe('POST /api/requests', () => {
  it('should create a new request', async () => {
    const response = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${userToken}`)
      .field('title', 'Test Request')
      .field('amount', '1000')
      .attach('evidence', 'test/fixtures/receipt.jpg')
      .expect(201);
    
    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toMatch(/^REQ-\d{4}-\d{3}$/);
  });
});
```

---

## 📝 Deployment Checklist

- [ ] Set up production database with migrations
- [ ] Configure file storage (S3/Cloud Storage)
- [ ] Set up environment variables
- [ ] Enable SSL/HTTPS
- [ ] Configure CORS properly
- [ ] Set up monitoring (Sentry, New Relic, etc.)
- [ ] Configure logging
- [ ] Set up backup strategy for database
- [ ] Set up CDN for static files
- [ ] Enable rate limiting
- [ ] Configure email service
- [ ] Set up CI/CD pipeline
- [ ] Document API with Swagger/OpenAPI
- [ ] Perform security audit
- [ ] Load testing

---

## 📚 Additional Resources

### Recommended Libraries (Node.js)

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "pg": "^8.11.0",
    "bcrypt": "^5.1.1",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "aws-sdk": "^2.1450.0",
    "express-validator": "^7.0.1",
    "cors": "^2.8.5",
    "helmet": "^7.0.0",
    "express-rate-limit": "^7.1.5",
    "nodemailer": "^6.9.7",
    "dotenv": "^16.3.1",
    "date-fns": "^3.6.0"
  }
}
```

---

**สร้างโดย:** Figma Make  
**วันที่:** 6 กุมภาพันธ์ 2026  
**เวอร์ชัน:** 1.0.0
