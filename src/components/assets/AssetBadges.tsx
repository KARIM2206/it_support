import type { WarrantyState } from "@/domain/warranty";
import { AnimatedBadge } from "@/components/motion/AnimatedBadge";

const ASSET_STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  ACTIVE: {
    label: "Active",
    cls: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
  },
  UNDER_MAINTENANCE: {
    label: "Under Maintenance",
    cls: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200",
  },
  RETIRED: {
    label: "Retired",
    cls: "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  },
};

export function AssetStatusBadge({ status }: { status: string }) {
  const s = ASSET_STATUS_STYLES[status] ?? {
    label: status,
    cls: "border-zinc-200 bg-zinc-100 text-zinc-600",
  };
  return (
    <AnimatedBadge stateKey={status} className={s.cls}>
      {s.label}
    </AnimatedBadge>
  );
}

export function WarrantyBadge({ state }: { state: WarrantyState }) {
  if (state === "NONE") {
    return <span className="text-xs text-zinc-400">No date</span>;
  }
  if (state === "OK") {
    return (
      <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        Covered
      </span>
    );
  }
  if (state === "EXPIRING") {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
        Expiring ≤ 30d
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
      Warranty Expired
    </span>
  );
}
