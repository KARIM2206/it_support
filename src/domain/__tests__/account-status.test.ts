import { describe, expect, it } from "vitest";
import { canLogin, shouldLock } from "../account-status";

describe("account status rules", () => {
  it("allows login only for ACTIVE accounts", () => {
    expect(canLogin("ACTIVE")).toBe(true);
    expect(canLogin("LOCKED")).toBe(false);
    expect(canLogin("DISABLED")).toBe(false);
  });

  it("triggers lockout at threshold (default 5)", () => {
    expect(shouldLock(0)).toBe(false);
    expect(shouldLock(4)).toBe(false);
    expect(shouldLock(5)).toBe(true);
    expect(shouldLock(6)).toBe(true);
  });
});
