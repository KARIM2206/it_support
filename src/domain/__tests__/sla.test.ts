import { describe, expect, it } from "vitest";
import {
  DEFAULT_SLA_POLICIES,
  computeDeadlines,
  getSlaState,
  isResponseBreached,
} from "../sla";

const MIN = 60_000;

describe("SLA domain logic", () => {
  const created = new Date("2026-12-01T08:00:00.000Z");

  it("computes respondBy and dueAt for all default priorities", () => {
    const crit = computeDeadlines(created, DEFAULT_SLA_POLICIES.CRITICAL);
    expect(crit.respondBy.getTime() - created.getTime()).toBe(60 * MIN);
    expect(crit.dueAt.getTime() - created.getTime()).toBe(240 * MIN);

    const high = computeDeadlines(created, DEFAULT_SLA_POLICIES.HIGH);
    expect(high.respondBy.getTime() - created.getTime()).toBe(240 * MIN);
    expect(high.dueAt.getTime() - created.getTime()).toBe(480 * MIN);

    const med = computeDeadlines(created, DEFAULT_SLA_POLICIES.MEDIUM);
    expect(med.respondBy.getTime() - created.getTime()).toBe(480 * MIN);
    expect(med.dueAt.getTime() - created.getTime()).toBe(1440 * MIN);

    const low = computeDeadlines(created, DEFAULT_SLA_POLICIES.LOW);
    expect(low.respondBy.getTime() - created.getTime()).toBe(1440 * MIN);
    expect(low.dueAt.getTime() - created.getTime()).toBe(4320 * MIN);
  });

  it("classifies ON_TRACK, AT_RISK (<25% remaining), and BREACHED boundaries accurately", () => {
    const { dueAt } = computeDeadlines(created, DEFAULT_SLA_POLICIES.CRITICAL); // 240 min window

    // Exactly 25% left (60m remaining -> 180m elapsed) -> still ON_TRACK
    const at25Pct = new Date(created.getTime() + 180 * MIN);
    expect(
      getSlaState({ createdAt: created, dueAt, status: "IN_PROGRESS" }, at25Pct)
    ).toBe("ON_TRACK");

    // 1 ms inside <25% remaining -> AT_RISK
    const below25Pct = new Date(at25Pct.getTime() + 1);
    expect(
      getSlaState(
        { createdAt: created, dueAt, status: "IN_PROGRESS" },
        below25Pct
      )
    ).toBe("AT_RISK");

    // Exactly at dueAt -> AT_RISK (not yet > dueAt)
    expect(
      getSlaState({ createdAt: created, dueAt, status: "ON_HOLD" }, dueAt)
    ).toBe("AT_RISK");

    // 1 ms past dueAt -> BREACHED
    const pastDue = new Date(dueAt.getTime() + 1);
    expect(
      getSlaState({ createdAt: created, dueAt, status: "OPEN" }, pastDue)
    ).toBe("BREACHED");
  });

  it("evaluates RESOLVED and CLOSED tickets as MET or BREACHED using resolvedAt", () => {
    const { dueAt } = computeDeadlines(created, DEFAULT_SLA_POLICIES.CRITICAL);

    expect(
      getSlaState(
        {
          createdAt: created,
          dueAt,
          status: "RESOLVED",
          resolvedAt: new Date(dueAt.getTime() - 10 * MIN),
        },
        new Date(dueAt.getTime() + 500 * MIN)
      )
    ).toBe("MET");

    expect(
      getSlaState(
        {
          createdAt: created,
          dueAt,
          status: "CLOSED",
          resolvedAt: new Date(dueAt.getTime() + 5 * MIN),
        },
        new Date(dueAt.getTime() + 500 * MIN)
      )
    ).toBe("BREACHED");
  });

  it("detects first-response SLA breaches", () => {
    const { respondBy } = computeDeadlines(
      created,
      DEFAULT_SLA_POLICIES.CRITICAL
    );

    expect(
      isResponseBreached(
        {
          respondBy,
          firstResponseAt: new Date(respondBy.getTime() - MIN),
          status: "IN_PROGRESS",
        },
        new Date(respondBy.getTime() + 120 * MIN)
      )
    ).toBe(false);

    expect(
      isResponseBreached(
        {
          respondBy,
          firstResponseAt: new Date(respondBy.getTime() + MIN),
          status: "IN_PROGRESS",
        },
        new Date(respondBy.getTime() + 120 * MIN)
      )
    ).toBe(true);

    expect(
      isResponseBreached(
        {
          respondBy,
          firstResponseAt: null,
          status: "OPEN",
        },
        new Date(respondBy.getTime() + 1)
      )
    ).toBe(true);

    expect(
      isResponseBreached(
        {
          respondBy,
          firstResponseAt: null,
          status: "RESOLVED",
          resolvedAt: new Date(respondBy.getTime() - MIN),
        },
        new Date(respondBy.getTime() + 100 * MIN)
      )
    ).toBe(false);
  });
});
