import type { Prisma } from "@/generated/prisma/client";
import { can } from "@/domain/permissions";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/session";
import { caseFilterSchema } from "@/validation/troubleshooting";

export async function listTroubleshootingCases(
  user: SessionUser,
  rawParams: Record<string, string | string[] | undefined>
) {
  if (!can(user, "case.manage")) {
    return null;
  }

  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    normalized[k] = Array.isArray(v) ? v[0] : v;
  }
  const filters = caseFilterSchema.parse(normalized);

  const where: Prisma.TroubleshootingCaseWhereInput = {};
  if (filters.issueType) where.issueType = filters.issueType;
  if (filters.technicianId) where.technicianId = filters.technicianId;
  if (filters.state === "solved") where.solvedAt = { not: null };
  if (filters.state === "open") where.solvedAt = null;

  if (filters.q) {
    where.OR = [
      { reportedIssue: { contains: filters.q, mode: "insensitive" } },
      { symptoms: { contains: filters.q, mode: "insensitive" } },
      { rootCause: { contains: filters.q, mode: "insensitive" } },
      { solution: { contains: filters.q, mode: "insensitive" } },
      { ticket: { title: { contains: filters.q, mode: "insensitive" } } },
    ];
  }

  const [cases, technicians] = await Promise.all([
    db.troubleshootingCase.findMany({
      where,
      include: {
        ticket: {
          select: {
            id: true,
            title: true,
            kind: true,
            status: true,
            priority: true,
            category: true,
          },
        },
        technician: { select: { id: true, name: true } },
        _count: { select: { steps: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    db.user.findMany({
      where: { role: { in: ["TECHNICIAN", "ADMIN"] } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return { cases, filters, technicians };
}

export async function getTroubleshootingCaseDetail(
  user: SessionUser,
  caseId: string
) {
  if (!can(user, "case.manage")) return null;

  return db.troubleshootingCase.findUnique({
    where: { id: caseId },
    include: {
      ticket: {
        select: {
          id: true,
          title: true,
          kind: true,
          status: true,
          priority: true,
          category: true,
          asset: {
            select: { id: true, assetTag: true, name: true, ipAddress: true },
          },
        },
      },
      technician: { select: { id: true, name: true, email: true } },
      steps: {
        include: { author: { select: { name: true } } },
        orderBy: { order: "asc" },
      },
      derivedArticles: {
        select: { id: true, title: true },
      },
    },
  });
}
