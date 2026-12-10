"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { canLogin, shouldLock } from "@/domain/account-status";
import type { UserRole } from "@/domain/permissions";
import { db } from "@/lib/db";
import { toActionError, type ActionResult } from "@/lib/errors";
import {
  buildRateLimitKey,
  checkLoginRateLimit,
  recordLoginAttempt,
} from "@/lib/rate-limit";
import { writeAudit } from "@/server/audit";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return h.get("x-real-ip") ?? "local";
}

export async function loginWithCredentials(input: {
  email: string;
  password: string;
}): Promise<ActionResult<{ redirectTo: string; role: UserRole }>> {
  try {
    const parsed = loginSchema.parse(input);
    const email = parsed.email.toLowerCase();
    const ip = await getClientIp();
    const rateKey = buildRateLimitKey(email, ip);

    if (await checkLoginRateLimit(rateKey)) {
      return {
        ok: false,
        error:
          "Too many failed login attempts. Please wait 15 minutes or contact the IT Service Desk.",
      };
    }

    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      await recordLoginAttempt(rateKey, false);
      await writeAudit(db, {
        userId: null,
        action: "LOGIN_FAILED",
        entity: "Auth",
        entityId: email,
        metadata: { reason: "unknown_email" },
      });
      return { ok: false, error: "Invalid email or password." };
    }

    if (!canLogin(user.status)) {
      await recordLoginAttempt(rateKey, false);
      await writeAudit(db, {
        userId: user.id,
        action: "LOGIN_FAILED",
        entity: "User",
        entityId: user.id,
        metadata: { reason: `account_${user.status.toLowerCase()}` },
      });
      return {
        ok: false,
        error:
          "Account is locked or disabled. Please contact the IT Service Desk.",
      };
    }

    const passwordValid = await bcrypt.compare(
      parsed.password,
      user.passwordHash
    );

    if (!passwordValid) {
      const nextFailures = user.failedLoginCount + 1;
      const lockoutEnabled = process.env.ACCOUNT_LOCKOUT_ENABLED !== "false";
      const lockNow = lockoutEnabled && shouldLock(nextFailures);

      await db.$transaction(async (tx) => {
        await tx.loginAttempt.create({
          data: { key: rateKey, success: false },
        });
        await tx.user.update({
          where: { id: user.id },
          data: {
            failedLoginCount: nextFailures,
            ...(lockNow ? { status: "LOCKED", lockedAt: new Date() } : {}),
          },
        });
        await writeAudit(tx, {
          userId: user.id,
          action: "LOGIN_FAILED",
          entity: "User",
          entityId: user.id,
          metadata: { failedLoginCount: nextFailures },
        });
        if (lockNow) {
          await writeAudit(tx, {
            userId: user.id,
            action: "ACCOUNT_LOCKED",
            entity: "User",
            entityId: user.id,
            metadata: {
              reason: "consecutive_failed_logins",
              count: nextFailures,
            },
          });
        }
      });

      if (lockNow) {
        return {
          ok: false,
          error:
            "Account has been locked after 5 failed attempts. Contact the IT Service Desk.",
        };
      }

      return { ok: false, error: "Invalid email or password." };
    }

    await signIn("credentials", {
      email,
      password: parsed.password,
      redirect: false,
    });

    await db.$transaction(async (tx) => {
      await tx.loginAttempt.create({
        data: { key: rateKey, success: true },
      });
      await tx.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount: 0,
          lastLoginAt: new Date(),
        },
      });
      await writeAudit(tx, {
        userId: user.id,
        action: "LOGIN_SUCCESS",
        entity: "User",
        entityId: user.id,
        metadata: { role: user.role },
      });
    });

    const redirectTo = user.role === "USER" ? "/tickets" : "/dashboard";
    return { ok: true, data: { redirectTo, role: user.role } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
