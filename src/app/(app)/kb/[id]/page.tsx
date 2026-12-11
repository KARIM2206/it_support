import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import type { TranslationKey } from "@/i18n/dictionaries";
import { getKbArticleDetail } from "@/server/kb/queries";
import { Card } from "@/components/ui/primitives";
import { SafeMarkdown } from "@/components/kb/SafeMarkdown";
import {
  formatIssueTypeLabel,
  PriorityBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import { TableSkeleton } from "@/components/shared/feedback";
import { formatCairoDateTime, formatTicketNumber } from "@/lib/utils";

async function KbDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [user, { id }, { t }] = await Promise.all([
    requireUser(),
    paramsPromise,
    getServerI18n(),
  ]);
  const detail = await getKbArticleDetail(user, id);
  if (!detail) notFound();

  const { article, commands, relatedTickets, relatedCases, canWrite } = detail;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/kb"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {t("kb.back")}
        </Link>

        {canWrite ? (
          <Link
            href={`/kb/${article.id}/edit`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <Pencil className="h-3.5 w-3.5" />
            {t("kb.editButton")}
          </Link>
        ) : null}
      </div>

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded bg-blue-50 px-2.5 py-0.5 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            {t(`category.${article.category}` as TranslationKey)}
          </span>
          <span className="rounded bg-zinc-100 px-2.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
            {formatIssueTypeLabel(article.issueType)}
          </span>
        </div>

        <h1 dir="auto" className="text-xl font-semibold tracking-tight">
          {article.title}
        </h1>

        <p className="text-xs text-zinc-500">
          Author: {article.createdBy.name} · Updated{" "}
          {formatCairoDateTime(article.updatedAt)}
          {article.sourceCase ? (
            <>
              {" · Derived from "}
              <Link
                href={`/troubleshooting/${article.sourceCase.id}`}
                className="text-blue-600 hover:underline dark:text-blue-400"
              >
                Case (
                {formatTicketNumber(
                  article.sourceCase.ticket.kind,
                  article.sourceCase.ticket.id
                )}
                )
              </Link>
            </>
          ) : null}
        </p>

        <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-3 dark:border-zinc-800">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {t("kb.problem")}
            </h2>
            <p dir="auto" className="mt-1 text-sm whitespace-pre-wrap">
              {article.problem}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {t("kb.symptoms")}
            </h2>
            <p dir="auto" className="mt-1 text-sm whitespace-pre-wrap">
              {article.symptoms}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {t("kb.possibleCauses")}
            </h2>
            <p dir="auto" className="mt-1 text-sm whitespace-pre-wrap">
              {article.possibleCauses}
            </p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-sm font-semibold">{t("kb.diagnosticSteps")}</h2>
        <SafeMarkdown content={article.diagnosticSteps} />
      </Card>

      {commands.length > 0 ? (
        <Card className="overflow-hidden">
          <div className="border-b border-zinc-200 bg-zinc-50 px-5 py-3 dark:border-zinc-800 dark:bg-zinc-800/50">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-600 uppercase dark:text-zinc-300">
              {t("kb.commandsRef")}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th className="px-5 py-2.5">Shell</th>
                  <th className="px-5 py-2.5">Command</th>
                  <th className="px-5 py-2.5">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {commands.map((cmd, idx) => (
                  <tr key={idx}>
                    <td className="px-5 py-2.5 font-mono font-semibold">
                      {cmd.shell}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-emerald-700 dark:text-emerald-300">
                      {cmd.command}
                    </td>
                    <td className="px-5 py-2.5 text-zinc-600 dark:text-zinc-300">
                      {cmd.purpose}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <Card className="space-y-4 p-6">
        <h2 className="text-sm font-semibold">{t("kb.solution")}</h2>
        <SafeMarkdown content={article.solution} />

        {article.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
            {article.tags.map((tag) => (
              <Link
                key={tag}
                href={`/kb?q=${encodeURIComponent(tag)}`}
                className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-xs text-zinc-600 hover:bg-blue-50 hover:text-blue-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                #{tag}
              </Link>
            ))}
          </div>
        ) : null}
      </Card>

      {relatedTickets.length > 0 || relatedCases.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="p-5">
            <h2 className="text-sm font-semibold">
              {t("kb.relatedTickets")} ({relatedTickets.length})
            </h2>
            {relatedTickets.length === 0 ? (
              <p className="mt-2 text-xs text-zinc-500">None linked yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {relatedTickets.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <Link
                      href={`/tickets/${t.id}`}
                      className="truncate font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {formatTicketNumber(t.kind, t.id)} · {t.title}
                    </Link>
                    <div className="flex shrink-0 items-center gap-1">
                      <StatusBadge status={t.status} />
                      <PriorityBadge priority={t.priority} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {relatedCases.length > 0 ? (
            <Card className="p-5">
              <h2 className="text-sm font-semibold">
                {t("kb.relatedCases")} ({relatedCases.length})
              </h2>
              <ul className="mt-3 space-y-2 text-xs">
                {relatedCases.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/troubleshooting/${c.id}`}
                      className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      [{formatIssueTypeLabel(c.issueType)}] {c.reportedIssue}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function KbDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <KbDetailContent paramsPromise={params} />
    </Suspense>
  );
}
