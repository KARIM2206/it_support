import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookPlus, ExternalLink } from "lucide-react";
import { requireRole } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { getTroubleshootingCaseDetail } from "@/server/troubleshooting/queries";
import { Card } from "@/components/ui/primitives";
import {
  formatIssueTypeLabel,
  PriorityBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import { TableSkeleton } from "@/components/shared/feedback";
import { formatCairoDateTime, formatTicketNumber } from "@/lib/utils";

async function CaseReportContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [user, { id }, { t }] = await Promise.all([
    requireRole("TECHNICIAN", "ADMIN"),
    paramsPromise,
    getServerI18n(),
  ]);

  const c = await getTroubleshootingCaseDetail(user, id);
  if (!c) notFound();

  const ticketNumber = formatTicketNumber(c.ticket.kind, c.ticket.id);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/troubleshooting"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {t("ts.back")}
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href={`/tickets/${c.ticket.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {t("ts.openTicket")} {ticketNumber}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          {c.solvedAt ? (
            <Link
              href={`/kb/new?fromCase=${c.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
            >
              <BookPlus className="h-3.5 w-3.5" />
              {t("ts.createKb")}
            </Link>
          ) : null}
        </div>
      </div>

      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {formatIssueTypeLabel(c.issueType)}
          </span>
          <StatusBadge status={c.ticket.status} />
          <PriorityBadge priority={c.ticket.priority} />
          {c.solvedAt ? (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              {t("ts.solved")} · {formatCairoDateTime(c.solvedAt)}
            </span>
          ) : null}
        </div>

        <h1 dir="auto" className="text-xl font-semibold tracking-tight">
          {c.reportedIssue}
        </h1>

        <div className="flex flex-wrap gap-4 text-xs text-zinc-500">
          <span>Lead Technician: {c.technician.name}</span>
          <span>Ticket: {ticketNumber}</span>
          {c.ticket.asset ? (
            <span>
              Asset: {c.ticket.asset.assetTag} ({c.ticket.asset.name}
              {c.ticket.asset.ipAddress ? ` · ${c.ticket.asset.ipAddress}` : ""}
              )
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2 dark:border-zinc-800">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {t("ts.symptoms")}
            </h2>
            <p dir="auto" className="mt-1 text-sm whitespace-pre-wrap">
              {c.symptoms}
            </p>
          </div>
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {t("ts.rootCause")}
            </h2>
            <p dir="auto" className="mt-1 text-sm whitespace-pre-wrap">
              {c.rootCause ?? "Investigation in progress."}
            </p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-sm font-semibold">
          {t("ts.steps")} ({c.steps.length})
        </h2>
        <ol className="space-y-4">
          {c.steps.map((s) => (
            <li
              key={s.id}
              className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                    {s.order}
                  </span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {s.action}
                  </span>
                  <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-zinc-700">
                    {s.result}
                  </span>
                </div>
                <span className="text-zinc-500">
                  {s.author.name} · {formatCairoDateTime(s.performedAt)}
                </span>
              </div>
              {s.command ? (
                <div className="mt-2 rounded bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-emerald-300">
                  [{s.shell}] &gt; {s.command}
                </div>
              ) : null}
              {s.output ? (
                <pre className="mt-2 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs leading-relaxed text-zinc-100">
                  {s.output}
                </pre>
              ) : null}
              <p
                dir="auto"
                className="mt-2 text-xs text-zinc-700 dark:text-zinc-300"
              >
                <strong>Finding:</strong> {s.finding}
              </p>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="space-y-3 p-6">
        <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          {t("ts.solution")}
        </h2>
        <p dir="auto" className="text-sm leading-relaxed whitespace-pre-wrap">
          {c.solution ?? "Pending final remediation."}
        </p>

        {c.derivedArticles.length > 0 ? (
          <div className="border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800">
            <span className="font-medium text-zinc-500">
              Derived KB articles:{" "}
            </span>
            {c.derivedArticles.map((a) => (
              <Link
                key={a.id}
                href={`/kb/${a.id}`}
                className="mr-3 text-blue-600 hover:underline dark:text-blue-400"
              >
                {a.title}
              </Link>
            ))}
          </div>
        ) : null}
      </Card>
    </div>
  );
}

export default function TroubleshootingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <CaseReportContent paramsPromise={params} />
    </Suspense>
  );
}
