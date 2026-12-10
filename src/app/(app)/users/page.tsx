import { Suspense } from "react";
import { requireRole } from "@/lib/session";
import { listUserDirectory } from "@/server/admin/queries";
import { UserDirectoryClient } from "@/components/users/UserDirectoryClient";
import { TableSkeleton } from "@/components/shared/feedback";

async function UsersPageContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, rawParams] = await Promise.all([
    requireRole("TECHNICIAN", "ADMIN"),
    searchParamsPromise,
  ]);
  const data = await listUserDirectory(rawParams);

  return (
    <UserDirectoryClient
      users={data.users}
      departments={data.departments}
      filters={data.filters}
      currentUserId={user.id}
      isAdmin={user.role === "ADMIN"}
    />
  );
}

export default function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={7} />}>
      <UsersPageContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
