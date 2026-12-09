import { requireUser } from "@/lib/session";
import { Card } from "@/components/ui/primitives";

export default async function TicketsPlaceholderPage() {
  await requireUser();
  return (
    <Card className="p-6">
      <h1 className="text-lg font-semibold">Support Tickets</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Tickets list will be populated in Phase 2A.
      </p>
    </Card>
  );
}
