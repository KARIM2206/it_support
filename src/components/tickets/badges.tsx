import type { SlaState } from "@/domain/sla";
import { AnimatedBadge } from "@/components/motion/AnimatedBadge";

const STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  OPEN: {
    label: "Open",
    cls: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200",
  },
  IN_PROGRESS: {
    label: "In Progress",
    cls: "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200",
  },
  ON_HOLD: {
    label: "On Hold",
    cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
  },
  RESOLVED: {
    label: "Resolved",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
  },
  CLOSED: {
    label: "Closed",
    cls: "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] ?? {
    label: status,
    cls: "border-zinc-200 bg-zinc-100 text-zinc-700",
  };
  return (
    <AnimatedBadge stateKey={status} className={s.cls}>
      {s.label}
    </AnimatedBadge>
  );
}

const PRIORITY_STYLES: Record<string, { label: string; cls: string }> = {
  LOW: {
    label: "Low",
    cls: "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300",
  },
  MEDIUM: {
    label: "Medium",
    cls: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200",
  },
  HIGH: {
    label: "High",
    cls: "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-200",
  },
  CRITICAL: {
    label: "Critical",
    cls: "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
};

export function PriorityBadge({ priority }: { priority: string }) {
  const p = PRIORITY_STYLES[priority] ?? {
    label: priority,
    cls: "border-zinc-200 bg-zinc-100 text-zinc-700",
  };
  return (
    <AnimatedBadge stateKey={priority} className={p.cls}>
      {p.label}
    </AnimatedBadge>
  );
}

const SLA_STYLES: Record<
  SlaState,
  { label: string; cls: string; pulse?: boolean }
> = {
  ON_TRACK: {
    label: "On track",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
  },
  AT_RISK: {
    label: "At risk",
    cls: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200",
  },
  BREACHED: {
    label: "Breached",
    cls: "border-red-300 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950 dark:text-red-200",
    pulse: true,
  },
  MET: {
    label: "SLA Met",
    cls: "border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
};

export function SlaBadge({ state }: { state: SlaState }) {
  const s = SLA_STYLES[state];
  return (
    <AnimatedBadge stateKey={state} pulse={Boolean(s.pulse)} className={s.cls}>
      {s.label}
    </AnimatedBadge>
  );
}

export function KindBadge({
  kind,
  requestType,
}: {
  kind: "INCIDENT" | "REQUEST";
  requestType?: string | null;
}) {
  const isIncident = kind === "INCIDENT";
  const label = isIncident
    ? "Incident"
    : requestType
      ? `Request · ${requestType.replace(/_/g, " ").toLowerCase()}`
      : "Service Request";

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${
        isIncident
          ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
          : "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"
      }`}
    >
      {label}
    </span>
  );
}

export function formatIssueTypeLabel(issueType: string): string {
  return issueType.replace(/_/g, " ");
}
