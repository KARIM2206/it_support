import { describe, expect, it } from "vitest";
import { canResolveWithCase } from "../troubleshooting";

describe("troubleshooting resolve guard", () => {
  it("allows resolving when no troubleshooting case exists", () => {
    expect(canResolveWithCase(null)).toEqual({ ok: true });
    expect(canResolveWithCase(undefined)).toEqual({ ok: true });
  });

  it("blocks resolving when case has zero steps", () => {
    const res = canResolveWithCase({
      stepCount: 0,
      rootCause: "DHCP scope full",
      solution: "Expanded scope",
    });
    expect(res.ok).toBe(false);
  });

  it("blocks resolving when rootCause or solution is missing", () => {
    expect(
      canResolveWithCase({
        stepCount: 2,
        rootCause: "  ",
        solution: "Expanded scope",
      }).ok
    ).toBe(false);

    expect(
      canResolveWithCase({
        stepCount: 2,
        rootCause: "DHCP scope full",
        solution: "",
      }).ok
    ).toBe(false);
  });

  it("allows resolving when case has >=1 step, rootCause, and solution", () => {
    expect(
      canResolveWithCase({
        stepCount: 2,
        rootCause: "VLAN 20 DHCP scope exhausted",
        solution: "Expanded pool and ran ipconfig /renew",
      })
    ).toEqual({ ok: true });
  });
});
