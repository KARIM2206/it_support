import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/session";
import { getAssetFormOptions } from "@/server/assets/queries";
import { AssetForm } from "@/components/assets/AssetForm";
import { TableSkeleton } from "@/components/shared/feedback";

async function NewAssetContent() {
  await requireRole("ADMIN");
  const options = await getAssetFormOptions();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <Link
          href="/assets"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Assets
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">
          Register New IT Asset
        </h1>
      </div>

      <AssetForm
        departments={options.departments}
        users={options.users}
      />
    </div>
  );
}

export default function NewAssetPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <NewAssetContent />
    </Suspense>
  );
}
