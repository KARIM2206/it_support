import { Suspense } from "react";
import Link from "next/link";
import { BookOpen, PlusCircle } from "lucide-react";
import { can } from "@/domain/permissions";
import { requireUser } from "@/lib/session";
import { listKbArticles } from "@/server/kb/queries";
import { Card } from "@/components/ui/primitives";
import { KbFiltersBar } from "@/components/kb/KbFiltersBar";
import { formatIssueTypeLabel } from "@/components/tickets/badges";
import { StaggerItem, StaggerList } from "@/components/motion/StaggerList";
import { EmptyState, TableSkeleton } from "@/components/shared/feedback";
import { formatCairoDate } from "@/lib/utils";

async function KbListContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, rawParams] = await Promise.all([
    requireUser(),
    searchParamsPromise,
  ]);
  const { articles, filters } = await listKbArticles(rawParams);
  const canWrite = can(user, "kb.write");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Troubleshooting Knowledge Base
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {articles.length} structured technical playbooks (symptoms,
            diagnostic commands, root causes, and step-by-step fixes)
          </p>
        </div>

        {canWrite ? (
          <Link
            href="/kb/new"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            New Playbook
          </Link>
        ) : null}
      </div>

      <KbFiltersBar filters={filters} />

      {articles.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No playbooks match your search"
          description="Try searching by symptom, IP (169.254), command (nslookup), or clear filters."
          actionLabel="Clear Filters"
          actionHref="/kb"
        />
      ) : (
        <StaggerList className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {articles.map((art, idx) => (
            <StaggerItem key={art.id} index={idx}>
              <Link href={`/kb/${art.id}`}>
                <Card className="flex h-full flex-col justify-between space-y-3 p-5 transition-colors hover:border-blue-400 dark:hover:border-blue-700">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {art.category}
                      </span>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {formatIssueTypeLabel(art.issueType)}
                      </span>
                    </div>

                    <h2
                      dir="auto"
                      className="text-sm font-semibold text-zinc-950 dark:text-zinc-50"
                    >
                      {art.title}
                    </h2>

                    <p
                      dir="auto"
                      className="line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400"
                    >
                      {art.symptoms}
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    {art.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {art.tags.slice(0, 5).map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between border-t border-zinc-100 pt-2 text-[11px] text-zinc-400 dark:border-zinc-800">
                      <span>By {art.createdBy.name}</span>
                      <span>
                        {art._count.ticketLinks} linked ticket
                        {art._count.ticketLinks === 1 ? "" : "s"} ·{" "}
                        {formatCairoDate(art.updatedAt)}
                      </span>
                    </div>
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

export default function KbListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <KbListContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
