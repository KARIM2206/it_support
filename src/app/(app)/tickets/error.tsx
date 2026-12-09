"use client";

import { Button, Card } from "@/components/ui/primitives";

export default function TicketsError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <Card className="p-8 text-center">
      <h2 className="text-base font-semibold">Unable to load tickets</h2>
      <p className="mt-1 text-xs text-zinc-500">
        A temporary connection issue occurred while loading the ticket queue.
      </p>
      <Button type="button" size="sm" onClick={reset} className="mt-4">
        Retry
      </Button>
    </Card>
  );
}
