import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import bcrypt from "bcryptjs";
import { eq, and, or, ilike, desc, asc, count } from "drizzle-orm";
import { db } from "../db";
import { users } from "../db/schema";
import {
  createUserSchema,
  updateUserSchema,
  adminResetPasswordSchema,
  paginationSchema,
  userIdParamSchema
} from "../types";
import { logActivity } from "../utils/logger";
import { authMiddleware, adminOnly, managerAndAbove } from "../middleware/auth";

const usersRouter = new Hono()
  .use("*", authMiddleware)

  // ============================================
  // Static routes FIRST
  // ============================================

  // PUT /api/users/update-profile - User updates own profile
  .put(
    "/update-profile",
    zValidator("json", updateUserSchema),
    async (c) => {
      const { fullName, email, phone, department } = c.req.valid("json");
      const currentUser = c.get("user");
      const ipAddress = c.req.header("x-forwarded-for") || "unknown";
      const userAgent = c.req.header("user-agent") || "unknown";

      try {
        if (email) {
          const existingUser = await db.query.users.findFirst({
            where: eq(users.email, email),
          });

          if (existingUser && existingUser.id !== currentUser.userId) {
            return c.json({ success: false, message: "Email already exists" }, 400);
          }
        }

        const [updatedUser] = await db
          .update(users)
          .set({
            fullName,
            email,
            phone: phone || null,
            departmentId: department || null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, currentUser.userId))
          .returning({
            id: users.id,
            email: users.email,
            fullName: users.fullName,
            role: users.role,
            departmentId: users.departmentId,
            phone: users.phone,
            isActive: users.isActive,
            lastLogin: users.lastLogin,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
          });

        if (!updatedUser) {
          return c.json({ success: false, message: "Error updating profile" }, 404);
        }

        await logActivity({
          userId: currentUser.userId,
          userName: fullName || currentUser.fullName,
          action: "UPDATE_PROFILE",
          comment: "Updated owner profile",
          ipAddress,
          userAgent,
        });

        return c.json({
          success: true,
          message: "Update Profile Successfully",
          data: updatedUser,
        });
      } catch (error) {
        console.error("Update profile error:", error);
        return c.json({ success: false, message: "Error updating profile" }, 500);
      }
    }
  )

  // POST /api/users/change-password - User changes own password
  .post(
    "/change-password",
    zValidator("json", adminResetPasswordSchema),
    async (c) => {
      const userPayload = c.get("user");
      const { newPassword } = c.req.valid("json");
      const ipAddress = c.req.header("x-forwarded-for") || "unknown";
      const userAgent = c.req.header("user-agent") || "unknown";

      try {
        const user = await db.query.users.findFirst({
          where: eq(users.id, userPayload.userId),
        });

        if (!user) {
          return c.json({ success: false, message: "User not found" }, 404);
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await db
          .update(users)
          .set({ password: hashedPassword, updatedAt: new Date() })
          .where(eq(users.id, user.id));

        await logActivity({
          userId: user.id,
          userName: user.fullName,
          action: "CHANGE_PASSWORD",
          comment: "Change User Password",
          ipAddress,
          userAgent,
        });

        return c.json({ success: true, message: "Change User Password Successfully" });
      } catch (error) {
        console.error("Change password error:", error);
        return c.json({ success: false, message: "Error changing password" }, 500);
      }
    }
  )

  // ============================================
  // Dynamic routes
  // ============================================

  // Get all users (admin and manager)
  .get(
    "/",
    managerAndAbove,
    zValidator("query", paginationSchema),
    async (c) => {
      const { page, limit, search, role, isActive, sortBy, sortOrder } = c.req.valid("query");
      const offset = (page - 1) * limit;

      try {
        const conditions = [];

        if (search) {
          conditions.push(
            or(
              ilike(users.fullName, `%${search}%`),
              ilike(users.email, `%${search}%`),
              ilike(users.departmentId || "", `%${search}%`)
            )
          );
        }

        if (role) {
          conditions.push(eq(users.role, role));
        }

        if (typeof isActive === "boolean") {
          conditions.push(eq(users.isActive, isActive));
        }

        const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

        const sortColumn = {
          createdAt: users.createdAt,
          fullName: users.fullName,
          email: users.email,
          role: users.role,
        }[sortBy || "createdAt"];

        const orderFunc = sortOrder === "asc" ? asc : desc;

        const usersList = await db
          .select({
            id: users.id,
            email: users.email,
            fullName: users.fullName,
            role: users.role,
            departmentId: users.departmentId,
            phone: users.phone,
            avatar: users.avatar,
            isActive: users.isActive,
            lastLogin: users.lastLogin,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
          })
          .from(users)
          .where(whereClause)
          .orderBy(orderFunc(sortColumn))
          .limit(limit)
          .offset(offset);

        const countResult = await db
          .select({ total: count() })
          .from(users)
          .where(whereClause);

        const total = countResult[0]?.total || 0;

        return c.json({
          success: true,
          data: {
            users: usersList,
            pagination: {
              page,
              limit,
              total,
              totalPages: Math.ceil(total / limit),
            },
          },
        });
      } catch (error) {
        console.error("Get users error:", error);
        return c.json({ success: false, message: "เกิดข้อผิดพลาดในการดึงข้อมูล" }, 500);
      }
    }
  )

  // Get single user
  .get(
    "/:id",
    managerAndAbove,
    zValidator("param", userIdParamSchema),
    async (c) => {
      const { id } = c.req.valid("param");

      try {
        const user = await db.query.users.findFirst({
          where: eq(users.id, id),
        });

        if (!user) {
          return c.json({ success: false, message: "ไม่พบผู้ใช้" }, 404);
        }

        const { password: _, ...userWithoutPassword } = user;

        return c.json({
          success: true,
          data: userWithoutPassword,
        });
      } catch (error) {
        console.error("Get user error:", error);
        return c.json({ success: false, message: "เกิดข้อผิดพลาด" }, 500);
      }
    }
  )

  // Create user (admin only)
  .post(
    "/",
    adminOnly,
    zValidator("json", createUserSchema),
    async (c) => {
      const input = c.req.valid("json");
      const currentUser = c.get("user");
      const ipAddress = c.req.header("x-forwarded-for") || "unknown";
      const userAgent = c.req.header("user-agent") || "unknown";

      try {
        const existingUser = await db.query.users.findFirst({
          where: eq(users.email, input.email),
        });

        if (existingUser) {
          return c.json({ success: false, message: "อีเมลนี้ถูกใช้งานแล้ว" }, 400);
        }

        const hashedPassword = await bcrypt.hash(input.password, 10);

        const [newUser] = await db
          .insert(users)
          .values({
            ...input,
            password: hashedPassword,
          })
          .returning();

        if (!newUser) {
          return c.json({ success: false, message: "เกิดข้อผิดพลาดในการสร้างผู้ใช้" }, 500);
        }

        await logActivity({
          userId: currentUser.userId,
          userName: currentUser.fullName,
          action: "CREATE_USER",
          comment: `Create New User: ${newUser.fullName} (${newUser.email})`,
          ipAddress,
          userAgent,
        });

        const { password: _, ...userWithoutPassword } = newUser;

        return c.json(
          {
            success: true,
            message: "Create User Successfully",
            data: userWithoutPassword,
          },
          201
        );
      } catch (error) {
        console.error("Create user error:", error);
        return c.json({ success: false, message: "Error creating user" }, 500);
      }
    }
  )

  // Update user (admin only)
  .put(
    "/:id",
    adminOnly,
    zValidator("param", userIdParamSchema),
    zValidator("json", updateUserSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const input = c.req.valid("json");
      const currentUser = c.get("user");
      const ipAddress = c.req.header("x-forwarded-for") || "unknown";
      const userAgent = c.req.header("user-agent") || "unknown";

      try {
        const existingUser = await db.query.users.findFirst({
          where: eq(users.id, id),
        });

        if (!existingUser) {
          return c.json({ success: false, message: "User not found" }, 404);
        }

        if (input.email && input.email !== existingUser.email) {
          const emailExists = await db.query.users.findFirst({
            where: eq(users.email, input.email),
          });
          if (emailExists) {
            return c.json({ success: false, message: "Email is already in use" }, 400);
          }
        }

        const [updatedUser] = await db
          .update(users)
          .set({ ...input, updatedAt: new Date() })
          .where(eq(users.id, id))
          .returning();

        if (!updatedUser) {
          return c.json({ success: false, message: "Error updating user data" }, 500);
        }

        await logActivity({
          userId: currentUser.userId,
          userName: currentUser.fullName,
          action: "UPDATE_USER",
          comment: `Update User Data: ${updatedUser.fullName} (${updatedUser.email})`,
          ipAddress,
          userAgent,
        });

        const { password: _, ...userWithoutPassword } = updatedUser;

        return c.json({
          success: true,
          message: "Update User Data Successfully",
          data: userWithoutPassword,
        });
      } catch (error) {
        console.error("Update user error:", error);
        return c.json({ success: false, message: "Error updating user data" }, 500);
      }
    }
  )

  // Delete user (admin only)
  .delete(
    "/:id",
    adminOnly,
    zValidator("param", userIdParamSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const currentUser = c.get("user");
      const ipAddress = c.req.header("x-forwarded-for") || "unknown";
      const userAgent = c.req.header("user-agent") || "unknown";

      try {
        if (id === currentUser.userId) {
          return c.json({ success: false, message: "Cannot delete own account" }, 400);
        }

        const existingUser = await db.query.users.findFirst({
          where: eq(users.id, id),
        });

        if (!existingUser) {
          return c.json({ success: false, message: "User not found" }, 404);
        }

        await db.delete(users).where(eq(users.id, id));

        await logActivity({
          userId: currentUser.userId,
          userName: currentUser.fullName,
          action: "DELETE_USER",
          comment: `Delete User: ${existingUser.fullName} (${existingUser.email})`,
          ipAddress,
          userAgent,
        });

        return c.json({ success: true, message: "Delete User Successfully" });
      } catch (error) {
        console.error("Delete user error:", error);
        return c.json({ success: false, message: "Error deleting user" }, 500);
      }
    }
  )

  // Reset user password (admin only)
  .post(
    "/:id/reset-password",
    adminOnly,
    zValidator("param", userIdParamSchema),
    zValidator("json", adminResetPasswordSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const { newPassword } = c.req.valid("json");
      const currentUser = c.get("user");
      const ipAddress = c.req.header("x-forwarded-for") || "unknown";
      const userAgent = c.req.header("user-agent") || "unknown";

      try {
        const existingUser = await db.query.users.findFirst({
          where: eq(users.id, id),
        });

        if (!existingUser) {
          return c.json({ success: false, message: "User not found" }, 404);
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db
          .update(users)
          .set({ password: hashedPassword, updatedAt: new Date() })
          .where(eq(users.id, id));

        await logActivity({
          userId: currentUser.userId,
          userName: currentUser.fullName,
          action: "RESET_PASSWORD",
          comment: `Reset Password for User: ${existingUser.fullName} (${existingUser.email})`,
          ipAddress,
          userAgent,
        });

        return c.json({ success: true, message: "Reset Password Successfully" });
      } catch (error) {
        console.error("Reset password error:", error);
        return c.json({ success: false, message: "Error resetting password" }, 500);
      }
    }
  )

  // Toggle user active status (admin only)
  .post(
    "/:id/toggle-active",
    adminOnly,
    zValidator("param", userIdParamSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const currentUser = c.get("user");
      const ipAddress = c.req.header("x-forwarded-for") || "unknown";
      const userAgent = c.req.header("user-agent") || "unknown";

      try {
        if (id === currentUser.userId) {
          return c.json({ success: false, message: "Cannot deactivate own account" }, 400);
        }

        const existingUser = await db.query.users.findFirst({
          where: eq(users.id, id),
        });

        if (!existingUser) {
          return c.json({ success: false, message: "User not found" }, 404);
        }

        const newStatus = !existingUser.isActive;

        await db
          .update(users)
          .set({ isActive: newStatus, updatedAt: new Date() })
          .where(eq(users.id, id));

        await logActivity({
          userId: currentUser.userId,
          userName: currentUser.fullName,
          action: newStatus ? "ACTIVATE_USER" : "DEACTIVATE_USER",
          comment: `${newStatus ? "Activate" : "Deactivate"} User: ${existingUser.fullName} (${existingUser.email})`,
          ipAddress,
          userAgent,
        });

        return c.json({
          success: true,
          message: newStatus ? "Activate User Successfully" : "Deactivate User Successfully",
          data: { isActive: newStatus },
        });
      } catch (error) {
        console.error("Toggle active error:", error);
        return c.json({ success: false, message: "Error toggling user active status" }, 500);
      }
    }
  );

export default usersRouter;
