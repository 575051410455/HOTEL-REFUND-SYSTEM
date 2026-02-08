import { Hono } from "hono";
import { logger } from "hono/logger";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { swaggerUI } from "@hono/swagger-ui";
import { prettyJSON } from "hono/pretty-json";
import { secureHeaders } from "hono/secure-headers";

import auth from "./src/routes/auth";
import usersRouter from "./src/routes/users";
import requests from "./src/routes/requests";
import stats from "./src/routes/stats";
import uploadRoute from "./src/services/upload";
import logsRouter from "./src/routes/logs";
import notificationsRouter from "./src/routes/notifications";



const app = new Hono();

// CORS middleware
app.use('*', cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173'],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  exposeHeaders: ['Content-Length', 'X-Request-Id'],
  credentials: true,
}))


app.use("*", prettyJSON());
app.use("*", secureHeaders());
app.use("*", logger());

// Serve uploaded files statically
app.use("/uploads/*", serveStatic({ root: "./" }));


const apiRoutes = app
  .basePath("/api")
  .route("/auth", auth)
  .route("/logs", logsRouter)
  .route("/users", usersRouter)
  .route("/requests", requests)
  .route("/stats", stats)
  .route("/upload", uploadRoute)
  .route("/notifications", notificationsRouter);

// Health check
app.get("/", (c) => {
  return c.json({ message: "API is running" });
});

app.get("/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 404
app.notFound((c) => {
  return c.json({ error: "Not found" }, 404);
});


// Swagger UI route
app.get("/docs", swaggerUI({ url: "/api/openapi.json" }));

// OpenAPI spec endpoint
app.get("/api/openapi.json", (c) => {
  return c.json({
    openapi: "3.0.0",
    info: {
      title: "Hotel Refund System API",
      version: "1.0.0",
      description: "ระบบเบิกเงินคืนโรงแรม - API Documentation",
    },
    servers: [
      { url: "/api", description: "API server" },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    tags: [
      { name: "Auth", description: "Authentication & Session" },
      { name: "Users", description: "User management (Admin/Manager)" },
      { name: "Requests", description: "Refund requests CRUD" },
      { name: "Stats", description: "Dashboard statistics" },
      { name: "Upload", description: "File upload" },
    ],
    paths: {
      // ==================== AUTH ====================
      "/auth/login": {
        post: {
          summary: "Login",
          tags: ["Auth"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string", example: "admin@company.com" },
                    password: { type: "string", example: "admin123" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Login successful - returns accessToken & refreshToken" },
            "401": { description: "Invalid email or password" },
            "403": { description: "Account deactivated" },
          },
        },
      },
      "/auth/refresh": {
        post: {
          summary: "Refresh access token",
          tags: ["Auth"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["refreshToken"],
                  properties: {
                    refreshToken: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "New accessToken & refreshToken" },
            "401": { description: "Invalid or expired refresh token" },
          },
        },
      },
      "/auth/logout": {
        post: {
          summary: "Logout",
          tags: ["Auth"],
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "Logged out successfully" },
          },
        },
      },
      "/auth/me": {
        get: {
          summary: "Get current user profile",
          tags: ["Auth"],
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "Current user data" },
            "401": { description: "Unauthorized" },
          },
        },
      },
      "/auth/change-password": {
        post: {
          summary: "Change own password",
          tags: ["Auth"],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["currentPassword", "newPassword", "confirmPassword"],
                  properties: {
                    currentPassword: { type: "string" },
                    newPassword: { type: "string", minLength: 6 },
                    confirmPassword: { type: "string", minLength: 6 },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Password changed" },
            "400": { description: "Current password incorrect" },
          },
        },
      },

      // ==================== USERS ====================
      "/users": {
        get: {
          summary: "List users (Manager+)",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
            { name: "search", in: "query", schema: { type: "string" } },
            { name: "role", in: "query", schema: { type: "string", enum: ["admin", "manager", "staff", "user", "approver", "accountant"] } },
            { name: "isActive", in: "query", schema: { type: "boolean" } },
            { name: "sortBy", in: "query", schema: { type: "string", enum: ["createdAt", "fullName", "email", "role"], default: "createdAt" } },
            { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"], default: "desc" } },
          ],
          responses: {
            "200": { description: "Paginated users list" },
          },
        },
        post: {
          summary: "Create user (Admin only)",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password", "fullName"],
                  properties: {
                    email: { type: "string", example: "newuser@company.com" },
                    password: { type: "string", example: "password123" },
                    fullName: { type: "string", example: "New User" },
                    role: { type: "string", enum: ["admin", "manager", "staff", "user"], default: "user" },
                    department: { type: "string", description: "Department UUID" },
                    phone: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "User created" },
            "400": { description: "Email already exists" },
          },
        },
      },
      "/users/update-profile": {
        put: {
          summary: "Update own profile",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    fullName: { type: "string" },
                    email: { type: "string" },
                    phone: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Profile updated" },
          },
        },
      },
      "/users/{id}": {
        get: {
          summary: "Get user by ID (Manager+)",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          responses: {
            "200": { description: "User data" },
            "404": { description: "User not found" },
          },
        },
        put: {
          summary: "Update user (Admin only)",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    fullName: { type: "string" },
                    email: { type: "string" },
                    role: { type: "string" },
                    phone: { type: "string" },
                    isActive: { type: "boolean" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "User updated" },
          },
        },
        delete: {
          summary: "Delete user (Admin only)",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          responses: {
            "200": { description: "User deleted" },
            "400": { description: "Cannot delete own account" },
          },
        },
      },
      "/users/{id}/reset-password": {
        post: {
          summary: "Reset user password (Admin only)",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["newPassword"],
                  properties: {
                    newPassword: { type: "string", minLength: 6 },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Password reset" },
          },
        },
      },
      "/users/{id}/toggle-active": {
        post: {
          summary: "Toggle user active/inactive (Admin only)",
          tags: ["Users"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          ],
          responses: {
            "200": { description: "User status toggled" },
          },
        },
      },

      // ==================== REQUESTS ====================
      "/requests": {
        get: {
          summary: "List refund requests",
          description: "user/staff = own requests only, accountant = approved+paid, approver/manager/admin = all",
          tags: ["Requests"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
            { name: "status", in: "query", schema: { type: "string", enum: ["pending", "approved", "rejected", "paid"] } },
            { name: "category", in: "query", schema: { type: "string", enum: ["Travel", "Food", "Equipment", "Office Supplies", "Other"] } },
            { name: "date_from", in: "query", schema: { type: "string", format: "date" } },
            { name: "date_to", in: "query", schema: { type: "string", format: "date" } },
            { name: "search", in: "query", schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Paginated requests with pagination info" },
          },
        },
        post: {
          summary: "Create refund request",
          tags: ["Requests"],
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  required: ["title", "category", "request_date", "amount"],
                  properties: {
                    title: { type: "string", example: "ค่าเดินทาง" },
                    category: { type: "string", enum: ["Travel", "Food", "Equipment", "Office Supplies", "Other"] },
                    request_date: { type: "string", format: "date", example: "2026-02-07" },
                    amount: { type: "number", example: 3500 },
                    vat_included: { type: "string", enum: ["true", "false"], default: "true" },
                    evidence: { type: "string", format: "binary", description: "Receipt image file" },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Request created" },
            "400": { description: "Missing fields or invalid amount" },
          },
        },
      },
      "/requests/{id}": {
        get: {
          summary: "Get request detail",
          tags: ["Requests"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" }, example: "REQ-2026-001" },
          ],
          responses: {
            "200": { description: "Request detail" },
            "404": { description: "Not found" },
          },
        },
      },
      "/requests/{id}/approve": {
        patch: {
          summary: "Approve request (Approver/Manager/Admin)",
          tags: ["Requests"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    comment: { type: "string", example: "อนุมัติตามเอกสาร" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Request approved" },
            "400": { description: "Request is not pending" },
          },
        },
      },
      "/requests/{id}/reject": {
        patch: {
          summary: "Reject request (Approver/Manager/Admin)",
          tags: ["Requests"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["reason"],
                  properties: {
                    reason: { type: "string", example: "เอกสารไม่ครบถ้วน" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Request rejected" },
            "400": { description: "Request is not pending" },
          },
        },
      },
      "/requests/{id}/pay": {
        patch: {
          summary: "Mark as paid (Accountant/Admin)",
          tags: ["Requests"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  properties: {
                    payment_reference: { type: "string", example: "TRF-20260207-001" },
                    comment: { type: "string", example: "โอนเงินเรียบร้อย" },
                    payment_slip: { type: "string", format: "binary", description: "Payment slip image" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Payment recorded" },
            "400": { description: "Request is not approved" },
          },
        },
      },
      "/requests/{id}/audit-logs": {
        get: {
          summary: "Get audit logs for a request",
          tags: ["Requests"],
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: "id", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "List of audit log entries" },
          },
        },
      },

      // ==================== STATS ====================
      "/stats/dashboard": {
        get: {
          summary: "Dashboard statistics",
          description: "Returns total, pending, approved, paid, rejected counts + by category & by month",
          tags: ["Stats"],
          security: [{ BearerAuth: [] }],
          responses: {
            "200": { description: "Dashboard statistics data" },
          },
        },
      },

      // ==================== UPLOAD ====================
      "/upload/image": {
        post: {
          summary: "Upload image file",
          tags: ["Upload"],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  properties: {
                    file: { type: "string", format: "binary", description: "JPEG, PNG, GIF, WEBP, HEIC (max 10MB)" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Returns { url, filename }" },
            "400": { description: "Invalid file type or too large" },
          },
        },
      },
      "/upload/base64": {
        post: {
          summary: "Upload base64 image",
          tags: ["Upload"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["image"],
                  properties: {
                    image: { type: "string", description: "data:image/png;base64,..." },
                    filename: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Returns { url, filename }" },
          },
        },
      },
      "/upload/{filename}": {
        delete: {
          summary: "Delete uploaded file",
          tags: ["Upload"],
          parameters: [
            { name: "filename", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "File deleted" },
            "404": { description: "File not found" },
          },
        },
      },
    },
  });
});


app.get("*", serveStatic({ root: "./frontend/dist" }));
app.get("*", serveStatic({ path: "./frontend/dist/index.html" }));

export default app;
export type ApiRoutes = typeof apiRoutes