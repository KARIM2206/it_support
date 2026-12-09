import type { PrismaClient } from "../../src/generated/prisma/client";
import { DEFAULT_SLA_POLICIES } from "../../src/domain/sla";

export async function seedSlaPolicies(db: PrismaClient) {
  const policies = Object.values(DEFAULT_SLA_POLICIES);
  await db.slaPolicy.createMany({
    data: policies.map((p) => ({
      priority: p.priority,
      respondMinutes: p.respondMinutes,
      resolveMinutes: p.resolveMinutes,
    })),
  });
  return DEFAULT_SLA_POLICIES;
}
