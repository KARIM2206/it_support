import { describe, expect, it } from "vitest";
import {
  averageResolutionMinutes,
  formatDurationMinutes,
} from "../metrics";
import {
  validateAccountStatusChange,
  validateRoleChange,
} from "../user-admin";
import { slaPolicySchema } from "@/validation/admin";

describe("dashboard metrics, SLA policy validation, and user-admin guards", () => {
  it("computes average resolution minutes and human durations", () => {
    expect(averageResolutionMinutes([])).toBeNull();
    expect(formatDurationMinutes(null)).toBe("—");

    const t0 = new Date("2026-12-09T08:00:00Z");
    const avg = averageResolutionMinutes([
      { createdAt: t0, resolvedAt: new Date(t0.getTime() + 60 * 60_000) },
      { createdAt: t0, resolvedAt: new Date(t0.getTime() + 180 * 60_000) },
      { createdAt: t0, resolvedAt: null },
    ]);
    expect(avg).toBe(120);
    expect(formatDurationMinutes(45)).toBe("45m");
    expect(formatDurationMinutes(150)).toBe("2h 30m");
    expect(formatDurationMinutes(1680)).toBe("1d 4h");
  });

  it("rejects SLA policies where respondMinutes > resolveMinutes", () => {
    expect(
      slaPolicySchema.safeParse({
        priority: "HIGH",
        respondMinutes: 300,
        resolveMinutes: 120,
      }).success
    ).toBe(false);

    expect(
      slaPolicySchema.safeParse({
        priority: "HIGH",
        respondMinutes: 120,
        resolveMinutes: 360,
      }).success
    ).toBe(true);
  });

  it("enforces self-demotion, last-admin, and L1 tech unlock rules", () => {
    expect(
      validateRoleChange({
        actorId: "a1",
        targetId: "a1",
        currentRole: "ADMIN",
        nextRole: "TECHNICIAN",
        activeAdminCount: 2,
      }).ok
    ).toBe(false);

    expect(
      validateRoleChange({
        actorId: "a1",
        targetId: "a2",
        currentRole: "ADMIN",
        nextRole: "USER",
        activeAdminCount: 1,
      }).ok
    ).toBe(false);

    // Technician can unlock a LOCKED USER account, but not disable or unlock an ADMIN
    expect(
      validateAccountStatusChange({
        actorId: "t1",
        actorRole: "TECHNICIAN",
        targetId: "u4",
        targetRole: "USER",
        currentStatus: "LOCKED",
        nextStatus: "ACTIVE",
        activeAdminCount: 1,
      }).ok
    ).toBe(true);

    expect(
      validateAccountStatusChange({
        actorId: "t1",
        actorRole: "TECHNICIAN",
        targetId: "u1",
        targetRole: "USER",
        currentStatus: "ACTIVE",
        nextStatus: "DISABLED",
        activeAdminCount: 1,
      }).ok
    ).toBe(false);
  });
});
