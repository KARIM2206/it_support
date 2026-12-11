"use client";

import type { WarrantyState } from "@/domain/warranty";
import type { TranslationKey } from "@/i18n/dictionaries";
import { useI18n } from "@/i18n/I18nProvider";
import { AnimatedBadge } from "@/components/motion/AnimatedBadge";

const ASSET_STATUS_STYLES: Record<string, string> = {
  ACTIVE:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
  UNDER_MAINTENANCE:
    "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200",
  RETIRED:
    "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export function AssetStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const cls =
    ASSET_STATUS_STYLES[status] ?? "border-zinc-200 bg-zinc-100 text-zinc-600";
  const key = `assetStatus.${status}` as TranslationKey;
  return (
    <AnimatedBadge stateKey={status} className={cls}>
      {t(key) ?? status}
    </AnimatedBadge>
  );
}

export function WarrantyBadge({ state }: { state: WarrantyState }) {
  const { t } = useI18n();
  const label = t(`warranty.${state}` as TranslationKey);

  if (state === "NONE") {
    return <span className="text-xs text-zinc-400">{label}</span>;
  }
  if (state === "OK") {
    return (
      <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
        {label}
      </span>
    );
  }
  if (state === "EXPIRING") {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
      {label}
    </span>
  );
}
