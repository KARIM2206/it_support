import { describe, expect, it } from "vitest";
import {
  DIAGNOSTIC_COMMANDS,
  filterDiagnosticCommands,
  type CommandIssueType,
} from "../commands";

describe("diagnostic command catalog", () => {
  it("has unique command IDs and non-empty fields", () => {
    const ids = new Set(DIAGNOSTIC_COMMANDS.map((c) => c.id));
    expect(ids.size).toBe(DIAGNOSTIC_COMMANDS.length);
    for (const c of DIAGNOSTIC_COMMANDS) {
      expect(c.syntax.length).toBeGreaterThan(2);
      expect(c.purpose.length).toBeGreaterThan(10);
      expect(c.whatToLookFor.length).toBeGreaterThan(10);
      expect(c.issueTypes.length).toBeGreaterThan(0);
    }
  });

  it("covers every troubleshooting issue type with at least one command", () => {
    const allTypes: CommandIssueType[] = [
      "IP_CONFIGURATION",
      "DNS",
      "DHCP",
      "DEFAULT_GATEWAY",
      "NETWORK_CONNECTIVITY",
      "WINDOWS_PERFORMANCE",
      "PRINTER",
      "ACCOUNT_ACCESS",
      "OTHER",
    ];
    for (const t of allTypes) {
      expect(filterDiagnosticCommands({ issueType: t }).length).toBeGreaterThan(
        0
      );
    }
  });

  it("filters by query, issue type, and shell", () => {
    const dnsPs = filterDiagnosticCommands({
      issueType: "DNS",
      shell: "POWERSHELL",
    });
    expect(dnsPs.every((c) => c.shell === "POWERSHELL")).toBe(true);
    expect(dnsPs.some((c) => c.syntax.includes("Resolve-DnsName"))).toBe(true);

    const arp = filterDiagnosticCommands({ query: "arp -a" });
    expect(arp.length).toBe(1);
    expect(arp[0]?.id).toBe("cmd-arp-a");
  });
});
