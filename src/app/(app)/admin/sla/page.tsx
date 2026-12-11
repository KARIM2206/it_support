import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { getSlaPolicies } from "@/server/admin/queries";
import { SlaPolicyEditor } from "@/components/admin/SlaPolicyEditor";
import { TableSkeleton } from "@/components/shared/feedback";

async function SlaAdminContent() {
  const [, { t }, policies] = await Promise.all([
    requireRole("ADMIN"),
    getServerI18n(),
    getSlaPolicies(),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {t("slaAdmin.title")}
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {t("slaAdmin.subtitle")}
        </p>
      </div>

      <SlaPolicyEditor policies={policies} />
    </div>
  );
}

export default function AdminSlaPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={4} />}>
      <SlaAdminContent />
    </Suspense>
  );
}
