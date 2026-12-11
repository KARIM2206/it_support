"use client";

import Link from "next/link";
import type { SlaState } from "@/domain/sla";
import { Card } from "@/components/ui/primitives";
import { StaggerItem, StaggerList } from "@/components/motion/StaggerList";
import { useI18n } from "@/i18n/I18nProvider";
import type { TranslationKey } from "@/i18n/dictionaries";
import {
  KindBadge,
  PriorityBadge,
  SlaBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import {
  formatCairoDateTime,
  formatRelativeTime,
  formatTicketNumber,
} from "@/lib/utils";

export interface TicketListRow {
  id: number;
  title: string;
  kind: "INCIDENT" | "REQUEST";
  requestType: string | null;
  category: string;
  priority: string;
  status: string;
  channel: string;
  createdAt: Date | string;
  dueAt: Date | string;
  slaState: SlaState;
  requester: { id: string; name: string };
  technician: { id: string; name: string } | null;
  asset: { id: string; assetTag: string; name: string } | null;
}

export function TicketListView({
  items,
  page,
}: {
  items: TicketListRow[];
  page: number;
}) {
  const animateStagger = page === 1;
  const { t } = useI18n();

  return (
    <StaggerList className="space-y-3">
      {/* Desktop Table */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">{t("tickets.colTicket")}</th>
                <th className="px-4 py-3">{t("tickets.colSubject")}</th>
                <th className="px-4 py-3">{t("tickets.colCategory")}</th>
                <th className="px-4 py-3">{t("tickets.colPriority")}</th>
                <th className="px-4 py-3">{t("tickets.colStatus")}</th>
                <th className="px-4 py-3">{t("tickets.colSla")}</th>
                <th className="px-4 py-3">{t("tickets.colAssignee")}</th>
                <th className="px-4 py-3">{t("tickets.colDue")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {items.map((row) => {
                const number = formatTicketNumber(row.kind, row.id);
                const catKey = `category.${row.category}` as TranslationKey;
                return (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-blue-600 dark:text-blue-400">
                      <Link
                        href={`/tickets/${row.id}`}
                        className="hover:underline"
                      >
                        {number}
                      </Link>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <Link
                        href={`/tickets/${row.id}`}
                        dir="auto"
                        className="line-clamp-1 font-medium text-zinc-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                      >
                        {row.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                        <KindBadge
                          kind={row.kind}
                          requestType={row.requestType}
                        />
                        <span>· {row.requester.name}</span>
                        {row.asset ? (
                          <span className="font-mono text-[11px] text-zinc-400">
                            · {row.asset.assetTag}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                      {t(catKey)}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={row.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      <SlaBadge state={row.slaState} />
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-300">
                      {row.technician ? (
                        row.technician.name
                      ) : (
                        <span className="text-zinc-400 italic">
                          {t("common.unassigned")}
                        </span>
                      )}
                    </td>
                    <td
                      className="px-4 py-3 text-xs whitespace-nowrap text-zinc-500"
                      title={formatCairoDateTime(row.dueAt)}
                    >
                      {formatRelativeTime(row.dueAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile Cards */}
      <div className="space-y-2.5 md:hidden">
        {items.map((row, idx) => (
          <StaggerItem key={row.id} index={idx} animate={animateStagger}>
            <Link href={`/tickets/${row.id}`}>
              <Card className="p-4 transition-colors hover:border-blue-300 dark:hover:border-blue-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {formatTicketNumber(row.kind, row.id)}
                  </span>
                  <SlaBadge state={row.slaState} />
                </div>
                <p
                  dir="auto"
                  className="mt-1.5 font-medium text-zinc-900 dark:text-zinc-100"
                >
                  {row.title}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <KindBadge kind={row.kind} requestType={row.requestType} />
                  <StatusBadge status={row.status} />
                  <PriorityBadge priority={row.priority} />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-500">
                  <span>{row.requester.name}</span>
                  <span>
                    {row.technician
                      ? row.technician.name
                      : t("common.unassigned")}{" "}
                    · {t("common.due")} {formatRelativeTime(row.dueAt)}
                  </span>
                </div>
              </Card>
            </Link>
          </StaggerItem>
        ))}
      </div>
    </StaggerList>
  );
}
