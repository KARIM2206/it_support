import type { Prisma } from "@/generated/prisma/client";
import { DEFAULT_SLA_POLICIES, type SlaPriority } from "@/domain/sla";
import { db } from "@/lib/db";
import {
  auditFilterSchema,
  userDirectoryFilterSchema,
} from "@/validation/admin";

const AUDIT_PAGE_SIZE = 40;

export async function getSlaPolicies() {
  const rows = await db.slaPolicy.findMany();
  const map = new Map(rows.map((r) => [r.priority, r]));
  const order: SlaPriority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

  return order.map((p) => {
    const found = map.get(p);
    return (
      found ?? {
        priority: p,
        respondMinutes: DEFAULT_SLA_POLICIES[p].respondMinutes,
        resolveMinutes: DEFAULT_SLA_POLICIES[p].resolveMinutes,
      }
    );
  });
}

export async function listAuditLogs(
  rawParams: Record<string, string | string[] | undefined>
) {
  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    normalized[k] = Array.isArray(v) ? v[0] : v;
  }
  const filters = auditFilterSchema.parse(normalized);

  const where: Prisma.AuditLogWhereInput = {};
  if (filters.userId) where.userId = filters.userId;
  if (filters.action) {
    where.action = { contains: filters.action, mode: "insensitive" };
  }
  if (filters.entity) where.entity = filters.entity;

  const [logs, totalItems, users] = await Promise.all([
    db.auditLog.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * AUDIT_PAGE_SIZE,
      take: AUDIT_PAGE_SIZE,
    }),
    db.auditLog.count({ where }),
    db.user.findMany({
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    logs,
    filters,
    users,
    page: filters.page,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / AUDIT_PAGE_SIZE)),
  };
}

export async function listUserDirectory(
  rawParams: Record<string, string | string[] | undefined>
) {
  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    normalized[k] = Array.isArray(v) ? v[0] : v;
  }
  const filters = userDirectoryFilterSchema.parse(normalized);

  const where: Prisma.UserWhereInput = {};
  if (filters.role) where.role = filters.role;
  if (filters.status) where.status = filters.status;
  if (filters.departmentId) where.departmentId = filters.departmentId;
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q, mode: "insensitive" } },
      { email: { contains: filters.q, mode: "insensitive" } },
      { jobTitle: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  const [users, departments] = await Promise.all([
    db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        jobTitle: true,
        failedLoginCount: true,
        lockedAt: true,
        lastLoginAt: true,
        createdAt: true,
        department: { select: { id: true, name: true } },
        _count: {
          select: {
            assignedAssets: true,
            requestedTickets: true,
          },
        },
      },
      orderBy: [{ role: "desc" }, { name: "asc" }],
    }),
    db.department.findMany({ orderBy: { name: "asc" } }),
  ]);

  return { users, departments, filters };
}
