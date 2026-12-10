"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import {
  validateAccountStatusChange,
  validateRoleChange,
} from "@/domain/user-admin";
import { db } from "@/lib/db";
import { AppError, toActionError, type ActionResult } from "@/lib/errors";
import { requireActionPermission, requireActionUser } from "@/lib/session";
import { writeAudit } from "@/server/audit";
import { createUserSchema, slaPolicySchema } from "@/validation/admin";
import { z } from "zod";

export async function updateSlaPolicyAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("admin.sla");
    const parsed = slaPolicySchema.parse(rawInput);

    const existing = await db.slaPolicy.findUnique({
      where: { priority: parsed.priority },
    });

    await db.$transaction(async (tx) => {
      await tx.slaPolicy.upsert({
        where: { priority: parsed.priority },
        update: {
          respondMinutes: parsed.respondMinutes,
          resolveMinutes: parsed.resolveMinutes,
        },
        create: {
          priority: parsed.priority,
          respondMinutes: parsed.respondMinutes,
          resolveMinutes: parsed.resolveMinutes,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "SLA_POLICY_UPDATED",
        entity: "SlaPolicy",
        entityId: parsed.priority,
        metadata: {
          priority: parsed.priority,
          oldRespondMinutes: existing?.respondMinutes ?? null,
          oldResolveMinutes: existing?.resolveMinutes ?? null,
          newRespondMinutes: parsed.respondMinutes,
          newResolveMinutes: parsed.resolveMinutes,
        },
      });
    });

    revalidatePath("/admin/sla");
    revalidatePath("/admin/audit");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function createUserAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await requireActionPermission("user.manage");
    const parsed = createUserSchema.parse(rawInput);
    const passwordHash = await bcrypt.hash(parsed.password, 10);

    const created = await db
      .$transaction(async (tx) => {
        const u = await tx.user.create({
          data: {
            name: parsed.name,
            email: parsed.email,
            passwordHash,
            role: parsed.role,
            departmentId: parsed.departmentId,
            jobTitle: parsed.jobTitle,
            status: "ACTIVE",
          },
        });

        await writeAudit(tx, {
          userId: admin.id,
          action: "USER_CREATED",
          entity: "User",
          entityId: u.id,
          metadata: {
            email: u.email,
            role: u.role,
            jobTitle: u.jobTitle,
          },
        });

        return u;
      })
      .catch((err: unknown) => {
        if (
          err instanceof Prisma.PrismaClientKnownRequestError &&
          err.code === "P2002"
        ) {
          throw new AppError(
            "An account with this email already exists.",
            400,
            {
              email: ["Email is already registered."],
            }
          );
        }
        throw err;
      });

    revalidatePath("/users");
    revalidatePath("/admin/audit");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

const changeRoleSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.enum(["USER", "TECHNICIAN", "ADMIN"]),
});

export async function changeUserRoleAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const admin = await requireActionPermission("user.manage");
    const parsed = changeRoleSchema.parse(rawInput);

    const [target, activeAdminCount] = await Promise.all([
      db.user.findUnique({ where: { id: parsed.userId } }),
      db.user.count({ where: { role: "ADMIN", status: "ACTIVE" } }),
    ]);

    if (!target) {
      throw new AppError("User account not found.", 404);
    }

    const guard = validateRoleChange({
      actorId: admin.id,
      targetId: target.id,
      currentRole: target.role,
      nextRole: parsed.role,
      activeAdminCount,
    });
    if (!guard.ok) {
      throw new AppError(guard.reason, 400);
    }

    if (target.role === parsed.role) return { ok: true };

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: { role: parsed.role },
      });

      await writeAudit(tx, {
        userId: admin.id,
        action: "ROLE_CHANGED",
        entity: "User",
        entityId: target.id,
        metadata: {
          email: target.email,
          from: target.role,
          to: parsed.role,
        },
      });
    });

    revalidatePath("/users");
    revalidatePath("/admin/audit");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

const changeStatusSchema = z.object({
  userId: z.string().trim().min(1),
  status: z.enum(["ACTIVE", "LOCKED", "DISABLED"]),
});

export async function changeUserStatusAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const actor = await requireActionUser();
    const parsed = changeStatusSchema.parse(rawInput);

    const [target, activeAdminCount] = await Promise.all([
      db.user.findUnique({ where: { id: parsed.userId } }),
      db.user.count({ where: { role: "ADMIN", status: "ACTIVE" } }),
    ]);

    if (!target) {
      throw new AppError("User account not found.", 404);
    }

    const guard = validateAccountStatusChange({
      actorId: actor.id,
      actorRole: actor.role,
      targetId: target.id,
      targetRole: target.role,
      currentStatus: target.status,
      nextStatus: parsed.status,
      activeAdminCount,
    });
    if (!guard.ok) {
      throw new AppError(guard.reason, 403);
    }

    const auditAction =
      parsed.status === "ACTIVE" && target.status === "LOCKED"
        ? "ACCOUNT_UNLOCKED"
        : parsed.status === "DISABLED"
          ? "ACCOUNT_DISABLED"
          : parsed.status === "LOCKED"
            ? "ACCOUNT_LOCKED"
            : "ACCOUNT_ENABLED";

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: {
          status: parsed.status,
          ...(parsed.status === "ACTIVE"
            ? { failedLoginCount: 0, lockedAt: null }
            : {}),
          ...(parsed.status === "LOCKED" ? { lockedAt: new Date() } : {}),
        },
      });

      await writeAudit(tx, {
        userId: actor.id,
        action: auditAction,
        entity: "User",
        entityId: target.id,
        metadata: {
          email: target.email,
          from: target.status,
          to: parsed.status,
        },
      });
    });

    revalidatePath("/users");
    revalidatePath("/admin/audit");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
