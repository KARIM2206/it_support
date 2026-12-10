import { Suspense } from "react";
import Link from "next/link";
import { HardDrive, PlusCircle } from "lucide-react";
import { requireUser } from "@/lib/session";
import { listAssets } from "@/server/assets/queries";
import { Card } from "@/components/ui/primitives";
import {
  AssetStatusBadge,
  WarrantyBadge,
} from "@/components/assets/AssetBadges";
import { AssetFiltersBar } from "@/components/assets/AssetFiltersBar";
import {
  EmptyState,
  Pagination,
  TableSkeleton,
} from "@/components/shared/feedback";
import { formatCairoDate } from "@/lib/utils";

async function AssetsContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, rawParams] = await Promise.all([
    requireUser(),
    searchParamsPromise,
  ]);
  const data = await listAssets(user, rawParams);

  const buildPageHref = (nextPage: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(rawParams)) {
      const val = Array.isArray(v) ? v[0] : v;
      if (val) sp.set(k, val);
    }
    sp.set("page", String(nextPage));
    return `/assets?${sp.toString()}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {data.isStaff ? "IT Asset Inventory" : "My Assigned Devices"}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {data.totalItems} device{data.totalItems === 1 ? "" : "s"} found
          </p>
        </div>

        {data.canManage ? (
          <Link
            href="/assets/new"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Register Asset
          </Link>
        ) : null}
      </div>

      {data.isStaff ? (
        <AssetFiltersBar
          filters={data.filters}
          departments={data.departments}
        />
      ) : null}

      {data.items.length === 0 ? (
        <EmptyState
          icon={<HardDrive className="h-5 w-5" />}
          title="No assets found"
          description={
            data.isStaff
              ? "No devices match the active inventory filters."
              : "No corporate devices are currently assigned to your account."
          }
          actionLabel={data.isStaff ? "Clear Filters" : undefined}
          actionHref={data.isStaff ? "/assets" : undefined}
        />
      ) : (
        <>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/50">
                  <tr>
                    <th className="px-4 py-3">Tag</th>
                    <th className="px-4 py-3">Device</th>
                    <th className="px-4 py-3">Network</th>
                    <th className="px-4 py-3">Assigned / Dept</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Warranty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {data.items.map((a) => (
                    <tr
                      key={a.id}
                      className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-blue-600 dark:text-blue-400">
                        <Link
                          href={`/assets/${a.id}`}
                          className="hover:underline"
                        >
                          {a.assetTag}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/assets/${a.id}`}
                          className="font-medium text-zinc-900 hover:text-blue-600 dark:text-zinc-100"
                        >
                          {a.name}
                        </Link>
                        <p className="text-xs text-zinc-500">
                          {a.type}
                          {a.manufacturer || a.model
                            ? ` · ${[a.manufacturer, a.model].filter(Boolean).join(" ")}`
                            : ""}
                          {" · SN: "}
                          <span className="font-mono text-[11px]">
                            {a.serial}
                          </span>
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                        <div>{a.ipAddress ?? "—"}</div>
                        <div className="text-[11px] text-zinc-400">
                          {a.macAddress ?? ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-zinc-800 dark:text-zinc-200">
                          {a.assignedTo
                            ? a.assignedTo.name
                            : "Shared / Unassigned"}
                        </div>
                        <div className="text-zinc-500">
                          {a.department?.name ?? "—"}
                          {a.location ? ` · ${a.location}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <AssetStatusBadge status={a.status} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <WarrantyBadge state={a.warrantyState} />
                          <span className="text-[11px] text-zinc-400">
                            {formatCairoDate(a.warrantyEnd)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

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

export default function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} />}>
      <AssetsContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
