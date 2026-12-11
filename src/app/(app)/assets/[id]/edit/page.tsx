import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { getAssetDetail, getAssetFormOptions } from "@/server/assets/queries";
import { AssetForm } from "@/components/assets/AssetForm";
import { TableSkeleton } from "@/components/shared/feedback";

function toDateInput(d: Date | null): string | null {
  if (!d) return null;
  return d.toISOString().slice(0, 10);
}

async function EditAssetContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [user, { id }, { t }] = await Promise.all([
    requireRole("ADMIN"),
    paramsPromise,
    getServerI18n(),
  ]);
  const [detail, options] = await Promise.all([
    getAssetDetail(user, id),
    getAssetFormOptions(),
  ]);
  if (!detail) notFound();

  const a = detail.asset;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link
          href={`/assets/${a.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {a.assetTag}
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">
          {t("assets.editTitle")} · {a.assetTag}
        </h1>
      </div>

      <AssetForm
        initial={{
          id: a.id,
          assetTag: a.assetTag,
          name: a.name,
          type: a.type,
          manufacturer: a.manufacturer,
          model: a.model,
          serial: a.serial,
          osName: a.osName,
          osVersion: a.osVersion,
          cpu: a.cpu,
          ramGb: a.ramGb,
          storageGb: a.storageGb,
          ipAddress: a.ipAddress,
          macAddress: a.macAddress,
          assignedToId: a.assignedToId,
          departmentId: a.departmentId,
          location: a.location,
          purchaseDate: toDateInput(a.purchaseDate),
          warrantyEnd: toDateInput(a.warrantyEnd),
          status: a.status,
        }}
        departments={options.departments}
        users={options.users}
      />
    </div>
  );
}

export default function EditAssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <EditAssetContent paramsPromise={params} />
    </Suspense>
  );
}
