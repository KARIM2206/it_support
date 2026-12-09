import { describe, expect, it } from "vitest";
import { decideAssetRemoval, getWarrantyState } from "../warranty";

const DAY = 86_400_000;

describe("warranty and asset retirement logic", () => {
  const now = new Date("2026-12-09T00:00:00.000Z");

  it("classifies warranty states at 0 and 30 day boundaries", () => {
    expect(getWarrantyState(null, now)).toBe("NONE");
    expect(getWarrantyState(new Date(now.getTime() - 1), now)).toBe("EXPIRED");
    expect(getWarrantyState(now, now)).toBe("EXPIRING");
    expect(getWarrantyState(new Date(now.getTime() + 30 * DAY), now)).toBe(
      "EXPIRING"
    );
    expect(getWarrantyState(new Date(now.getTime() + 30 * DAY + 1), now)).toBe(
      "OK"
    );
  });

  it("chooses soft RETIRE when asset has linked tickets, DELETE otherwise", () => {
    expect(decideAssetRemoval(0)).toBe("DELETE");
    expect(decideAssetRemoval(3)).toBe("RETIRE");
  });
});
