"use client";

import { Button, Card } from "@/components/ui/primitives";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center p-6">
      <Card className="max-w-md p-8 text-center">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-1.5 text-xs text-zinc-500">
          The request could not be completed right now. No internal details were
          exposed.
        </p>
        <Button type="button" size="sm" onClick={reset} className="mt-5">
          Try Again
        </Button>
      </Card>
    </main>
  );
}
