import { Suspense } from "react";
import Link from "next/link";
import { Terminal } from "lucide-react";
import { requireRole } from "@/lib/session";
import { listTroubleshootingCases } from "@/server/troubleshooting/queries";
import { Card } from "@/components/ui/primitives";
import {
  formatIssueTypeLabel,
  PriorityBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import { EmptyState, TableSkeleton } from "@/components/shared/feedback";
import { StaggerItem, StaggerList } from "@/components/motion/StaggerList";
import { formatCairoDateTime, formatTicketNumber } from "@/lib/utils";
import { TroubleshootingFiltersBar } from "@/components/troubleshooting/TroubleshootingFiltersBar";

async function TroubleshootingListContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, rawSearchParams] = await Promise.all([
    requireRole("TECHNICIAN", "ADMIN"),
    searchParamsPromise,
  ]);

  const data = await listTroubleshootingCases(user, rawSearchParams);
  if (!data) return null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Troubleshooting Cases &amp; Diagnostic Evidence
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Structured technical investigations linked to support tickets
          (symptoms, CMD/PowerShell evidence, root cause, and remediation).
        </p>
      </div>

      <TroubleshootingFiltersBar
        filters={data.filters}
        technicians={data.technicians}
      />

      {data.cases.length === 0 ? (
        <EmptyState
          icon={<Terminal className="h-5 w-5" />}
          title="No troubleshooting cases found"
          description="Open a ticket and click 'Start Troubleshooting' to document a technical investigation."
          actionLabel="View Tickets"
          actionHref="/tickets"
        />
      ) : (
        <StaggerList className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.cases.map((c, idx) => (
            <StaggerItem key={c.id} index={idx}>
              <Link href={`/troubleshooting/${c.id}`}>
                <Card className="h-full space-y-2.5 p-4 transition-colors hover:border-indigo-400 dark:hover:border-indigo-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {formatTicketNumber(c.ticket.kind, c.ticket.id)}
                      </span>
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {formatIssueTypeLabel(c.issueType)}
                      </span>
                    </div>
                    {c.solvedAt ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                        Solved
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                        Investigating
                      </span>
                    )}
                  </div>

                  <h2
                    dir="auto"
                    className="line-clamp-1 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                  >
                    {c.reportedIssue}
                  </h2>

                  <p
                    dir="auto"
                    className="line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400"
                  >
                    {c.rootCause
                      ? `Root cause: ${c.rootCause}`
                      : `Symptoms: ${c.symptoms}`}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 text-[11px] text-zinc-500 dark:border-zinc-800">
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={c.ticket.status} />
                      <PriorityBadge priority={c.ticket.priority} />
                    </div>
                    <span>
                      {c._count.steps} step{c._count.steps === 1 ? "" : "s"} ·{" "}
                      {c.technician.name} · {formatCairoDateTime(c.updatedAt)}
                    </span>
                  </div>
                </Card>
              </Link>
            </StaggerItem>
          ))}
        </StaggerList>
      )}
    </div>
  );
}

export default function TroubleshootingListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <TroubleshootingListContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
