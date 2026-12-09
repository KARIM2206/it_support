import { requireRole } from "@/lib/session";
import { Card } from "@/components/ui/primitives";

export default async function DashboardPlaceholderPage() {
  await requireRole("TECHNICIAN", "ADMIN");
  return (
    <Card className="p-6">
      <h1 className="text-lg font-semibold">Operational Dashboard</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Dashboard metrics will be populated in Phase 4A.
      </p>
    </Card>
  );
}
