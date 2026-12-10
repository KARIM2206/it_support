import Link from "next/link";
import { Card } from "@/components/ui/primitives";

export default function GlobalNotFound() {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center p-6">
      <Card className="max-w-md p-8 text-center">
        <p className="font-mono text-xs font-semibold text-blue-600">404</p>
        <h1 className="mt-1 text-lg font-semibold">Page Not Found</h1>
        <p className="mt-1.5 text-xs text-zinc-500">
          The page or resource you requested does not exist or is restricted.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex h-9 items-center rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
        >
          Back to Service Desk
        </Link>
      </Card>
    </main>
  );
}
