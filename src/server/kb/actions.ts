"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AppError, toActionError, type ActionResult } from "@/lib/errors";
import { requireActionPermission } from "@/lib/session";
import { writeAudit } from "@/server/audit";
import { kbArticleFormSchema } from "@/validation/kb";

function mapUniqueKbError(err: unknown): never {
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  ) {
    throw new AppError("An article with this title already exists.", 400, {
      title: ["Title must be unique."],
    });
  }
  throw err;
}

export async function createKbArticleAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireActionPermission("kb.write");
    const parsed = kbArticleFormSchema.parse(rawInput);

    const created = await db
      .$transaction(async (tx) => {
        const article = await tx.kbArticle.create({
          data: {
            title: parsed.title,
            category: parsed.category,
            issueType: parsed.issueType,
            problem: parsed.problem,
            symptoms: parsed.symptoms,
            possibleCauses: parsed.possibleCauses,
            diagnosticSteps: parsed.diagnosticSteps,
            commands: parsed.commands as unknown as Prisma.InputJsonValue,
            solution: parsed.solution,
            tags: parsed.tagsInput,
            sourceCaseId: parsed.sourceCaseId,
            createdById: user.id,
          },
        });

        await writeAudit(tx, {
          userId: user.id,
          action: "KB_CREATED",
          entity: "KbArticle",
          entityId: article.id,
          metadata: {
            title: article.title,
            category: article.category,
            issueType: article.issueType,
            sourceCaseId: article.sourceCaseId,
          },
        });

        return article;
      })
      .catch(mapUniqueKbError);

    revalidatePath("/kb");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function updateKbArticleAction(
  articleId: string,
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireActionPermission("kb.write");
    const parsed = kbArticleFormSchema.parse(rawInput);

    const existing = await db.kbArticle.findUnique({
      where: { id: articleId },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError("KB article not found.", 404);
    }

    await db
      .$transaction(async (tx) => {
        await tx.kbArticle.update({
          where: { id: existing.id },
          data: {
            title: parsed.title,
            category: parsed.category,
            issueType: parsed.issueType,
            problem: parsed.problem,
            symptoms: parsed.symptoms,
            possibleCauses: parsed.possibleCauses,
            diagnosticSteps: parsed.diagnosticSteps,
            commands: parsed.commands as unknown as Prisma.InputJsonValue,
            solution: parsed.solution,
            tags: parsed.tagsInput,
          },
        });

        await writeAudit(tx, {
          userId: user.id,
          action: "KB_UPDATED",
          entity: "KbArticle",
          entityId: existing.id,
          metadata: { title: parsed.title, issueType: parsed.issueType },
        });
      })
      .catch(mapUniqueKbError);

    revalidatePath("/kb");
    revalidatePath(`/kb/${articleId}`);
    return { ok: true, data: { id: existing.id } };
  } catch (err) {
    return toActionError(err);
  }
}

export async function deleteKbArticleAction(
  articleId: string
): Promise<ActionResult> {
  try {
    const user = await requireActionPermission("kb.delete");
    const existing = await db.kbArticle.findUnique({
      where: { id: articleId },
      select: { id: true, title: true },
    });
    if (!existing) {
      throw new AppError("KB article not found.", 404);
    }

    await db.$transaction(async (tx) => {
      await tx.kbArticle.delete({ where: { id: existing.id } });
      await writeAudit(tx, {
        userId: user.id,
        action: "KB_DELETED",
        entity: "KbArticle",
        entityId: existing.id,
        metadata: { title: existing.title },
      });
    });

    revalidatePath("/kb");
    return { ok: true };
  } catch (err) {
    return toActionError(err);
  }
}
