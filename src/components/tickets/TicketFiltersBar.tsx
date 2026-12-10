"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, RotateCcw } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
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
                className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-zinc-400"
              />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, symptoms, or INC-000003..."
                aria-label="Search tickets"
                className="pl-8"
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              size="md"
              loading={isPending}
            >
              Search
            </Button>
          </div>
        </form>

        <Select
          aria-label="Filter by status"
          value={filters.status ?? ""}
          onChange={(e) => updateParam({ status: e.target.value || undefined })}
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="ON_HOLD">On Hold</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </Select>

        <Select
          aria-label="Filter by category"
          value={filters.category ?? ""}
          onChange={(e) =>
            updateParam({ category: e.target.value || undefined })
          }
        >
          <option value="">All Categories</option>
          <option value="NETWORK">Network</option>
          <option value="HARDWARE">Hardware</option>
          <option value="SOFTWARE">Software</option>
          <option value="ACCOUNT">Account</option>
        </Select>

        <Select
          aria-label="Filter by priority"
          value={filters.priority ?? ""}
          onChange={(e) =>
            updateParam({ priority: e.target.value || undefined })
          }
        >
          <option value="">All Priorities</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </Select>

        <Select
          aria-label="Filter by SLA state"
          value={filters.sla ?? ""}
          onChange={(e) => updateParam({ sla: e.target.value || undefined })}
        >
          <option value="">All SLA States</option>
          <option value="BREACHED">Breached</option>
          <option value="AT_RISK">At Risk (&lt;25% left)</option>
          <option value="ON_TRACK">On Track</option>
          <option value="MET">SLA Met (Resolved)</option>
        </Select>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by ticket kind"
            value={filters.kind ?? ""}
            onChange={(e) => updateParam({ kind: e.target.value || undefined })}
            className="w-40"
          >
            <option value="">Incidents &amp; Requests</option>
            <option value="INCIDENT">Incidents only</option>
            <option value="REQUEST">Service Requests</option>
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
              <option value="">All Assignees</option>
              <option value="me">Assigned to me</option>
              <option value="unassigned">Unassigned</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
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
          Reset filters
        </Button>
      </div>
    </Card>
  );
}
