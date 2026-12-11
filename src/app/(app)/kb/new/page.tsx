import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { getDraftFromTroubleshootingCase } from "@/server/kb/queries";
import { KbArticleEditor } from "@/components/kb/KbArticleEditor";
import { TableSkeleton } from "@/components/shared/feedback";

async function NewKbContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ fromCase?: string }>;
}) {
  const [user, { fromCase }, { t }] = await Promise.all([
    requireRole("TECHNICIAN", "ADMIN"),
    searchParamsPromise,
    getServerI18n(),
  ]);

  const draft = fromCase
    ? await getDraftFromTroubleshootingCase(user, fromCase)
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link
          href="/kb"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {t("kb.back")}
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">
          {draft ? t("kb.createFromCaseTitle") : t("kb.createTitle")}
        </h1>
      </div>

      <KbArticleEditor initial={draft ?? undefined} />
    </div>
  );
}

export default function NewKbPage({
  searchParams,
}: {
  searchParams: Promise<{ fromCase?: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <NewKbContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
