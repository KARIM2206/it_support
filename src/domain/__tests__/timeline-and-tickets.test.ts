import { describe, expect, it } from "vitest";
import { buildTicketTimeline, shouldSetFirstResponse } from "../timeline";
import { createTicketSchema, ticketFilterSchema } from "@/validation/ticket";

describe("ticket timeline, first response, and validation", () => {
  it("strips internal comments and troubleshooting events from USER timeline", () => {
    const t0 = new Date("2026-12-09T08:00:00Z");
    const t1 = new Date("2026-12-09T08:10:00Z");
    const t2 = new Date("2026-12-09T08:20:00Z");
    const t3 = new Date("2026-12-09T08:30:00Z");

    const comments = [
      {
        id: "c1",
        authorName: "Omar Tarek",
        authorRole: "TECHNICIAN" as const,
        body: "Internal switch port note",
        isInternal: true,
        createdAt: t1,
      },
      {
        id: "c2",
        authorName: "Omar Tarek",
        authorRole: "TECHNICIAN" as const,
        body: "Public update to requester",
        isInternal: false,
        createdAt: t3,
      },
    ];

    const audits = [
      {
        id: "a1",
        actorName: "Nadia Adel",
        action: "TICKET_CREATED",
        metadata: { channel: "PORTAL" },
        createdAt: t0,
      },
      {
        id: "a2",
        actorName: "Omar Tarek",
        action: "STEP_ADDED",
        metadata: { order: 1, command: "ipconfig /all" },
        createdAt: t2,
      },
    ];

    const userTimeline = buildTicketTimeline(
      { id: "u1", role: "USER" },
      comments,
      audits
    );
    expect(userTimeline.map((e) => e.id)).toEqual(["audit-a1", "comment-c2"]);

    const techTimeline = buildTicketTimeline(
      { id: "t1", role: "TECHNICIAN" },
      comments,
      audits
    );
    expect(techTimeline.map((e) => e.id)).toEqual([
      "audit-a1",
      "comment-c1",
      "audit-a2",
      "comment-c2",
    ]);
  });

  it("sets firstResponseAt only on first public staff response", () => {
    expect(
      shouldSetFirstResponse({
        actorRole: "USER",
        isInternalComment: false,
        existingFirstResponseAt: null,
      })
    ).toBe(false);

    expect(
      shouldSetFirstResponse({
        actorRole: "TECHNICIAN",
        isInternalComment: true,
        existingFirstResponseAt: null,
      })
    ).toBe(false);

    expect(
      shouldSetFirstResponse({
        actorRole: "TECHNICIAN",
        isInternalComment: false,
        existingFirstResponseAt: null,
      })
    ).toBe(true);

    expect(
      shouldSetFirstResponse({
        actorRole: "ADMIN",
        isInternalComment: false,
        existingFirstResponseAt: new Date(),
      })
    ).toBe(false);
  });

  it("requires requestType for REQUEST tickets and parses filter garbage safely", () => {
    const badReq = createTicketSchema.safeParse({
      title: "Need access to Finance folder",
      description: "Please grant read access to Q4 folder.",
      kind: "REQUEST",
      category: "ACCOUNT",
      priority: "MEDIUM",
    });
    expect(badReq.success).toBe(false);

    const goodInc = createTicketSchema.safeParse({
      title: "Ethernet unplugged on Floor 2",
      description: "Docking station Ethernet port shows no link light.",
      kind: "INCIDENT",
      category: "NETWORK",
      priority: "HIGH",
    });
    expect(goodInc.success).toBe(true);

    const parsedFilters = ticketFilterSchema.parse({
      status: "INVALID_GARBAGE",
      page: "-99",
    });
    expect(parsedFilters.status).toBeUndefined();
    expect(parsedFilters.page).toBe(1);
  });
});
