import type { Prisma } from "@/generated/prisma/client";
import { can } from "@/domain/permissions";
import { getSlaState } from "@/domain/sla";
import { getWarrantyState } from "@/domain/warranty";
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/session";
import { assetFilterSchema } from "@/validation/asset";

const PAGE_SIZE = 20;
const THIRTY_DAYS_MS = 30 * 86_400_000;

export async function listAssets(
  user: SessionUser,
  rawParams: Record<string, string | string[] | undefined>
) {
  const normalized: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    normalized[k] = Array.isArray(v) ? v[0] : v;
  }
  const filters = assetFilterSchema.parse(normalized);

  const where: Prisma.AssetWhereInput = {};
  const isStaff = can(user, "asset.viewInventory");

  if (!isStaff) {
    where.assignedToId = user.id;
  } else {
    if (filters.type) where.type = filters.type;
    if (filters.status) where.status = filters.status;
    if (filters.departmentId) where.departmentId = filters.departmentId;
  }

  const now = new Date();
  if (filters.warranty === "expiring") {
    where.warrantyEnd = {
      gte: now,
      lte: new Date(now.getTime() + THIRTY_DAYS_MS),
    };
  } else if (filters.warranty === "expired") {
    where.warrantyEnd = { lt: now };
  }

  if (filters.q) {
    where.OR = [
      { assetTag: { contains: filters.q, mode: "insensitive" } },
      { name: { contains: filters.q, mode: "insensitive" } },
      { serial: { contains: filters.q, mode: "insensitive" } },
      { ipAddress: { contains: filters.q, mode: "insensitive" } },
      { macAddress: { contains: filters.q, mode: "insensitive" } },
      { model: { contains: filters.q, mode: "insensitive" } },
      { assignedTo: { name: { contains: filters.q, mode: "insensitive" } } },
    ];
  }

  const [rows, totalItems, departments] = await Promise.all([
    db.asset.findMany({
      where,
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        department: { select: { id: true, name: true } },
        _count: { select: { tickets: true } },
      },
      orderBy: { assetTag: "asc" },
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.asset.count({ where }),
    isStaff
      ? db.department.findMany({ orderBy: { name: "asc" } })
      : Promise.resolve([]),
  ]);

  const items = rows.map((a) => ({
    ...a,
    warrantyState: getWarrantyState(a.warrantyEnd, now),
  }));

  return {
    items,
    filters,
    departments,
    isStaff,
    canManage: can(user, "asset.manage"),
    page: filters.page,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / PAGE_SIZE)),
  };
}

export async function getAssetFormOptions() {
  const [departments, users] = await Promise.all([
    db.department.findMany({ orderBy: { name: "asc" } }),
    db.user.findMany({
      where: { status: { not: "DISABLED" } },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { departments, users };
}

export async function getAssetDetail(user: SessionUser, assetId: string) {
  const asset = await db.asset.findUnique({
    where: { id: assetId },
    include: {
      assignedTo: {
        select: { id: true, name: true, email: true, jobTitle: true },
      },
      department: { select: { id: true, name: true } },
      tickets: {
        orderBy: { createdAt: "desc" },
        include: {
          requester: { select: { name: true } },
          technician: { select: { name: true } },
        },
      },
    },
  });

  if (
    !asset ||
    !can(user, "asset.view", { assignedToId: asset.assignedToId })
  ) {
    return null;
  }

  const now = new Date();
  const changeHistory = can(user, "asset.viewInventory")
    ? await db.auditLog.findMany({
        where: { entity: "Asset", entityId: asset.id },
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 25,
      })
    : [];

  return {
    asset,
    warrantyState: getWarrantyState(asset.warrantyEnd, now),
    tickets: asset.tickets
      .filter((t) =>
        can(user, "ticket.view", { requesterId: t.requesterId })
      )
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
      })),
    changeHistory,
  };
}
