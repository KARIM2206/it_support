import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { listAuditLogs } from "@/server/admin/queries";
import { AuditLogViewer } from "@/components/admin/AuditLogViewer";
import { Pagination, TableSkeleton } from "@/components/shared/feedback";

async function AuditLogContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [, rawParams, { t }] = await Promise.all([
    requireRole("ADMIN"),
    searchParamsPromise,
    getServerI18n(),
  ]);
  const data = await listAuditLogs(rawParams);

  const buildPageHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(rawParams)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (val) sp.set(k, val);
    }
    sp.set("page", String(nextPage));
    return `/admin/audit?${sp.toString()}`;
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {t("auditAdmin.title")}
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {t("auditAdmin.subtitle")} ({data.totalItems})
        </p>
      </div>

      <AuditLogViewer
        logs={data.logs}
        users={data.users}
        filters={data.filters}
      />

      <Pagination
        page={data.page}
        totalPages={data.totalPages}
        totalItems={data.totalItems}
        buildHref={buildPageHref}
      />
    </div>
  );
}

export default function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} />}>
      <AuditLogContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
