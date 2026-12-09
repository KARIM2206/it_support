import { describe, expect, it } from "vitest";
import { suggestKbArticles } from "../kb-suggest";

describe("KB article suggestion scorer", () => {
  const articles = [
    {
      id: "kb-dhcp",
      title: "PC gets a 169.254.x.x address (DHCP failure / APIPA)",
      category: "NETWORK",
      issueType: "DHCP",
      symptoms: "169.254 autoconfiguration IP, no default gateway",
      tags: ["dhcp", "apipa", "169.254", "ipconfig"],
    },
    {
      id: "kb-dns",
      title: "Internet works by IP but not by name (DNS resolution failure)",
      category: "NETWORK",
      issueType: "DNS",
      symptoms: "ping 8.8.8.8 works, nslookup times out or NXDOMAIN",
      tags: ["dns", "nslookup", "flushdns"],
    },
    {
      id: "kb-printer",
      title: "Network printer offline or not found",
      category: "HARDWARE",
      issueType: "PRINTER",
      symptoms: "Printer queue stuck offline, spooler hung",
      tags: ["printer", "spooler", "port"],
    },
    {
      id: "kb-slow",
      title: "Windows PC running slow",
      category: "SOFTWARE",
      issueType: "WINDOWS_PERFORMANCE",
      symptoms: "100% disk usage, high CPU, sfc corrupt files",
      tags: ["performance", "sfc", "dism"],
    },
  ];

  it("ranks DNS article first when case issueType is DNS", () => {
    const res = suggestKbArticles(
      {
        title: "Websites fail to load on Sales laptop",
        description: "Can ping 8.8.8.8 fine.",
        category: "NETWORK",
        caseIssueType: "DNS",
      },
      articles
    );
    expect(res[0]?.id).toBe("kb-dns");
    expect(res.length).toBeLessThanOrEqual(3);
  });

  it("matches 169.254 keyword overlap even before a case exists", () => {
    const res = suggestKbArticles(
      {
        title: "Finance PC stuck on 169.254.48.112",
        description: "No network access this morning.",
        category: "NETWORK",
      },
      articles
    );
    expect(res[0]?.id).toBe("kb-dhcp");
  });

  it("excludes already-linked articles", () => {
    const res = suggestKbArticles(
      {
        title: "DNS failure",
        description: "nslookup timeout",
        category: "NETWORK",
        caseIssueType: "DNS",
        excludeArticleIds: new Set(["kb-dns"]),
      },
      articles
    );
    expect(res.some((a) => a.id === "kb-dns")).toBe(false);
  });
});
