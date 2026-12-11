"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { Collapse } from "@/components/motion/Collapse";
import { useI18n } from "@/i18n/I18nProvider";
import { formatCairoDateTime } from "@/lib/utils";

export interface AuditLogRow {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  metadata: unknown;
  createdAt: Date | string;
  user: { id: string; name: string; email: string; role: string } | null;
}

function AuditMetadataCell({ metadata }: { metadata: unknown }) {
  const [open, setOpen] = useState(false);
  const formatted = JSON.stringify(metadata ?? {}, null, 2);
  const inline = JSON.stringify(metadata ?? {});

  if (inline === "{}") {
    return <span className="text-zinc-400">—</span>;
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 font-mono text-[11px] text-blue-600 hover:underline dark:text-blue-400"
      >
        {open ? (
          <>
            <ChevronUp className="h-3 w-3" /> Hide JSON
          </>
        ) : (
          <>
            <ChevronDown className="h-3 w-3" /> {inline.slice(0, 48)}
            {inline.length > 48 ? "..." : ""}
          </>
        )}
      </button>
      <Collapse open={open}>
        <pre className="mt-1.5 max-w-md overflow-x-auto rounded-lg bg-zinc-950 p-2.5 font-mono text-[11px] text-zinc-100">
          {formatted}
        </pre>
      </Collapse>
    </div>
  );
}

export function AuditLogViewer({
  logs,
  users,
  filters,
}: {
  logs: AuditLogRow[];
  users: Array<{ id: string; name: string; role: string }>;
  filters: { userId?: string; action?: string; entity?: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const [actionQuery, setActionQuery] = useState(filters.action ?? "");
  const [isPending, startTransition] = useTransition();

  const update = (patch: Record<string, string | undefined>) => {
    const sp = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    sp.delete("page");
    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update({ action: actionQuery.trim() || undefined });
            }}
            className="flex gap-1.5 sm:col-span-2"
          >
            <Input
              value={actionQuery}
              onChange={(e) => setActionQuery(e.target.value)}
              placeholder={t("auditAdmin.filterPlaceholder")}
              aria-label={t("auditAdmin.filterPlaceholder")}
            />
            <Button type="submit" variant="secondary" loading={isPending}>
              {t("common.filter")}
            </Button>
          </form>

          <Select
            aria-label="Filter by actor"
            value={filters.userId ?? ""}
            onChange={(e) => update({ userId: e.target.value || undefined })}
          >
            <option value="">{t("auditAdmin.allUsers")}</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role})
              </option>
            ))}
          </Select>

          <div className="flex gap-1.5">
            <Select
              aria-label="Filter by entity"
              value={filters.entity ?? ""}
              onChange={(e) => update({ entity: e.target.value || undefined })}
            >
              <option value="">{t("auditAdmin.allEntities")}</option>
              <option value="Ticket">Ticket</option>
              <option value="Asset">Asset</option>
              <option value="KbArticle">KbArticle</option>
              <option value="User">User</option>
              <option value="SlaPolicy">SlaPolicy</option>
              <option value="Auth">Auth</option>
            </Select>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setActionQuery("");
                router.push(pathname);
              }}
              title={t("common.resetFilters")}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-zinc-200 bg-zinc-50 font-medium text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/50">
              <tr>
                <th className="px-4 py-3">{t("auditAdmin.colTimestamp")}</th>
                <th className="px-4 py-3">{t("auditAdmin.colActor")}</th>
                <th className="px-4 py-3">{t("auditAdmin.colAction")}</th>
                <th className="px-4 py-3">{t("auditAdmin.colEntity")}</th>
                <th className="px-4 py-3">{t("auditAdmin.colMetadata")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {logs.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="px-4 py-3 whitespace-nowrap text-zinc-500">
                    {formatCairoDateTime(row.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    {row.user ? (
                      <div>
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {row.user.name}
                        </span>
                        <span className="ml-1.5 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          {row.user.role}
                        </span>
                      </div>
                    ) : (
                      <span className="text-zinc-400 italic">
                        System / Anonymous
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                    {row.action}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-600 dark:text-zinc-300">
                    {row.entity} #{row.entityId}
                  </td>
                  <td className="px-4 py-3">
                    <AuditMetadataCell metadata={row.metadata} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
