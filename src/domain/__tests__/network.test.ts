import { describe, expect, it } from "vitest";
import {
  isApipaIPv4,
  isPrivateIPv4,
  isValidIPv4,
  isValidMac,
  normalizeMac,
} from "../network";

describe("network validators", () => {
  it("validates IPv4 addresses strictly", () => {
    expect(isValidIPv4("10.10.20.101")).toBe(true);
    expect(isValidIPv4("192.168.0.1")).toBe(true);
    expect(isValidIPv4("0.0.0.0")).toBe(true);
    expect(isValidIPv4("255.255.255.255")).toBe(true);

    expect(isValidIPv4("10.10.300.5")).toBe(false);
    expect(isValidIPv4("10.10.02.5")).toBe(false);
    expect(isValidIPv4("10.10.20")).toBe(false);
    expect(isValidIPv4("not-an-ip")).toBe(false);
  });

  it("detects RFC1918 private ranges and APIPA", () => {
    expect(isPrivateIPv4("10.10.20.5")).toBe(true);
    expect(isPrivateIPv4("172.16.0.1")).toBe(true);
    expect(isPrivateIPv4("172.31.255.254")).toBe(true);
    expect(isPrivateIPv4("172.32.0.1")).toBe(false);
    expect(isPrivateIPv4("192.168.1.10")).toBe(true);
    expect(isPrivateIPv4("8.8.8.8")).toBe(false);

    expect(isApipaIPv4("169.254.48.112")).toBe(true);
    expect(isApipaIPv4("10.10.20.5")).toBe(false);
  });

  it("normalizes and validates MAC addresses in common formats", () => {
    expect(normalizeMac("aa-bb-cc-dd-ee-ff")).toBe("AA:BB:CC:DD:EE:FF");
    expect(normalizeMac("00:1a:2b:3c:4d:5e")).toBe("00:1A:2B:3C:4D:5E");
    expect(normalizeMac("001a.2b3c.4d5e")).toBe("00:1A:2B:3C:4D:5E");
    expect(normalizeMac("001a2b3c4d5e")).toBe("00:1A:2B:3C:4D:5E");

    expect(normalizeMac("00:1A:2B:3C:4D:GG")).toBeNull();
    expect(normalizeMac("00:1A:2B:3C:4D")).toBeNull();
    expect(isValidMac("AA:BB:CC:DD:EE:FF")).toBe(true);
    expect(isValidMac("invalid")).toBe(false);
  });
});
