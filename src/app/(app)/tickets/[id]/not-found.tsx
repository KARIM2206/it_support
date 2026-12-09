import Link from "next/link";
import { Card } from "@/components/ui/primitives";

export default function TicketNotFound() {
  return (
    <Card className="p-10 text-center">
      <h1 className="text-lg font-semibold">Ticket Not Found</h1>
      <p className="mt-1 text-xs text-zinc-500">
        This support ticket does not exist or you do not have permission to view
        it.
      </p>
      <Link
        href="/tickets"
        className="mt-4 inline-flex h-8 items-center rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
      >
        Return to Tickets
      </Link>
    </Card>
  );
}
