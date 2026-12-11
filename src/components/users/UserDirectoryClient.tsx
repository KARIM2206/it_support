"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { LockOpen, Search, UserPlus } from "lucide-react";
import {
  changeUserRoleAction,
  changeUserStatusAction,
  createUserAction,
} from "@/server/admin/actions";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Select,
} from "@/components/ui/primitives";
import { Modal } from "@/components/motion/Modal";
import { useToast } from "@/components/motion/Toaster";
import { useI18n } from "@/i18n/I18nProvider";
import { formatCairoDateTime } from "@/lib/utils";

export interface DirectoryUserRow {
  id: string;
  name: string;
  email: string;
  role: "USER" | "TECHNICIAN" | "ADMIN";
  status: "ACTIVE" | "LOCKED" | "DISABLED";
  jobTitle: string | null;
  failedLoginCount: number;
  lastLoginAt: Date | string | null;
  department: { id: string; name: string } | null;
  _count: { assignedAssets: number; requestedTickets: number };
}

export function UserDirectoryClient({
  users,
  departments,
  filters,
  currentUserId,
  isAdmin,
}: {
  users: DirectoryUserRow[];
  departments: Array<{ id: string; name: string }>;
  filters: {
    role?: string;
    status?: string;
    departmentId?: string;
    q?: string;
  };
  currentUserId: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();

  const [q, setQ] = useState(filters.q ?? "");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<"USER" | "TECHNICIAN" | "ADMIN">(
    "USER"
  );
  const [newDeptId, setNewDeptId] = useState("");
  const [newJobTitle, setNewJobTitle] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  const updateFilter = (patch: Record<string, string | undefined>) => {
    const sp = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  };

  const handleRoleChange = (
    userId: string,
    role: "USER" | "TECHNICIAN" | "ADMIN"
  ) => {
    startTransition(async () => {
      const res = await changeUserRoleAction({ userId, role });
      if (!res.ok) toast(res.error, "error");
      else toast("User role updated.", "success");
    });
  };

  const handleStatusChange = (
    userId: string,
    status: "ACTIVE" | "LOCKED" | "DISABLED"
  ) => {
    startTransition(async () => {
      const res = await changeUserStatusAction({ userId, status });
      if (!res.ok) toast(res.error, "error");
      else
        toast(
          status === "ACTIVE"
            ? "Account unlocked / enabled."
            : `Account marked ${status.toLowerCase()}.`,
          "success"
        );
    });
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    startTransition(async () => {
      const res = await createUserAction({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        departmentId: newDeptId,
        jobTitle: newJobTitle,
      });
      if (!res.ok) {
        setCreateError(res.error);
        toast(res.error, "error");
        return;
      }
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewJobTitle("");
      toast("Employee account provisioned.", "success");
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {t("users.title")}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t("users.subtitle")}
          </p>
        </div>

        {isAdmin ? (
          <Button type="button" onClick={() => setCreateOpen(true)}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {t("users.createButton")}
          </Button>
        ) : null}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilter({ q: q.trim() || undefined });
            }}
            className="flex gap-1.5 sm:col-span-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-2.5 top-2.5 h-4 w-4 text-zinc-400" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("users.searchPlaceholder")}
                aria-label={t("users.searchPlaceholder")}
                className="ps-8"
              />
            </div>
            <Button type="submit" variant="secondary" loading={isPending}>
              {t("common.search")}
            </Button>
          </form>

          <Select
            aria-label="Filter by role"
            value={filters.role ?? ""}
            onChange={(e) =>
              updateFilter({ role: e.target.value || undefined })
            }
          >
            <option value="">{t("users.allRoles")}</option>
            <option value="ADMIN">{t("role.ADMIN")}</option>
            <option value="TECHNICIAN">{t("role.TECHNICIAN")}</option>
            <option value="USER">{t("role.USER")}</option>
          </Select>

          <Select
            aria-label="Filter by account status"
            value={filters.status ?? ""}
            onChange={(e) =>
              updateFilter({ status: e.target.value || undefined })
            }
          >
            <option value="">{t("users.allStates")}</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="LOCKED">LOCKED</option>
            <option value="DISABLED">DISABLED</option>
          </Select>

          <Select
            aria-label="Filter by department"
            value={filters.departmentId ?? ""}
            onChange={(e) =>
              updateFilter({ departmentId: e.target.value || undefined })
            }
          >
            <option value="">{t("assets.allDepartments")}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 font-medium text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/50">
              <tr>
                <th className="px-4 py-3">{t("users.colEmployee")}</th>
                <th className="px-4 py-3">{t("users.colDeptTitle")}</th>
                <th className="px-4 py-3">{t("users.colRole")}</th>
                <th className="px-4 py-3">{t("users.colStatus")}</th>
                <th className="px-4 py-3">{t("users.colAssetsTickets")}</th>
                <th className="px-4 py-3">{t("users.colLastSignIn")}</th>
                <th className="px-4 py-3 text-end">{t("users.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                const statusBadge =
                  u.status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-800"
                    : u.status === "LOCKED"
                      ? "bg-red-50 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-800"
                      : "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700";

                const techCanUnlock =
                  !isAdmin &&
                  !isSelf &&
                  u.role === "USER" &&
                  u.status === "LOCKED";

                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {u.name} {isSelf ? "(You)" : ""}
                      </div>
                      <div className="text-zinc-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-800 dark:text-zinc-200">
                        {u.department?.name ?? "—"}
                      </div>
                      <div className="text-zinc-500">{u.jobTitle ?? "—"}</div>
                    </td>
                    <td className="px-4 py-3">
                      {isAdmin && !isSelf ? (
                        <Select
                          aria-label={`Change role for ${u.name}`}
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(
                              u.id,
                              e.target.value as "USER" | "TECHNICIAN" | "ADMIN"
                            )
                          }
                          disabled={isPending}
                          className="h-7 w-32 text-xs"
                        >
                          <option value="USER">USER</option>
                          <option value="TECHNICIAN">TECHNICIAN</option>
                          <option value="ADMIN">ADMIN</option>
                        </Select>
                      ) : (
                        <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold dark:bg-zinc-800">
                          {u.role}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusBadge}`}
                      >
                        {u.status}
                      </span>
                      {u.failedLoginCount > 0 ? (
                        <span className="ml-1.5 text-[11px] text-zinc-400">
                          ({u.failedLoginCount} fails)
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-600 dark:text-zinc-300">
                      {u._count.assignedAssets} dev ·{" "}
                      {u._count.requestedTickets} tkt
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-zinc-500">
                      {formatCairoDateTime(u.lastLoginAt)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      {techCanUnlock ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => handleStatusChange(u.id, "ACTIVE")}
                        >
                          <LockOpen className="h-3.5 w-3.5" />
                          {t("users.unlock")}
                        </Button>
                      ) : null}

                      {isAdmin && !isSelf ? (
                        <div className="inline-flex items-center gap-1.5">
                          {u.status === "LOCKED" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleStatusChange(u.id, "ACTIVE")}
                            >
                              <LockOpen className="h-3.5 w-3.5" />
                              {t("users.unlock")}
                            </Button>
                          ) : null}
                          {u.status === "DISABLED" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleStatusChange(u.id, "ACTIVE")}
                            >
                              {t("users.enable")}
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isPending}
                              onClick={() =>
                                handleStatusChange(u.id, "DISABLED")
                              }
                            >
                              {t("users.disable")}
                            </Button>
                          )}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Provision Employee / Staff Account"
        description="Creates an internal user account with hashed credentials (no public self-registration)."
      >
        <form onSubmit={handleCreateUser} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="new-user-name">Full Name</Label>
              <Input
                id="new-user-name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Salma Adel"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="new-user-email">Work Email</Label>
              <Input
                id="new-user-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="salma@example.com"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="new-user-role">Role</Label>
              <Select
                id="new-user-role"
                value={newRole}
                onChange={(e) =>
                  setNewRole(e.target.value as "USER" | "TECHNICIAN" | "ADMIN")
                }
                className="mt-1"
              >
                <option value="USER">Employee (USER)</option>
                <option value="TECHNICIAN">Technician</option>
                <option value="ADMIN">Administrator</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="new-user-dept">Department</Label>
              <Select
                id="new-user-dept"
                value={newDeptId}
                onChange={(e) => setNewDeptId(e.target.value)}
                className="mt-1"
              >
                <option value="">None</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="new-user-title">Job Title</Label>
              <Input
                id="new-user-title"
                value={newJobTitle}
                onChange={(e) => setNewJobTitle(e.target.value)}
                placeholder="Financial Analyst"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="new-user-pwd">Initial Password (min 8 chars)</Label>
            <Input
              id="new-user-pwd"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Temporary password..."
              className="mt-1"
            />
          </div>

          <FieldError message={createError} />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isPending}>
              Create Account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
