"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { decideAssetRemoval } from "@/domain/warranty";
import { db } from "@/lib/db";
import { AppError, toActionError, type ActionResult } from "@/lib/errors";
import { requireActionPermission } from "@/lib/session";
import { writeAudit } from "@/server/audit";
import { assetFormSchema, COMPUTE_ASSET_TYPES } from "@/validation/asset";

function mapUniqueAssetError(err: unknown): never {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  ) {
    const targets = Array.isArray(err.meta?.target)
      ? (err.meta.target as string[])
      : [];
    if (targets.includes("assetTag")) {
      throw new AppError("Asset tag is already in use.", 400, {
        assetTag: ["Asset tag already exists."],
      });
    }
    if (targets.includes("serial")) {
      throw new AppError("Serial number is already registered.", 400, {
        serial: ["Serial already exists."],
      });
    }
    throw new AppError("An asset with this tag or serial already exists.", 400);
  }
  throw err;
}

export async function createAssetAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireActionPermission("asset.manage");
    const parsed = assetFormSchema.parse(rawInput);
    const isCompute = COMPUTE_ASSET_TYPES.has(parsed.type);

    const created = await db
      .$transaction(async (tx) => {
        const asset = await tx.asset.create({
          data: {
            assetTag: parsed.assetTag,
            name: parsed.name,
            type: parsed.type,
            manufacturer: parsed.manufacturer,
            model: parsed.model,
            serial: parsed.serial,
            osName: isCompute ? parsed.osName : null,
            osVersion: isCompute ? parsed.osVersion : null,
            cpu: isCompute ? parsed.cpu : null,
            ramGb: isCompute ? parsed.ramGb : null,
            storageGb: isCompute ? parsed.storageGb : null,
            ipAddress: parsed.ipAddress,
            macAddress:
              parsed.macAddress === "INVALID" ? null : parsed.macAddress,
            assignedToId: parsed.assignedToId,
            departmentId: parsed.departmentId,
            location: parsed.location,
            purchaseDate:
              parsed.purchaseDate instanceof Date ? parsed.purchaseDate : null,
            warrantyEnd:
              parsed.warrantyEnd instanceof Date ? parsed.warrantyEnd : null,
            status: parsed.status,
          },
        });

        await writeAudit(tx, {
          userId: user.id,
          action: "ASSET_CREATED",
          entity: "Asset",
          entityId: asset.id,
          metadata: {
            assetTag: asset.assetTag,
            type: asset.type,
            serial: asset.serial,
          },
        });

        return asset;
      })
      .catch(mapUniqueAssetError);

    revalidatePath("/assets");
    revalidatePath("/dashboard");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateAssetAction(
  assetId: string,
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireActionPermission("asset.manage");
    const parsed = assetFormSchema.parse(rawInput);
    const isCompute = COMPUTE_ASSET_TYPES.has(parsed.type);

    const existing = await db.asset.findUnique({ where: { id: assetId } });
    if (!existing) {
      throw new AppError("Asset not found.", 404);
    }

    await db
      .$transaction(async (tx) => {
        await tx.asset.update({
          where: { id: existing.id },
          data: {
            assetTag: parsed.assetTag,
            name: parsed.name,
            type: parsed.type,
            manufacturer: parsed.manufacturer,
            model: parsed.model,
            serial: parsed.serial,
            osName: isCompute ? parsed.osName : null,
            osVersion: isCompute ? parsed.osVersion : null,
            cpu: isCompute ? parsed.cpu : null,
            ramGb: isCompute ? parsed.ramGb : null,
            storageGb: isCompute ? parsed.storageGb : null,
            ipAddress: parsed.ipAddress,
            macAddress:
              parsed.macAddress === "INVALID" ? null : parsed.macAddress,
            assignedToId: parsed.assignedToId,
            departmentId: parsed.departmentId,
            location: parsed.location,
            purchaseDate:
              parsed.purchaseDate instanceof Date ? parsed.purchaseDate : null,
            warrantyEnd:
              parsed.warrantyEnd instanceof Date ? parsed.warrantyEnd : null,
            status: parsed.status,
          },
        });

        await writeAudit(tx, {
          userId: user.id,
          action: "ASSET_UPDATED",
          entity: "Asset",
          entityId: existing.id,
          metadata: {
            assetTag: parsed.assetTag,
            status: parsed.status,
            ipAddress: parsed.ipAddress,
          },
        });
      })
      .catch(mapUniqueAssetError);

    revalidatePath("/assets");
    revalidatePath(`/assets/${assetId}`);
    revalidatePath("/dashboard");
    return { ok: true, data: { id: existing.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function toggleAssetMaintenanceAction(
  assetId: string
): Promise<ActionResult<{ status: string }>> {
  try {
    const user = await requireActionPermission("asset.setMaintenance");
    const existing = await db.asset.findUnique({ where: { id: assetId } });
    if (!existing) {
      throw new AppError("Asset not found.", 404);
    }
    if (existing.status === "RETIRED") {
      throw new AppError(
        "Retired assets can only be reactivated by an administrator.",
        400
      );
    }

    const nextStatus =
      existing.status === "UNDER_MAINTENANCE" ? "ACTIVE" : "UNDER_MAINTENANCE";

    await db.$transaction(async (tx) => {
      await tx.asset.update({
        where: { id: existing.id },
        data: { status: nextStatus },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "ASSET_STATUS_CHANGED",
        entity: "Asset",
        entityId: existing.id,
        metadata: {
          assetTag: existing.assetTag,
          from: existing.status,
          to: nextStatus,
        },
      });
    });

    revalidatePath("/assets");
    revalidatePath(`/assets/${assetId}`);
    revalidatePath("/dashboard");
    return { ok: true, data: { status: nextStatus } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function retireOrDeleteAssetAction(
  assetId: string
): Promise<ActionResult<{ outcome: "RETIRE" | "DELETE" }>> {
  try {
    const user = await requireActionPermission("asset.manage");
    const existing = await db.asset.findUnique({
      where: { id: assetId },
      include: { _count: { select: { tickets: true } } },
    });
    if (!existing) {
      throw new AppError("Asset not found.", 404);
    }

    const decision = decideAssetRemoval(existing._count.tickets);

    await db.$transaction(async (tx) => {
      if (decision === "RETIRE") {
        await tx.asset.update({
          where: { id: existing.id },
          data: { status: "RETIRED", assignedToId: null },
        });
        await writeAudit(tx, {
          userId: user.id,
          action: "ASSET_RETIRED",
          entity: "Asset",
          entityId: existing.id,
          metadata: {
            assetTag: existing.assetTag,
            linkedTickets: existing._count.tickets,
          },
        });
      } else {
        await tx.asset.delete({ where: { id: existing.id } });
        await writeAudit(tx, {
          userId: user.id,
          action: "ASSET_DELETED",
          entity: "Asset",
          entityId: existing.id,
          metadata: { assetTag: existing.assetTag, serial: existing.serial },
        });
      }
    });

    revalidatePath("/assets");
    revalidatePath(`/assets/${assetId}`);
    revalidatePath("/dashboard");
    return { ok: true, data: { outcome: decision } };
  } catch (err) {
    return toActionError(err);
  }
}
