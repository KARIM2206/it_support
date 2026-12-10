import type { Prisma } from "@/generated/prisma/client";
import { can } from "@/domain/permissions";
import { getSlaState, type SlaState } from "@/domain/sla";
import { suggestKbArticles } from "@/domain/kb-suggest";
import { buildTicketTimeline } from "@/domain/timeline";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/session";
import { parseTicketSearchId } from "@/lib/utils";
import { ticketFilterSchema, type TicketFilters } from "@/validation/ticket";

const PAGE_SIZE = 20;

export async function listTickets(
  user: SessionUser,
  rawSearchParams: Record<string, string | string[] | undefined>
) {
  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(rawSearchParams)) {
    normalized[k] = Array.isArray(v) ? v[0] : v;
  }

  const filters: TicketFilters = ticketFilterSchema.parse(normalized);
  const where: Prisma.TicketWhereInput = {};

  if (user.role === "USER") {
    where.requesterId = user.id;
  }

  if (filters.status) where.status = filters.status;
  if (filters.kind) where.kind = filters.kind;
  if (filters.requestType) where.requestType = filters.requestType;
  if (filters.category) where.category = filters.category;
  if (filters.priority) where.priority = filters.priority;
  if (filters.channel) where.channel = filters.channel;

  if (filters.assignee && user.role !== "USER") {
    if (filters.assignee === "me") {
      where.technicianId = user.id;
    } else if (filters.assignee === "unassigned") {
      where.technicianId = null;
    } else if (filters.assignee !== "all") {
      where.technicianId = filters.assignee;
    }
  }

  if (filters.q) {
    const parsedId = parseTicketSearchId(filters.q);
    if (parsedId !== null) {
      where.OR = [
        { id: parsedId },
        { title: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
      ];
    } else {
      where.OR = [
        { title: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
      ];
    }
  }

  const now = new Date();

  const includeSpec = {
    requester: { select: { id: true, name: true, email: true } },
    technician: { select: { id: true, name: true } },
    asset: { select: { id: true, assetTag: true, name: true } },
  } satisfies Prisma.TicketInclude;

  let itemsWithSla: Array<
    Prisma.TicketGetPayload<{ include: typeof includeSpec }> & {
      slaState: SlaState;
    }
  > = [];
  let totalItems = 0;

  if (filters.sla) {
    // Evaluate exact SLA state using our single pure domain function getSlaState
    const allMatching = await db.ticket.findMany({
      where,
      include: includeSpec,
      orderBy: { createdAt: "desc" },
    });
    const filtered = allMatching
      .map((t) => ({
        ...t,
        slaState: getSlaState(
          {
            createdAt: t.createdAt,
            dueAt: t.dueAt,
            status: t.status,
            resolvedAt: t.resolvedAt,
          },
          now
        ),
      }))
      .filter((t) => t.slaState === filters.sla);

    totalItems = filtered.length;
    const start = (filters.page - 1) * PAGE_SIZE;
    itemsWithSla = filtered.slice(start, start + PAGE_SIZE);
  } else {
    const [rows, count] = await Promise.all([
      db.ticket.findMany({
        where,
        include: includeSpec,
        orderBy: { createdAt: "desc" },
        skip: (filters.page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      db.ticket.count({ where }),
    ]);

    totalItems = count;
    itemsWithSla = rows.map((t) => ({
      ...t,
      slaState: getSlaState(
        {
          createdAt: t.createdAt,
          dueAt: t.dueAt,
          status: t.status,
          resolvedAt: t.resolvedAt,
        },
        now
      ),
    }));
  }

  const technicians =
    user.role !== "USER"
      ? await db.user.findMany({
          where: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE" },
          select: { id: true, name: true, role: true },
          orderBy: { name: "asc" },
        })
      : [];

  return {
    items: itemsWithSla,
    filters,
    page: filters.page,
    pageSize: PAGE_SIZE,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / PAGE_SIZE)),
    technicians,
  };
}

export async function getTicketFormOptions(user: SessionUser) {
  const isStaff = can(user, "ticket.createOnBehalf");

  const [assets, employees] = await Promise.all([
    db.asset.findMany({
      where: isStaff
        ? { status: { not: "RETIRED" } }
        : { assignedToId: user.id, status: { not: "RETIRED" } },
      select: {
        id: true,
        assetTag: true,
        name: true,
        type: true,
      },
      orderBy: { assetTag: "asc" },
    }),
    isStaff
      ? db.user.findMany({
          where: { status: { not: "DISABLED" } },
          select: { id: true, name: true, email: true, role: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return { assets, employees, canCreateOnBehalf: isStaff };
}

export async function getTicketDetail(user: SessionUser, ticketId: number) {
  const allowInternal = can(user, "ticket.viewInternal");
  const allowCase = can(user, "case.manage");

  const ticket = await db.ticket.findUnique({
    where: { id: ticketId },
    include: {
      requester: {
        select: {
          id: true,
          name: true,
          email: true,
          jobTitle: true,
          department: { select: { name: true } },
        },
      },
      createdBy: { select: { id: true, name: true, role: true } },
      technician: { select: { id: true, name: true, email: true } },
      asset: {
        select: {
          id: true,
          assetTag: true,
          name: true,
          type: true,
          ipAddress: true,
          status: true,
        },
      },
      comments: {
        where: allowInternal ? undefined : { isInternal: false },
        include: {
          author: { select: { id: true, name: true, role: true } },
        },
        orderBy: { createdAt: "asc" },
      },
      kbLinks: {
        include: {
          article: {
            select: {
              id: true,
              title: true,
              category: true,
              issueType: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (
    !ticket ||
    !can(user, "ticket.view", { requesterId: ticket.requesterId })
  ) {
    return null;
  }

  const [auditRows, troubleshootingCase, selectableAssets, staffUsers, allKb] =
    await Promise.all([
      db.auditLog.findMany({
        where: { entity: "Ticket", entityId: String(ticket.id) },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "asc" },
      }),
      allowCase
        ? db.troubleshootingCase.findUnique({
            where: { ticketId: ticket.id },
            include: {
              technician: { select: { id: true, name: true } },
              steps: {
                include: { author: { select: { name: true } } },
                orderBy: { order: "asc" },
              },
            },
          })
        : Promise.resolve(null),
      can(user, "ticket.linkAsset")
        ? db.asset.findMany({
            where: { status: { not: "RETIRED" } },
            select: { id: true, assetTag: true, name: true, type: true },
            orderBy: { assetTag: "asc" },
          })
        : Promise.resolve([]),
      can(user, "ticket.assignAny")
        ? db.user.findMany({
            where: {
              role: { in: ["TECHNICIAN", "ADMIN"] },
              status: "ACTIVE",
            },
            select: { id: true, name: true, role: true },
            orderBy: { name: "asc" },
          })
        : Promise.resolve([]),
      can(user, "ticket.linkKb")
        ? db.kbArticle.findMany({
            select: {
              id: true,
              title: true,
              category: true,
              issueType: true,
              symptoms: true,
              tags: true,
            },
          })
        : Promise.resolve([]),
    ]);

  const timeline = buildTicketTimeline(
    user,
    ticket.comments.map((c) => ({
      id: c.id,
      authorName: c.author.name,
      authorRole: c.author.role,
      body: c.body,
      isInternal: c.isInternal,
      createdAt: c.createdAt,
    })),
    auditRows.map((a) => ({
      id: a.id,
      actorName: a.user?.name ?? "System",
      action: a.action,
      metadata:
        a.metadata &&
        typeof a.metadata === "object" &&
        !Array.isArray(a.metadata)
          ? (a.metadata as Record<string, unknown>)
          : {},
      createdAt: a.createdAt,
    }))
  );

  const now = new Date();
  const slaState = getSlaState(
    {
      createdAt: ticket.createdAt,
      dueAt: ticket.dueAt,
      status: ticket.status,
      resolvedAt: ticket.resolvedAt,
    },
    now
  );

  const linkedIds = new Set(ticket.kbLinks.map((l) => l.articleId));
  const suggestedArticles = can(user, "ticket.linkKb")
    ? suggestKbArticles(
        {
          title: ticket.title,
          description: ticket.description,
          category: ticket.category,
          caseIssueType: troubleshootingCase?.issueType ?? null,
          excludeArticleIds: linkedIds,
        },
        allKb,
        3
      )
    : [];

  return {
    ticket,
    slaState,
    timeline,
    troubleshootingCase,
    selectableAssets,
    staffUsers,
    suggestedArticles,
    allKbArticles: allKb.filter((a) => !linkedIds.has(a.id)),
  };
}
