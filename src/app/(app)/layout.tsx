import { Suspense, type ReactNode } from "react";
import { getServerLocale } from "@/i18n/server";
import { I18nProvider } from "@/i18n/I18nProvider";
import { requireUser } from "@/lib/session";
import { AppShell } from "@/components/layout/AppShell";
import { Skeleton } from "@/components/ui/primitives";

async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const [user, locale] = await Promise.all([requireUser(), getServerLocale()]);
  return (
    <I18nProvider initialLocale={locale}>
      <AppShell user={user}>{children}</AppShell>
    </I18nProvider>
  );
}

function ShellFallback() {
  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="hidden w-60 border-e border-zinc-200 bg-white p-4 lg:block dark:border-zinc-800 dark:bg-zinc-900">
        <Skeleton className="h-6 w-36" />
        <div className="mt-6 space-y-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
      </div>
      <div className="flex-1 p-6 lg:p-8">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="mt-4 h-64 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AuthenticatedLayout>{children}</AuthenticatedLayout>
    </Suspense>
  );
}
