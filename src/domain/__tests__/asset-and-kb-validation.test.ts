import { describe, expect, it } from "vitest";
import { caseToArticleDraft } from "../kb-draft";
import { assetFormSchema } from "@/validation/asset";
import { kbArticleFormSchema } from "@/validation/kb";

describe("asset validation and KB draft/schema logic", () => {
  it("normalizes MAC address, validates IPv4, and rejects warranty before purchase", () => {
    const good = assetFormSchema.safeParse({
      assetTag: "it-lap-0009",
      name: "FIN-LT-09",
      type: "LAPTOP",
      serial: "SN-999001",
      ipAddress: "10.10.20.55",
      macAddress: "aa-bb-cc-dd-ee-ff",
      purchaseDate: "2026-01-10",
      warrantyEnd: "2028-01-10",
    });
    expect(good.success).toBe(true);
    if (good.success) {
      expect(good.data.assetTag).toBe("IT-LAP-0009");
      expect(good.data.macAddress).toBe("AA:BB:CC:DD:EE:FF");
    }

    const badIp = assetFormSchema.safeParse({
      assetTag: "IT-PRN-0009",
      name: "PRN-09",
      type: "PRINTER",
      serial: "PRN-999",
      ipAddress: "10.10.300.5",
    });
    expect(badIp.success).toBe(false);

    const badDates = assetFormSchema.safeParse({
      assetTag: "IT-PRN-0010",
      name: "PRN-10",
      type: "PRINTER",
      serial: "PRN-1000",
      purchaseDate: "2026-06-01",
      warrantyEnd: "2025-06-01",
    });
    expect(badDates.success).toBe(false);
  });

  it("normalizes KB tags and converts a solved troubleshooting case into an article draft", () => {
    const parsedKb = kbArticleFormSchema.parse({
      title: "DHCP Failure Playbook",
      category: "NETWORK",
      issueType: "DHCP",
      problem: "Workstation receives 169.254.x.x APIPA address.",
      symptoms: "Yellow triangle on Ethernet, no intranet access.",
      possibleCauses: "DHCP scope exhausted or VLAN mismatch.",
      diagnosticSteps: "1. Run ipconfig /all\n2. Run ipconfig /renew",
      commands: [
        {
          shell: "CMD",
          command: "ipconfig /all",
          purpose: "Check DHCP Enabled and IP",
        },
      ],
      solution: "1. Expand DHCP scope\n2. Renew client lease",
      tagsInput: " DHCP, APIPA , dhcp, 169.254 ",
    });
    expect(parsedKb.tagsInput).toEqual(["dhcp", "apipa", "169.254"]);

    const draft = caseToArticleDraft({
      id: "case-1",
      issueType: "DNS",
      reportedIssue: "DNS timeouts on Sales Wi-Fi",
      symptoms: "Ping 8.8.8.8 works, nslookup fails",
      rootCause: "Stale manual DNS server 192.168.1.1",
      solution: "Reset DNS to automatic DHCP and flushdns",
      ticketCategory: "NETWORK",
      steps: [
        {
          order: 1,
          action: "Test nslookup",
          shell: "CMD",
          command: "nslookup intranet.local",
          finding: "Request timed out",
        },
      ],
    });
    expect(draft.sourceCaseId).toBe("case-1");
    expect(draft.commands).toHaveLength(1);
    expect(draft.diagnosticSteps).toContain("nslookup intranet.local");
  });
});
