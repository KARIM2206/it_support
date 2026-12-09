import { describe, expect, it } from "vitest";
import {
  canTransition,
  nextStatuses,
  validateTransition,
  type TicketStatusValue,
} from "../ticket-status";

describe("ticket status transitions", () => {
  const allowed: Array<[TicketStatusValue, TicketStatusValue]> = [
    ["OPEN", "IN_PROGRESS"],
    ["IN_PROGRESS", "ON_HOLD"],
    ["ON_HOLD", "IN_PROGRESS"],
    ["IN_PROGRESS", "RESOLVED"],
    ["RESOLVED", "CLOSED"],
    ["RESOLVED", "IN_PROGRESS"], // reopen
  ];

  const disallowed: Array<[TicketStatusValue, TicketStatusValue]> = [
    ["OPEN", "ON_HOLD"],
    ["OPEN", "RESOLVED"],
    ["OPEN", "CLOSED"],
    ["IN_PROGRESS", "OPEN"],
    ["IN_PROGRESS", "CLOSED"],
    ["ON_HOLD", "OPEN"],
    ["ON_HOLD", "RESOLVED"],
    ["ON_HOLD", "CLOSED"],
    ["RESOLVED", "OPEN"],
    ["RESOLVED", "ON_HOLD"],
    ["CLOSED", "OPEN"],
    ["CLOSED", "IN_PROGRESS"],
    ["CLOSED", "ON_HOLD"],
    ["CLOSED", "RESOLVED"],
  ];

  it.each(allowed)("allows %s -> %s", (from, to) => {
    expect(canTransition(from, to)).toBe(true);
    expect(nextStatuses(from)).toContain(to);
  });

  it.each(disallowed)("rejects %s -> %s", (from, to) => {
    expect(canTransition(from, to)).toBe(false);
    const res = validateTransition(from, to, "valid note");
    expect(res.ok).toBe(false);
  });

  it("rejects same-status transitions", () => {
    const res = validateTransition("IN_PROGRESS", "IN_PROGRESS");
    expect(res.ok).toBe(false);
  });

  it("requires a non-empty resolutionNote when transitioning to RESOLVED", () => {
    expect(validateTransition("IN_PROGRESS", "RESOLVED", "").ok).toBe(false);
    expect(validateTransition("IN_PROGRESS", "RESOLVED", "   ").ok).toBe(false);
    expect(validateTransition("IN_PROGRESS", "RESOLVED", null).ok).toBe(false);
    expect(
      validateTransition(
        "IN_PROGRESS",
        "RESOLVED",
        "Replaced faulty patch cord and verified link."
      ).ok
    ).toBe(true);
  });
});
