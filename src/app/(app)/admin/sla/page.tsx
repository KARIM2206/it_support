import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { getSlaPolicies } from "@/server/admin/queries";
import { SlaPolicyEditor } from "@/components/admin/SlaPolicyEditor";
import { TableSkeleton } from "@/components/shared/feedback";

async function SlaAdminContent() {
  await requireRole("ADMIN");
  const policies = await getSlaPolicies();

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          SLA Policy Configuration
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Configure first-response and resolution targets per priority tier
          (24/7 calendar minutes).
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
