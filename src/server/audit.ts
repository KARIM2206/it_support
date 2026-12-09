import type { Prisma, PrismaClient } from "@/generated/prisma/client";

export type AuditDbClient = PrismaClient | Prisma.TransactionClient;

export interface WriteAuditInput {
  userId?: string | null;
  action: string;
  entity: string;
  entityId: string | number;
  metadata?: Prisma.InputJsonObject;
}

export async function writeAudit(
  tx: AuditDbClient,
  input: WriteAuditInput
): Promise<void> {
  await tx.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: String(input.entityId),
      metadata: input.metadata ?? {},
    },
  });
}
