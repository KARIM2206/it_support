"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, RotateCcw } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { useI18n } from "@/i18n/I18nProvider";
import type { TicketFilters } from "@/validation/ticket";

export function TicketFiltersBar({
  filters,
  isStaff,
  technicians,
}: {
  filters: TicketFilters;
  isStaff: boolean;
  technicians: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const [q, setQ] = useState(filters.q ?? "");
  const [isPending, startTransition] = useTransition();

  const updateParam = (updates: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in updates)) {
      next.delete("page");
    }
    const qs = next.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({ q: q.trim() || undefined });
  };

  const clearAll = () => {
    setQ("");
    startTransition(() => {
      router.push(pathname);
    });
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <form onSubmit={handleSearchSubmit} className="sm:col-span-2">
          <div className="relative flex gap-1.5">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-2.5 top-2.5 h-4 w-4 text-zinc-400"
              />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("tickets.searchPlaceholder")}
                aria-label={t("tickets.searchPlaceholder")}
                className="ps-8"
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              size="md"
              loading={isPending}
            >
              {t("common.search")}
            </Button>
          </div>
        </form>

        <Select
          aria-label="Filter by status"
          value={filters.status ?? ""}
          onChange={(e) => updateParam({ status: e.target.value || undefined })}
        >
          <option value="">{t("tickets.allStatuses")}</option>
          <option value="OPEN">{t("status.OPEN")}</option>
          <option value="IN_PROGRESS">{t("status.IN_PROGRESS")}</option>
          <option value="ON_HOLD">{t("status.ON_HOLD")}</option>
          <option value="RESOLVED">{t("status.RESOLVED")}</option>
          <option value="CLOSED">{t("status.CLOSED")}</option>
        </Select>

        <Select
          aria-label="Filter by category"
          value={filters.category ?? ""}
          onChange={(e) =>
            updateParam({ category: e.target.value || undefined })
          }
        >
          <option value="">{t("tickets.allCategories")}</option>
          <option value="NETWORK">{t("category.NETWORK")}</option>
          <option value="HARDWARE">{t("category.HARDWARE")}</option>
          <option value="SOFTWARE">{t("category.SOFTWARE")}</option>
          <option value="ACCOUNT">{t("category.ACCOUNT")}</option>
        </Select>

        <Select
          aria-label="Filter by priority"
          value={filters.priority ?? ""}
          onChange={(e) =>
            updateParam({ priority: e.target.value || undefined })
          }
        >
          <option value="">{t("tickets.allPriorities")}</option>
          <option value="CRITICAL">{t("priority.CRITICAL")}</option>
          <option value="HIGH">{t("priority.HIGH")}</option>
          <option value="MEDIUM">{t("priority.MEDIUM")}</option>
          <option value="LOW">{t("priority.LOW")}</option>
        </Select>

        <Select
          aria-label="Filter by SLA state"
          value={filters.sla ?? ""}
          onChange={(e) => updateParam({ sla: e.target.value || undefined })}
        >
          <option value="">{t("tickets.allSla")}</option>
          <option value="BREACHED">{t("sla.BREACHED")}</option>
          <option value="AT_RISK">{t("sla.AT_RISK")}</option>
          <option value="ON_TRACK">{t("sla.ON_TRACK")}</option>
          <option value="MET">{t("sla.MET")}</option>
        </Select>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by ticket kind"
            value={filters.kind ?? ""}
            onChange={(e) => updateParam({ kind: e.target.value || undefined })}
            className="w-44"
          >
            <option value="">{t("tickets.allKinds")}</option>
            <option value="INCIDENT">{t("tickets.incidentsOnly")}</option>
            <option value="REQUEST">{t("tickets.requestsOnly")}</option>
          </Select>

          {isStaff ? (
            <Select
              aria-label="Filter by assignee"
              value={filters.assignee ?? ""}
              onChange={(e) =>
                updateParam({ assignee: e.target.value || undefined })
              }
              className="w-48"
            >
              <option value="">{t("tickets.allAssignees")}</option>
              <option value="me">{t("tickets.assignedToMe")}</option>
              <option value="unassigned">{t("common.unassigned")}</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.name}
                </option>
              ))}
            </Select>
          ) : null}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={clearAll}
          className="text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t("common.resetFilters")}
        </Button>
      </div>
    </Card>
  );
}
