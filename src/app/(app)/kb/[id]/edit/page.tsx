import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { getKbArticleDetail } from "@/server/kb/queries";
import { KbArticleEditor } from "@/components/kb/KbArticleEditor";
import { TableSkeleton } from "@/components/shared/feedback";

async function EditKbContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [user, { id }, { t }] = await Promise.all([
    requireRole("TECHNICIAN", "ADMIN"),
    paramsPromise,
    getServerI18n(),
  ]);
  const detail = await getKbArticleDetail(user, id);
  if (!detail) notFound();

  const a = detail.article;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link
          href={`/kb/${a.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {t("kb.backPlaybook")}
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">
          {t("kb.editButton")}
        </h1>
      </div>

      <KbArticleEditor
        canDelete={detail.canDelete}
        initial={{
          id: a.id,
          title: a.title,
          category: a.category,
          issueType: a.issueType,
          problem: a.problem,
          symptoms: a.symptoms,
          possibleCauses: a.possibleCauses,
          diagnosticSteps: a.diagnosticSteps,
          commands: detail.commands,
          solution: a.solution,
          tags: a.tags,
          sourceCaseId: a.sourceCaseId,
        }}
      />
    </div>
  );
}

export default function EditKbPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <EditKbContent paramsPromise={params} />
    </Suspense>
  );
}
