"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { AppError, toActionError, type ActionResult } from "@/lib/errors";
import { requireActionPermission } from "@/lib/session";
import { writeAudit } from "@/server/audit";
import {
  diagnosticStepSchema,
  startCaseSchema,
  updateCaseSchema,
} from "@/validation/troubleshooting";

export async function startCaseAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireActionPermission("case.manage");
    const parsed = startCaseSchema.parse(rawInput);

    const ticket = await db.ticket.findUnique({
      where: { id: parsed.ticketId },
      include: { troubleshootingCase: { select: { id: true } } },
    });
    if (!ticket) {
      throw new AppError("Ticket not found.", 404);
    }
    if (ticket.troubleshootingCase) {
      throw new AppError(
        "A troubleshooting case already exists for this ticket.",
        400
      );
    }

    const responsibleTechId = ticket.technicianId ?? user.id;

    const created = await db.$transaction(async (tx) => {
      const c = await tx.troubleshootingCase.create({
        data: {
          ticketId: ticket.id,
          technicianId: responsibleTechId,
          issueType: parsed.issueType,
          reportedIssue: parsed.reportedIssue,
          symptoms: parsed.symptoms,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "CASE_STARTED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: { caseId: c.id, issueType: c.issueType },
      });

      return c;
    });

    revalidatePath(`/tickets/${ticket.id}`);
    revalidatePath("/troubleshooting");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateCaseAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("case.manage");
    const parsed = updateCaseSchema.parse(rawInput);

    const existing = await db.troubleshootingCase.findUnique({
      where: { id: parsed.caseId },
      include: { _count: { select: { steps: true } } },
    });
    if (!existing) {
      throw new AppError("Troubleshooting case not found.", 404);
    }

    if (parsed.markSolved) {
      if (existing._count.steps < 1) {
        throw new AppError(
          "Add at least one diagnostic step before marking the case solved.",
          400
        );
      }
      if (!parsed.rootCause || !parsed.solution) {
        throw new AppError(
          "Document both root cause and solution to mark the case solved.",
          400
        );
      }
    }

    const solvedAt =
      parsed.markSolved === true
        ? (existing.solvedAt ?? new Date())
        : parsed.markSolved === false
          ? null
          : existing.solvedAt;

    await db.$transaction(async (tx) => {
      await tx.troubleshootingCase.update({
        where: { id: existing.id },
        data: {
          issueType: parsed.issueType,
          reportedIssue: parsed.reportedIssue,
          symptoms: parsed.symptoms,
          rootCause: parsed.rootCause,
          solution: parsed.solution,
          resolutionNotes: parsed.resolutionNotes,
          solvedAt,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: parsed.markSolved ? "CASE_SOLVED" : "CASE_UPDATED",
        entity: "Ticket",
        entityId: existing.ticketId,
        metadata: {
          caseId: existing.id,
          issueType: parsed.issueType,
          hasRootCause: Boolean(parsed.rootCause),
          hasSolution: Boolean(parsed.solution),
        },
      });
    });

    revalidatePath(`/tickets/${existing.ticketId}`);
    revalidatePath(`/troubleshooting/${existing.id}`);
    revalidatePath("/troubleshooting");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function addDiagnosticStepAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireActionPermission("case.manage");
    const parsed = diagnosticStepSchema.parse(rawInput);

    const existingCase = await db.troubleshootingCase.findUnique({
      where: { id: parsed.caseId },
      select: { id: true, ticketId: true },
    });
    if (!existingCase) {
      throw new AppError("Troubleshooting case not found.", 404);
    }

    const lastStep = await db.diagnosticStep.findFirst({
      where: { caseId: existingCase.id },
      orderBy: { order: "desc" },
      select: { order: true },
    });
    const nextOrder = (lastStep?.order ?? 0) + 1;

    const created = await db.$transaction(async (tx) => {
      const step = await tx.diagnosticStep.create({
        data: {
          caseId: existingCase.id,
          order: nextOrder,
          action: parsed.action,
          shell: parsed.shell,
          command: parsed.command,
          output: parsed.output,
          result: parsed.result,
          finding: parsed.finding,
          authorId: user.id,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "STEP_ADDED",
        entity: "Ticket",
        entityId: existingCase.ticketId,
        metadata: {
          caseId: existingCase.id,
          stepId: step.id,
          order: nextOrder,
          shell: step.shell,
          command: step.command,
          result: step.result,
        },
      });

      return step;
    });

    revalidatePath(`/tickets/${existingCase.ticketId}`);
    revalidatePath(`/troubleshooting/${existingCase.id}`);
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteDiagnosticStepAction(
  stepId: string
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("case.manage");
    const step = await db.diagnosticStep.findUnique({
      where: { id: stepId },
      include: {
        troubleshootingCase: { select: { id: true, ticketId: true } },
      },
    });
    if (!step) {
      throw new AppError("Diagnostic step not found.", 404);
    }

    await db.$transaction(async (tx) => {
      await tx.diagnosticStep.delete({ where: { id: step.id } });
      const remaining = await tx.diagnosticStep.findMany({
        where: { caseId: step.caseId },
        orderBy: { order: "asc" },
        select: { id: true },
      });
      for (let i = 0; i < remaining.length; i++) {
        const item = remaining[i];
        if (item) {
          await tx.diagnosticStep.update({
            where: { id: item.id },
            data: { order: i + 1 },
          });
        }
      }

      await writeAudit(tx, {
        userId: user.id,
        action: "STEP_DELETED",
        entity: "Ticket",
        entityId: step.troubleshootingCase.ticketId,
        metadata: { caseId: step.caseId, deletedOrder: step.order },
      });
    });

    revalidatePath(`/tickets/${step.troubleshootingCase.ticketId}`);
    revalidatePath(`/troubleshooting/${step.caseId}`);
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
