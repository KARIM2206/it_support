"use server";

import { revalidatePath } from "next/cache";
import { can } from "@/domain/permissions";
import { DEFAULT_SLA_POLICIES, computeDeadlines } from "@/domain/sla";
import { validateTransition } from "@/domain/ticket-status";
import { shouldSetFirstResponse } from "@/domain/timeline";
import { canResolveWithCase } from "@/domain/troubleshooting";
import { db } from "@/lib/db";
import { AppError, toActionError, type ActionResult } from "@/lib/errors";
import { requireActionPermission, requireActionUser } from "@/lib/session";
import { writeAudit } from "@/server/audit";
import {
  addCommentSchema,
  assignTicketSchema,
  changePrioritySchema,
  changeStatusSchema,
  createTicketSchema,
  linkAssetSchema,
} from "@/validation/ticket";

export async function createTicketAction(
  rawInput: unknown
): Promise<ActionResult<{ id: number }>> {
  try {
    const user = await requireActionPermission("ticket.create");
    const parsed = createTicketSchema.parse(rawInput);

    let requesterId = user.id;
    let channel: "PORTAL" | "PHONE" | "EMAIL" | "WALK_IN" = "PORTAL";

    if (parsed.requesterId && parsed.requesterId !== user.id) {
      if (!can(user, "ticket.createOnBehalf")) {
        throw new AppError(
          "Only IT staff can log tickets on behalf of another employee.",
          403
        );
      }
      const target = await db.user.findUnique({
        where: { id: parsed.requesterId },
        select: { id: true },
      });
      if (!target) {
        throw new AppError("Selected requester does not exist.", 400);
      }
      requesterId = target.id;
      channel = parsed.channel ?? "PHONE";
    } else if (can(user, "ticket.createOnBehalf") && parsed.channel) {
      channel = parsed.channel;
    }

    if (parsed.assetId) {
      const asset = await db.asset.findUnique({
        where: { id: parsed.assetId },
        select: { id: true, assignedToId: true, status: true },
      });
      if (!asset || asset.status === "RETIRED") {
        throw new AppError("Selected asset is invalid or retired.", 400);
      }
      if (user.role === "USER" && asset.assignedToId !== user.id) {
        throw new AppError(
          "You can only attach your own assigned device.",
          403
        );
      }
    }

    const dbPolicy = await db.slaPolicy.findUnique({
      where: { priority: parsed.priority },
    });
    const policy = dbPolicy ?? DEFAULT_SLA_POLICIES[parsed.priority];
    const now = new Date();
    const { respondBy, dueAt } = computeDeadlines(now, policy);

    const created = await db.$transaction(async (tx) => {
      const ticket = await tx.ticket.create({
        data: {
          title: parsed.title,
          description: parsed.description,
          kind: parsed.kind,
          requestType:
            parsed.kind === "REQUEST" ? (parsed.requestType ?? "OTHER") : null,
          category: parsed.category,
          priority: parsed.priority,
          status: "OPEN",
          channel,
          requesterId,
          createdById: user.id,
          assetId: parsed.assetId ?? null,
          createdAt: now,
          respondBy,
          dueAt,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "TICKET_CREATED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: {
          kind: ticket.kind,
          requestType: ticket.requestType,
          category: ticket.category,
          priority: ticket.priority,
          channel: ticket.channel,
          requesterId: ticket.requesterId,
        },
      });

      return ticket;
    });

    revalidatePath("/tickets");
    revalidatePath("/dashboard");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function addCommentAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireActionUser();
    const parsed = addCommentSchema.parse(rawInput);

    const ticket = await db.ticket.findUnique({
      where: { id: parsed.ticketId },
      select: {
        id: true,
        requesterId: true,
        firstResponseAt: true,
      },
    });
    if (!ticket) {
      throw new AppError("Ticket not found.", 404);
    }

    if (!can(user, "ticket.comment", { requesterId: ticket.requesterId })) {
      throw new AppError("You cannot comment on this ticket.", 403);
    }

    const isInternal = parsed.isInternal;
    if (isInternal && !can(user, "ticket.commentInternal")) {
      throw new AppError("Only IT staff can add internal notes.", 403);
    }

    const markFirstResponse = shouldSetFirstResponse({
      actorRole: user.role,
      isInternalComment: isInternal,
      existingFirstResponseAt: ticket.firstResponseAt,
    });

    const now = new Date();
    const comment = await db.$transaction(async (tx) => {
      const c = await tx.comment.create({
        data: {
          ticketId: ticket.id,
          authorId: user.id,
          body: parsed.body,
          isInternal,
          createdAt: now,
        },
      });

      if (markFirstResponse) {
        await tx.ticket.update({
          where: { id: ticket.id },
          data: { firstResponseAt: now },
        });
      }

      await writeAudit(tx, {
        userId: user.id,
        action: isInternal ? "COMMENT_INTERNAL_ADDED" : "COMMENT_ADDED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: { commentId: c.id, isInternal },
      });

      return c;
    });

    revalidatePath(`/tickets/${ticket.id}`);
    return { ok: true, data: { id: comment.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function assignTicketAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionUser();
    const parsed = assignTicketSchema.parse(rawInput);

    const assigningToSelf = parsed.technicianId === user.id;
    if (assigningToSelf) {
      if (!can(user, "ticket.assignSelf")) {
        throw new AppError("You cannot assign tickets.", 403);
      }
    } else if (!can(user, "ticket.assignAny")) {
      throw new AppError(
        "Only administrators can assign tickets to other technicians or unassign.",
        403
      );
    }

    const ticket = await db.ticket.findUnique({
      where: { id: parsed.ticketId },
      select: {
        id: true,
        status: true,
        technicianId: true,
        firstResponseAt: true,
      },
    });
    if (!ticket) {
      throw new AppError("Ticket not found.", 404);
    }

    let assigneeName: string | null = null;
    if (parsed.technicianId) {
      const tech = await db.user.findUnique({
        where: { id: parsed.technicianId },
        select: { id: true, name: true, role: true, status: true },
      });
      if (
        !tech ||
        tech.status !== "ACTIVE" ||
        (tech.role !== "TECHNICIAN" && tech.role !== "ADMIN")
      ) {
        throw new AppError(
          "Selected assignee is not an active technician.",
          400
        );
      }
      assigneeName = tech.name;
    }

    const now = new Date();
    const autoMoveToInProgress =
      Boolean(parsed.technicianId) && ticket.status === "OPEN";
    const setFirstResponse =
      Boolean(parsed.technicianId) && !ticket.firstResponseAt;

    await db.$transaction(async (tx) => {
      await tx.ticket.update({
        where: { id: ticket.id },
        data: {
          technicianId: parsed.technicianId,
          ...(autoMoveToInProgress ? { status: "IN_PROGRESS" } : {}),
          ...(setFirstResponse ? { firstResponseAt: now } : {}),
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "TICKET_ASSIGNED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: {
          previousTechnicianId: ticket.technicianId,
          technicianId: parsed.technicianId,
          technicianName: assigneeName,
        },
      });

      if (autoMoveToInProgress) {
        await writeAudit(tx, {
          userId: user.id,
          action: "STATUS_CHANGED",
          entity: "Ticket",
          entityId: ticket.id,
          metadata: {
            from: "OPEN",
            to: "IN_PROGRESS",
            reason: "auto_on_assign",
          },
        });
      }
    });

    revalidatePath(`/tickets/${ticket.id}`);
    revalidatePath("/tickets");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function changeStatusAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("ticket.changeStatus");
    const parsed = changeStatusSchema.parse(rawInput);

    const ticket = await db.ticket.findUnique({
      where: { id: parsed.ticketId },
      include: {
        troubleshootingCase: {
          select: {
            id: true,
            rootCause: true,
            solution: true,
            _count: { select: { steps: true } },
          },
        },
      },
    });

    if (!ticket) {
      throw new AppError("Ticket not found.", 404);
    }

    const transitionCheck = validateTransition(
      ticket.status,
      parsed.to,
      parsed.resolutionNote
    );
    if (!transitionCheck.ok) {
      throw new AppError(transitionCheck.reason, 400);
    }

    if (parsed.to === "RESOLVED" && ticket.troubleshootingCase) {
      const caseGuard = canResolveWithCase({
        stepCount: ticket.troubleshootingCase._count.steps,
        rootCause: ticket.troubleshootingCase.rootCause,
        solution: ticket.troubleshootingCase.solution,
      });
      if (!caseGuard.ok) {
        throw new AppError(caseGuard.reason, 400);
      }
    }

    const now = new Date();
    const isResolving = parsed.to === "RESOLVED";
    const isReopening =
      ticket.status === "RESOLVED" && parsed.to === "IN_PROGRESS";

    await db.$transaction(async (tx) => {
      await tx.ticket.update({
        where: { id: ticket.id },
        data: {
          status: parsed.to,
          ...(isResolving
            ? {
                resolvedAt: now,
                resolutionNote: parsed.resolutionNote?.trim() ?? null,
              }
            : {}),
          ...(isReopening ? { resolvedAt: null } : {}),
        },
      });

      if (isResolving && ticket.troubleshootingCase) {
        await tx.troubleshootingCase.update({
          where: { id: ticket.troubleshootingCase.id },
          data: { solvedAt: now },
        });
      }

      await writeAudit(tx, {
        userId: user.id,
        action: "STATUS_CHANGED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: {
          from: ticket.status,
          to: parsed.to,
          ...(isResolving
            ? { resolutionNote: parsed.resolutionNote?.trim() ?? "" }
            : {}),
        },
      });
    });

    revalidatePath(`/tickets/${ticket.id}`);
    revalidatePath("/tickets");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function changePriorityAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("ticket.changePriority");
    const parsed = changePrioritySchema.parse(rawInput);

    const ticket = await db.ticket.findUnique({
      where: { id: parsed.ticketId },
      select: { id: true, priority: true, createdAt: true },
    });
    if (!ticket) {
      throw new AppError("Ticket not found.", 404);
    }
    if (ticket.priority === parsed.priority) {
      return { ok: true };
    }

    const dbPolicy = await db.slaPolicy.findUnique({
      where: { priority: parsed.priority },
    });
    const policy = dbPolicy ?? DEFAULT_SLA_POLICIES[parsed.priority];
    const { respondBy, dueAt } = computeDeadlines(ticket.createdAt, policy);

    await db.$transaction(async (tx) => {
      await tx.ticket.update({
        where: { id: ticket.id },
        data: {
          priority: parsed.priority,
          respondBy,
          dueAt,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "PRIORITY_CHANGED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: {
          from: ticket.priority,
          to: parsed.priority,
          newDueAt: dueAt.toISOString(),
        },
      });
    });

    revalidatePath(`/tickets/${ticket.id}`);
    revalidatePath("/tickets");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function linkAssetAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("ticket.linkAsset");
    const parsed = linkAssetSchema.parse(rawInput);

    const ticket = await db.ticket.findUnique({
      where: { id: parsed.ticketId },
      select: { id: true, assetId: true },
    });
    if (!ticket) {
      throw new AppError("Ticket not found.", 404);
    }

    let assetTag: string | null = null;
    if (parsed.assetId) {
      const asset = await db.asset.findUnique({
        where: { id: parsed.assetId },
        select: { id: true, assetTag: true },
      });
      if (!asset) {
        throw new AppError("Asset not found.", 404);
      }
      assetTag = asset.assetTag;
    }

    await db.$transaction(async (tx) => {
      await tx.ticket.update({
        where: { id: ticket.id },
        data: { assetId: parsed.assetId },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "ASSET_LINKED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: { assetId: parsed.assetId, assetTag },
      });
    });

    revalidatePath(`/tickets/${ticket.id}`);
    if (parsed.assetId) revalidatePath(`/assets/${parsed.assetId}`);
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
