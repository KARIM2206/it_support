"use client";

import type { SlaState } from "@/domain/sla";
import type { TranslationKey } from "@/i18n/dictionaries";
import { useI18n } from "@/i18n/I18nProvider";
import { AnimatedBadge } from "@/components/motion/AnimatedBadge";

const STATUS_STYLES: Record<string, string> = {
  OPEN: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200",
  IN_PROGRESS:
    "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200",
  ON_HOLD:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
  RESOLVED:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
  CLOSED:
    "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const cls =
    STATUS_STYLES[status] ?? "border-zinc-200 bg-zinc-100 text-zinc-700";
  const key = `status.${status}` as TranslationKey;
  return (
    <AnimatedBadge stateKey={status} className={cls}>
      {t(key) ?? status}
    </AnimatedBadge>
  );
}

const PRIORITY_STYLES: Record<string, string> = {
  LOW: "border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300",
  MEDIUM:
    "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200",
  HIGH: "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-200",
  CRITICAL:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200",
};

export function PriorityBadge({ priority }: { priority: string }) {
  const { t } = useI18n();
  const cls =
    PRIORITY_STYLES[priority] ?? "border-zinc-200 bg-zinc-100 text-zinc-700";
  const key = `priority.${priority}` as TranslationKey;
  return (
    <AnimatedBadge stateKey={priority} className={cls}>
      {t(key) ?? priority}
    </AnimatedBadge>
  );
}

const SLA_STYLES: Record<SlaState, { cls: string; pulse?: boolean }> = {
  ON_TRACK: {
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
  },
  AT_RISK: {
    cls: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200",
  },
  BREACHED: {
    cls: "border-red-300 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950 dark:text-red-200",
    pulse: true,
  },
  MET: {
    cls: "border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
};

export function SlaBadge({ state }: { state: SlaState }) {
  const { t } = useI18n();
  const s = SLA_STYLES[state];
  const key = `sla.${state}` as TranslationKey;
  return (
    <AnimatedBadge stateKey={state} pulse={Boolean(s.pulse)} className={s.cls}>
      {t(key)}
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
  const { t } = useI18n();
  const isIncident = kind === "INCIDENT";
  const baseLabel = t(`kind.${kind}` as TranslationKey);
  const label = isIncident
    ? baseLabel
    : requestType
      ? `${baseLabel} · ${requestType.replace(/_/g, " ").toLowerCase()}`
      : baseLabel;

  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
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
