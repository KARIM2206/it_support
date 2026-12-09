import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getTicketFormOptions } from "@/server/tickets/queries";
import { TicketCreateForm } from "@/components/tickets/TicketCreateForm";
import { TableSkeleton } from "@/components/shared/feedback";

async function NewTicketContent() {
  const user = await requireUser();
  const options = await getTicketFormOptions(user);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Tickets
        </Link>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">
          Open a Support Ticket
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Report a broken system (Incident) or request access, software, or
          equipment (Service Request). SLA deadlines are computed automatically.
        </p>
      </div>

      <TicketCreateForm
        assets={options.assets}
        employees={options.employees}
        canCreateOnBehalf={options.canCreateOnBehalf}
        currentUserId={user.id}
      />
    </div>
  );
}

export default function NewTicketPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={5} />}>
      <NewTicketContent />
    </Suspense>
  );
}
