import type { AccountStatusValue } from "./account-status";
import type { UserRole } from "./permissions";

export type AdminGuardResult =
  | { ok: true }
  | { ok: false; reason: string };

export function validateRoleChange(params: {
  actorId: string;
  targetId: string;
  currentRole: UserRole;
  nextRole: UserRole;
  activeAdminCount: number;
}): AdminGuardResult {
  if (params.actorId === params.targetId && params.nextRole !== "ADMIN") {
    return {
      ok: false,
      reason: "You cannot demote your own administrator account.",
    };
  }

  if (
    params.currentRole === "ADMIN" &&
    params.nextRole !== "ADMIN" &&
    params.activeAdminCount <= 1
  ) {
    return {
      ok: false,
      reason: "Cannot remove the last active administrator.",
    };
  }

  return { ok: true };
}

export function validateAccountStatusChange(params: {
  actorId: string;
  actorRole: UserRole;
  targetId: string;
  targetRole: UserRole;
  currentStatus: AccountStatusValue;
  nextStatus: AccountStatusValue;
  activeAdminCount: number;
}): AdminGuardResult {
  if (params.actorId === params.targetId) {
    return {
      ok: false,
      reason: "You cannot change your own account status.",
    };
  }

  if (params.actorRole === "USER") {
    return {
      ok: false,
      reason: "Insufficient permissions to modify account status.",
    };
  }

  if (params.actorRole === "TECHNICIAN") {
    if (params.targetRole !== "USER") {
      return {
        ok: false,
        reason: "Technicians may only unlock standard employee (USER) accounts.",
      };
    }
    if (
      params.currentStatus !== "LOCKED" ||
      params.nextStatus !== "ACTIVE"
    ) {
      return {
        ok: false,
        reason:
          "Technicians can only unlock LOCKED accounts; disabling/enabling requires an Administrator.",
      };
    }
    return { ok: true };
  }

  // ADMIN
  if (
    params.targetRole === "ADMIN" &&
    params.nextStatus !== "ACTIVE" &&
    params.activeAdminCount <= 1
  ) {
    return {
      ok: false,
      reason: "Cannot disable or lock the last active administrator.",
    };
  }

  return { ok: true };
}
