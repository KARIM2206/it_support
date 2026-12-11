import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { can } from "@/domain/permissions";
import { requireUser } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { getAssetDetail } from "@/server/assets/queries";
import { Card } from "@/components/ui/primitives";
import {
  AssetStatusBadge,
  WarrantyBadge,
} from "@/components/assets/AssetBadges";
import { AssetDetailActions } from "@/components/assets/AssetDetailActions";
import {
  PriorityBadge,
  SlaBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import { TableSkeleton } from "@/components/shared/feedback";
import {
  formatCairoDate,
  formatCairoDateTime,
  formatTicketNumber,
} from "@/lib/utils";

async function AssetDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [user, { id }, { t }] = await Promise.all([
    requireUser(),
    paramsPromise,
    getServerI18n(),
  ]);
  const detail = await getAssetDetail(user, id);
  if (!detail) notFound();

  const { asset, warrantyState, tickets, changeHistory } = detail;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/assets"
            className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            {t("assets.back")}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
              {asset.assetTag}
            </span>
            <AssetStatusBadge status={asset.status} />
            <WarrantyBadge state={warrantyState} />
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">
            {asset.name}
          </h1>
        </div>

        <AssetDetailActions
          assetId={asset.id}
          status={asset.status}
          linkedTicketCount={tickets.length}
          canSetMaintenance={can(user, "asset.setMaintenance")}
          canManage={can(user, "asset.manage")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="space-y-2 p-4 text-xs">
          <h2 className="font-semibold tracking-wider text-zinc-500 uppercase">
            {t("assets.hardwareOs")}
          </h2>
          <p>
            <span className="text-zinc-500">Type:</span> {asset.type}
          </p>
          <p>
            <span className="text-zinc-500">Make / Model:</span>{" "}
            {[asset.manufacturer, asset.model].filter(Boolean).join(" ") || "—"}
          </p>
          <p>
            <span className="text-zinc-500">Serial:</span>{" "}
            <span className="font-mono">{asset.serial}</span>
          </p>
          {asset.osName ? (
            <p>
              <span className="text-zinc-500">OS:</span> {asset.osName}{" "}
              {asset.osVersion ?? ""}
            </p>
          ) : null}
          {asset.cpu ? (
            <p>
              <span className="text-zinc-500">CPU:</span> {asset.cpu}
            </p>
          ) : null}
          {asset.ramGb || asset.storageGb ? (
            <p>
              <span className="text-zinc-500">Memory / Storage:</span>{" "}
              {asset.ramGb ? `${asset.ramGb} GB RAM` : "—"} /{" "}
              {asset.storageGb ? `${asset.storageGb} GB SSD` : "—"}
            </p>
          ) : null}
        </Card>

        <Card className="space-y-2 p-4 text-xs">
          <h2 className="font-semibold tracking-wider text-zinc-500 uppercase">
            {t("assets.networkLocation")}
          </h2>
          <p>
            <span className="text-zinc-500">IPv4 Address:</span>{" "}
            <span className="font-mono">
              {asset.ipAddress ?? "DHCP / None"}
            </span>
          </p>
          <p>
            <span className="text-zinc-500">MAC Address:</span>{" "}
            <span className="font-mono">{asset.macAddress ?? "—"}</span>
          </p>
          <p>
            <span className="text-zinc-500">Department:</span>{" "}
            {asset.department?.name ?? "—"}
          </p>
          <p>
            <span className="text-zinc-500">Location:</span>{" "}
            {asset.location ?? "—"}
          </p>
        </Card>

        <Card className="space-y-2 p-4 text-xs">
          <h2 className="font-semibold tracking-wider text-zinc-500 uppercase">
            {t("assets.assignmentLifecycle")}
          </h2>
          <p>
            <span className="text-zinc-500">Assigned to:</span>{" "}
            {asset.assignedTo
              ? `${asset.assignedTo.name} (${asset.assignedTo.email})`
              : t("assets.sharedUnassigned")}
          </p>
          <p>
            <span className="text-zinc-500">Purchase Date:</span>{" "}
            {formatCairoDate(asset.purchaseDate)}
          </p>
          <p>
            <span className="text-zinc-500">Warranty Ends:</span>{" "}
            {formatCairoDate(asset.warrantyEnd)}
          </p>
        </Card>
      </div>

      {/* Linked Ticket History */}
      <Card className="p-5">
        <h2 className="text-sm font-semibold">
          {t("assets.ticketHistory")} ({tickets.length})
        </h2>
        {tickets.length === 0 ? (
          <p className="mt-2 text-xs text-zinc-500">
            No support tickets have been recorded against this asset.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
            {tickets.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <Link
                    href={`/tickets/${t.id}`}
                    className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {formatTicketNumber(t.kind, t.id)}
                  </Link>{" "}
                  <span
                    dir="auto"
                    className="font-medium text-zinc-900 dark:text-zinc-100"
                  >
                    {t.title}
                  </span>
                  <p className="text-zinc-500">
                    Requester: {t.requester.name} ·{" "}
                    {formatCairoDateTime(t.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={t.status} />
                  <PriorityBadge priority={t.priority} />
                  <SlaBadge state={t.slaState} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {changeHistory.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-sm font-semibold">{t("assets.auditTrail")}</h2>
          <ul className="mt-3 space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
            {changeHistory.map((h) => (
              <li key={h.id}>
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {h.user?.name ?? "System"}
                </strong>{" "}
                · {h.action} · {formatCairoDateTime(h.createdAt)}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

export default function AssetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <AssetDetailContent paramsPromise={params} />
    </Suspense>
  );
}
