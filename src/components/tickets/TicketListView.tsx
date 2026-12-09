"use client";

import Link from "next/link";
import type { SlaState } from "@/domain/sla";
import { Card } from "@/components/ui/primitives";
import { StaggerItem, StaggerList } from "@/components/motion/StaggerList";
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

  return (
    <StaggerList className="space-y-3">
      {/* Desktop Table */}
      <Card className="hidden overflow-hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/50 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">SLA</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {items.map((t) => {
                const number = formatTicketNumber(t.kind, t.id);
                return (
                  <tr
                    key={t.id}
                    className="transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-blue-600 dark:text-blue-400">
                      <Link href={`/tickets/${t.id}`} className="hover:underline">
                        {number}
                      </Link>
                    </td>
                    <td className="max-w-xs px-4 py-3">
                      <Link
                        href={`/tickets/${t.id}`}
                        dir="auto"
                        className="line-clamp-1 font-medium text-zinc-900 hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                      >
                        {t.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                        <KindBadge
                          kind={t.kind}
                          requestType={t.requestType}
                        />
                        <span>· {t.requester.name}</span>
                        {t.asset ? (
                          <span className="font-mono text-[11px] text-zinc-400">
                            · {t.asset.assetTag}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                      {t.category}
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={t.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3">
                      <SlaBadge state={t.slaState} />
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-600 dark:text-zinc-300">
                      {t.technician ? (
                        t.technician.name
                      ) : (
                        <span className="italic text-zinc-400">Unassigned</span>
                      )}
                    </td>
                    <td
                      className="px-4 py-3 text-xs whitespace-nowrap text-zinc-500"
                      title={formatCairoDateTime(t.dueAt)}
                    >
                      {formatRelativeTime(t.dueAt)}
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
        {items.map((t, idx) => (
          <StaggerItem key={t.id} index={idx} animate={animateStagger}>
            <Link href={`/tickets/${t.id}`}>
              <Card className="p-4 transition-colors hover:border-blue-300 dark:hover:border-blue-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {formatTicketNumber(t.kind, t.id)}
                  </span>
                  <SlaBadge state={t.slaState} />
                </div>
                <p
                  dir="auto"
                  className="mt-1.5 font-medium text-zinc-900 dark:text-zinc-100"
                >
                  {t.title}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <KindBadge kind={t.kind} requestType={t.requestType} />
                  <StatusBadge status={t.status} />
                  <PriorityBadge priority={t.priority} />
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-500">
                  <span>{t.requester.name}</span>
                  <span>
                    {t.technician ? t.technician.name : "Unassigned"} · Due{" "}
                    {formatRelativeTime(t.dueAt)}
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
