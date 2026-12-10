import type { Prisma } from "@/generated/prisma/client";
import { caseToArticleDraft, type KbCommandRow } from "@/domain/kb-draft";
import { can } from "@/domain/permissions";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/session";
import { kbFilterSchema } from "@/validation/kb";

export async function listKbArticles(
  rawParams: Record<string, string | string[] | undefined>
) {
  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    normalized[k] = Array.isArray(v) ? v[0] : v;
  }
  const filters = kbFilterSchema.parse(normalized);

  const where: Prisma.KbArticleWhereInput = {};
  if (filters.category) where.category = filters.category;
  if (filters.issueType) where.issueType = filters.issueType;

  if (filters.q) {
    const qLower = filters.q.toLowerCase();
    where.OR = [
      { title: { contains: filters.q, mode: "insensitive" } },
      { problem: { contains: filters.q, mode: "insensitive" } },
      { symptoms: { contains: filters.q, mode: "insensitive" } },
      { possibleCauses: { contains: filters.q, mode: "insensitive" } },
      { tags: { has: qLower } },
    ];
  }

  const articles = await db.kbArticle.findMany({
    where,
    include: {
      createdBy: { select: { name: true } },
      _count: { select: { ticketLinks: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return { articles, filters };
}

export async function getKbArticleDetail(user: SessionUser, articleId: string) {
  const isStaff = can(user, "case.manage");

  const article = await db.kbArticle.findUnique({
    where: { id: articleId },
    include: {
      createdBy: { select: { id: true, name: true } },
      sourceCase: {
        select: {
          id: true,
          reportedIssue: true,
          issueType: true,
          ticket: { select: { id: true, kind: true, title: true } },
        },
      },
      ticketLinks: {
        include: {
          ticket: {
            select: {
              id: true,
              title: true,
              kind: true,
              status: true,
              priority: true,
              requesterId: true,
              troubleshootingCase: {
                select: {
                  id: true,
                  reportedIssue: true,
                  issueType: true,
                  solvedAt: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!article) return null;

  const visibleTickets = article.ticketLinks
    .map((l) => l.ticket)
    .filter((t) => can(user, "ticket.view", { requesterId: t.requesterId }));

  const commands: KbCommandRow[] = Array.isArray(article.commands)
    ? (article.commands as unknown as KbCommandRow[])
    : [];

  const relatedCases = isStaff
    ? visibleTickets
        .map((t) => t.troubleshootingCase)
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
    : [];

  return {
    article: {
      ...article,
      sourceCase: isStaff ? article.sourceCase : null,
    },
    commands,
    relatedTickets: visibleTickets.map((t) => ({
      id: t.id,
      title: t.title,
      kind: t.kind,
      status: t.status,
      priority: t.priority,
      requesterId: t.requesterId,
    })),
    relatedCases,
    canWrite: can(user, "kb.write"),
    canDelete: can(user, "kb.delete"),
  };
}

export async function getDraftFromTroubleshootingCase(
  user: SessionUser,
  caseId: string
) {
  if (!can(user, "kb.write")) return null;

  const c = await db.troubleshootingCase.findUnique({
    where: { id: caseId },
    include: {
      ticket: { select: { category: true } },
      steps: { orderBy: { order: "asc" } },
    },
  });

  if (!c) return null;

  return caseToArticleDraft({
    id: c.id,
    issueType: c.issueType,
    reportedIssue: c.reportedIssue,
    symptoms: c.symptoms,
    rootCause: c.rootCause,
    solution: c.solution,
    ticketCategory: c.ticket.category,
    steps: c.steps,
  });
}
