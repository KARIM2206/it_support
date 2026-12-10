import Link from "next/link";
import type { ReactNode } from "react";
import { Button, Card, Skeleton } from "@/components/ui/primitives";

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  icon?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center p-10 text-center">
      {icon ? (
        <div className="mb-3 rounded-full bg-zinc-100 p-3 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
          {icon}
        </div>
      ) : null}
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-xs text-zinc-500 dark:text-zinc-400">
        {description}
      </p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-4 inline-flex h-8 items-center rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700"
        >
          {actionLabel}
        </Link>
      ) : null}
    </Card>
  );
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  buildHref,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  buildHref: (nextPage: number) => string;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs text-zinc-600 dark:text-zinc-400"
    >
      <span>
        Page{" "}
        <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
          {page}
        </strong>{" "}
        of{" "}
        <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
          {totalPages}
        </strong>{" "}
        ({totalItems} items)
      </span>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link href={buildHref(page - 1)}>
            <Button variant="outline" size="sm" type="button">
              Previous
            </Button>
          </Link>
        ) : (
          <Button variant="outline" size="sm" type="button" disabled>
            Previous
          </Button>
        )}
        {page < totalPages ? (
          <Link href={buildHref(page + 1)}>
            <Button variant="outline" size="sm" type="button">
              Next
            </Button>
          </Link>
        ) : (
          <Button variant="outline" size="sm" type="button" disabled>
            Next
          </Button>
        )}
      </div>
    </nav>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Card className="divide-y divide-zinc-200 overflow-hidden dark:divide-zinc-800">
      <div className="bg-zinc-50 px-4 py-3 dark:bg-zinc-800/40">
        <Skeleton className="h-4 w-48" />
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 px-4 py-3.5"
        >
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-3 w-36" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </Card>
  );
}
