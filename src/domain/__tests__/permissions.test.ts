import { describe, expect, it } from "vitest";
import { can, type PermissionActor } from "../permissions";

describe("RBAC permission policy", () => {
  const user1: PermissionActor = { id: "u1", role: "USER" };
  const tech1: PermissionActor = { id: "t1", role: "TECHNICIAN" };
  const admin: PermissionActor = { id: "a1", role: "ADMIN" };

  it("scopes ticket viewing and commenting to requester for USER, allows all for staff", () => {
    expect(can(user1, "ticket.view", { requesterId: "u1" })).toBe(true);
    expect(can(user1, "ticket.view", { requesterId: "u2" })).toBe(false);
    expect(can(user1, "ticket.comment", { requesterId: "u1" })).toBe(true);
    expect(can(user1, "ticket.comment", { requesterId: "u2" })).toBe(false);

    expect(can(tech1, "ticket.view", { requesterId: "u2" })).toBe(true);
    expect(can(admin, "ticket.view", { requesterId: "u2" })).toBe(true);
  });

  it("never allows USER to see or post internal content or troubleshooting cases", () => {
    expect(can(user1, "ticket.viewInternal")).toBe(false);
    expect(can(user1, "ticket.commentInternal")).toBe(false);
    expect(can(user1, "case.manage")).toBe(false);

    expect(can(tech1, "ticket.viewInternal")).toBe(true);
    expect(can(tech1, "ticket.commentInternal")).toBe(true);
    expect(can(tech1, "case.manage")).toBe(true);
  });

  it("enforces assignment, status, priority, and on-behalf rules", () => {
    expect(can(user1, "ticket.create")).toBe(true);
    expect(can(user1, "ticket.createOnBehalf")).toBe(false);
    expect(can(tech1, "ticket.createOnBehalf")).toBe(true);

    expect(can(user1, "ticket.assignSelf")).toBe(false);
    expect(can(tech1, "ticket.assignSelf")).toBe(true);
    expect(can(tech1, "ticket.assignAny")).toBe(false);
    expect(can(admin, "ticket.assignAny")).toBe(true);

    expect(can(user1, "ticket.changeStatus")).toBe(false);
    expect(can(tech1, "ticket.changeStatus")).toBe(true);
    expect(can(tech1, "ticket.changePriority")).toBe(true);
    expect(can(tech1, "ticket.linkAsset")).toBe(true);
    expect(can(tech1, "ticket.linkKb")).toBe(true);
  });

  it("enforces asset, KB, dashboard, user reset/unlock, and admin boundaries", () => {
    expect(can(user1, "asset.view", { assignedToId: "u1" })).toBe(true);
    expect(can(user1, "asset.view", { assignedToId: "u2" })).toBe(false);
    expect(can(user1, "asset.viewInventory")).toBe(false);
    expect(can(tech1, "asset.viewInventory")).toBe(true);
    expect(can(tech1, "asset.setMaintenance")).toBe(true);
    expect(can(tech1, "asset.manage")).toBe(false);
    expect(can(admin, "asset.manage")).toBe(true);

    expect(can(user1, "kb.read")).toBe(true);
    expect(can(user1, "kb.write")).toBe(false);
    expect(can(tech1, "kb.write")).toBe(true);
    expect(can(tech1, "kb.delete")).toBe(false);
    expect(can(admin, "kb.delete")).toBe(true);

    // L1 tech can reset/unlock USER accounts only, never staff or self
    expect(
      can(tech1, "user.resetOrUnlock", {
        targetUserId: "u1",
        targetRole: "USER",
      })
    ).toBe(true);
    expect(
      can(tech1, "user.resetOrUnlock", {
        targetUserId: "a1",
        targetRole: "ADMIN",
      })
    ).toBe(false);
    expect(
      can(admin, "user.resetOrUnlock", {
        targetUserId: "t1",
        targetRole: "TECHNICIAN",
      })
    ).toBe(true);
    expect(
      can(admin, "user.resetOrUnlock", {
        targetUserId: "a1",
        targetRole: "ADMIN",
      })
    ).toBe(false);

    expect(can(user1, "dashboard.view")).toBe(false);
    expect(can(tech1, "dashboard.view")).toBe(true);
    expect(can(tech1, "dashboard.viewGlobalAudit")).toBe(false);
    expect(can(admin, "dashboard.viewGlobalAudit")).toBe(true);

    expect(can(tech1, "admin.sla")).toBe(false);
    expect(can(admin, "admin.sla")).toBe(true);
    expect(can(admin, "admin.audit")).toBe(true);
  });
});
