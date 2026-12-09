import { describe, expect, it } from "vitest";
import { buildRateLimitKey, isRateLimited } from "@/lib/rate-limit";
import { formatTicketNumber, parseTicketSearchId } from "@/lib/utils";

const MIN = 60_000;

describe("rate-limit and ticket formatting helpers", () => {
  it("normalizes rate-limit keys and checks 15-minute sliding window", () => {
    expect(buildRateLimitKey("  User1@Example.com ", " 127.0.0.1 ")).toBe(
      "user1@example.com|127.0.0.1"
    );

    const now = new Date("2026-12-09T08:00:00.000Z");
    const fourRecent = [1, 2, 5, 14].map(
      (m) => new Date(now.getTime() - m * MIN)
    );
    expect(isRateLimited(fourRecent, now)).toBe(false);

    // Old attempt outside 15m window does not trigger limit
    expect(
      isRateLimited(
        [...fourRecent, new Date(now.getTime() - 16 * MIN)],
        now
      )
    ).toBe(false);

    // 5th attempt inside window triggers limit
    expect(
      isRateLimited(
        [...fourRecent, new Date(now.getTime() - 15 * MIN)],
        now
      )
    ).toBe(true);
  });

  it("formats and parses INC-000012 / REQ-000012 ticket numbers", () => {
    expect(formatTicketNumber("INCIDENT", 12)).toBe("INC-000012");
    expect(formatTicketNumber("REQUEST", 7)).toBe("REQ-000007");

    expect(parseTicketSearchId("INC-000012")).toBe(12);
    expect(parseTicketSearchId("req-7")).toBe(7);
    expect(parseTicketSearchId("42")).toBe(42);
    expect(parseTicketSearchId("network down")).toBeNull();
  });
});
