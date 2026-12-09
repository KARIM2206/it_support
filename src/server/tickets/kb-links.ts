"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { AppError, toActionError, type ActionResult } from "@/lib/errors";
import { requireActionPermission } from "@/lib/session";
import { writeAudit } from "@/server/audit";

const kbLinkSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  articleId: z.string().trim().min(1),
});

export async function linkKbToTicketAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("ticket.linkKb");
    const parsed = kbLinkSchema.parse(rawInput);

    const [ticket, article] = await Promise.all([
      db.ticket.findUnique({
        where: { id: parsed.ticketId },
        select: { id: true },
      }),
      db.kbArticle.findUnique({
        where: { id: parsed.articleId },
        select: { id: true, title: true },
      }),
    ]);

    if (!ticket || !article) {
      throw new AppError("Ticket or KB article not found.", 404);
    }

    await db.$transaction(async (tx) => {
      await tx.ticketKbLink.upsert({
        where: {
          ticketId_articleId: {
            ticketId: ticket.id,
            articleId: article.id,
          },
        },
        update: {},
        create: {
          ticketId: ticket.id,
          articleId: article.id,
          linkedById: user.id,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "KB_LINKED",
        entity: "Ticket",
        entityId: ticket.id,
        metadata: { articleId: article.id, title: article.title },
      });
    });

    revalidatePath(`/tickets/${ticket.id}`);
    revalidatePath(`/kb/${article.id}`);
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}

export async function unlinkKbFromTicketAction(
  rawInput: unknown
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("ticket.linkKb");
    const parsed = kbLinkSchema.parse(rawInput);

    await db.$transaction(async (tx) => {
      await tx.ticketKbLink.deleteMany({
        where: {
          ticketId: parsed.ticketId,
          articleId: parsed.articleId,
        },
      });

      await writeAudit(tx, {
        userId: user.id,
        action: "KB_UNLINKED",
        entity: "Ticket",
        entityId: parsed.ticketId,
        metadata: { articleId: parsed.articleId },
      });
    });

    revalidatePath(`/tickets/${parsed.ticketId}`);
    revalidatePath(`/kb/${parsed.articleId}`);
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
