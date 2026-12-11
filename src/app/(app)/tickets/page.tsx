import { Suspense } from "react";
import Link from "next/link";
import { PlusCircle, Ticket as TicketIcon } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { listTickets } from "@/server/tickets/queries";
import { TicketFiltersBar } from "@/components/tickets/TicketFiltersBar";
import { TicketListView } from "@/components/tickets/TicketListView";
import {
  EmptyState,
  Pagination,
  TableSkeleton,
} from "@/components/shared/feedback";

async function TicketsContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, rawSearchParams, { t }] = await Promise.all([
    requireUser(),
    searchParamsPromise,
    getServerI18n(),
  ]);
  const data = await listTickets(user, rawSearchParams);
  const isStaff = user.role !== "USER";

  const buildPageHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(rawSearchParams)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (val) sp.set(k, val);
    }
    sp.set("page", String(nextPage));
    return `/tickets?${sp.toString()}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {isStaff ? t("tickets.queueTitle") : t("tickets.myTitle")}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {data.totalItems} {t("tickets.matchingCount")}
          </p>
        </div>

        <Link
          href="/tickets/new"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          {t("tickets.newButton")}
        </Link>
      </div>

      <TicketFiltersBar
        filters={data.filters}
        isStaff={isStaff}
        technicians={data.technicians}
      />

      {data.items.length === 0 ? (
        <EmptyState
          icon={<TicketIcon className="h-5 w-5" />}
          title={t("tickets.emptyTitle")}
          description={t("tickets.emptyDesc")}
          actionLabel={t("common.clearFilters")}
          actionHref="/tickets"
        />
      ) : (
        <>
          <TicketListView items={data.items} page={data.page} />
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.totalItems}
            buildHref={buildPageHref}
          />
        </>
      )}
    </div>
  );
}

export default function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} />}>
      <TicketsContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
