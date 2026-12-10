import { can } from "@/domain/permissions";
import { averageResolutionMinutes } from "@/domain/metrics";
import { getSlaState } from "@/domain/sla";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/session";

const THIRTY_DAYS_MS = 30 * 86_400_000;

export async function getDashboardData(user: SessionUser) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - THIRTY_DAYS_MS);
  const thirtyDaysAhead = new Date(now.getTime() + THIRTY_DAYS_MS);
  const showGlobalAudit = can(user, "dashboard.viewGlobalAudit");

  const [
    allTickets,
    assetsByType,
    assetsByStatus,
    expiringAssets,
    technicians,
    recentAudits,
  ] = await Promise.all([
    db.ticket.findMany({
      select: {
        id: true,
        status: true,
        priority: true,
        category: true,
        technicianId: true,
        createdAt: true,
        dueAt: true,
        resolvedAt: true,
      },
    }),
    db.asset.groupBy({
      by: ["type"],
      _count: { _all: true },
    }),
    db.asset.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    db.asset.findMany({
      where: {
        status: { not: "RETIRED" },
        warrantyEnd: { gte: now, lte: thirtyDaysAhead },
      },
      select: {
        id: true,
        assetTag: true,
        name: true,
        type: true,
        warrantyEnd: true,
      },
      orderBy: { warrantyEnd: "asc" },
      take: 6,
    }),
    db.user.findMany({
      where: { role: { in: ["TECHNICIAN", "ADMIN"] }, status: "ACTIVE" },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
    db.auditLog.findMany({
      where: showGlobalAudit ? undefined : { userId: user.id },
      include: { user: { select: { name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  let openCount = 0;
  let pendingCount = 0;
  let resolvedCount = 0;
  let slaBreachesCount = 0;
  let atRiskCount = 0;

  const byPriority: Record<string, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };
  const byCategory: Record<string, number> = {
    NETWORK: 0,
    HARDWARE: 0,
    SOFTWARE: 0,
    ACCOUNT: 0,
  };

  const resolvedLast30d: Array<{ createdAt: Date; resolvedAt: Date | null }> =
    [];
  const techOpenMap = new Map<string, number>();
  const techResolvedMap = new Map<string, number>();

  for (const t of allTickets) {
    const sla = getSlaState(
      {
        createdAt: t.createdAt,
        dueAt: t.dueAt,
        status: t.status,
        resolvedAt: t.resolvedAt,
      },
      now
    );

    if (sla === "BREACHED") slaBreachesCount++;
    if (sla === "AT_RISK") atRiskCount++;

    const isActive =
      t.status === "OPEN" ||
      t.status === "IN_PROGRESS" ||
      t.status === "ON_HOLD";

    if (t.status === "OPEN" || t.status === "IN_PROGRESS") {
      openCount++;
    } else if (t.status === "ON_HOLD") {
      pendingCount++;
    } else {
      resolvedCount++;
    }

    if (isActive) {
      byPriority[t.priority] = (byPriority[t.priority] ?? 0) + 1;
      byCategory[t.category] = (byCategory[t.category] ?? 0) + 1;
      if (t.technicianId) {
        techOpenMap.set(
          t.technicianId,
          (techOpenMap.get(t.technicianId) ?? 0) + 1
        );
      }
    }

    if (t.resolvedAt && t.resolvedAt.getTime() >= thirtyDaysAgo.getTime()) {
      resolvedLast30d.push({
        createdAt: t.createdAt,
        resolvedAt: t.resolvedAt,
      });
      if (t.technicianId) {
        techResolvedMap.set(
          t.technicianId,
          (techResolvedMap.get(t.technicianId) ?? 0) + 1
        );
      }
    }
  }

  const avgResolutionMins = averageResolutionMinutes(resolvedLast30d);

  const workload = technicians.map((tech) => ({
    id: tech.id,
    name: tech.name,
    role: tech.role,
    activeCount: techOpenMap.get(tech.id) ?? 0,
    resolved30dCount: techResolvedMap.get(tech.id) ?? 0,
  }));

  return {
    kpis: {
      totalTickets: allTickets.length,
      openCount,
      pendingCount,
      resolvedCount,
      slaBreachesCount,
      atRiskCount,
      avgResolutionMins,
    },
    byPriority: Object.entries(byPriority).map(([label, count]) => ({
      label,
      count,
    })),
    byCategory: Object.entries(byCategory).map(([label, count]) => ({
      label,
      count,
    })),
    assetsByType: assetsByType
      .map((g) => ({ label: g.type, count: g._count._all }))
      .sort((a, b) => b.count - a.count),
    assetsByStatus: assetsByStatus.map((g) => ({
      label: g.status.replace(/_/g, " "),
      count: g._count._all,
    })),
    workload,
    expiringAssets,
    recentAudits,
    showGlobalAudit,
  };
}
