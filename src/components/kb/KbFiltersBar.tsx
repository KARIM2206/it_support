"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { RotateCcw, Search } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { useI18n } from "@/i18n/I18nProvider";

export function KbFiltersBar({
  filters,
}: {
  filters: { category?: string; issueType?: string; q?: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const [q, setQ] = useState(filters.q ?? "");
  const [isPending, startTransition] = useTransition();

  const update = (patch: Record<string, string | undefined>) => {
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

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: q.trim() || undefined });
          }}
          className="flex gap-1.5 sm:col-span-3"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("kb.searchPlaceholder")}
              aria-label={t("kb.searchPlaceholder")}
              className="ps-8"
            />
          </div>
          <Button type="submit" variant="secondary" loading={isPending}>
            {t("common.search")}
          </Button>
        </form>

        <Select
          aria-label="Filter by category"
          value={filters.category ?? ""}
          onChange={(e) => update({ category: e.target.value || undefined })}
        >
          <option value="">{t("tickets.allCategories")}</option>
          <option value="NETWORK">{t("category.NETWORK")}</option>
          <option value="HARDWARE">{t("category.HARDWARE")}</option>
          <option value="SOFTWARE">{t("category.SOFTWARE")}</option>
          <option value="ACCOUNT">{t("category.ACCOUNT")}</option>
        </Select>

        <div className="flex gap-1.5">
          <Select
            aria-label="Filter by diagnostic scenario"
            value={filters.issueType ?? ""}
            onChange={(e) => update({ issueType: e.target.value || undefined })}
          >
            <option value="">{t("ts.allScenarios")}</option>
            <option value="DHCP">DHCP / APIPA</option>
            <option value="DNS">DNS</option>
            <option value="IP_CONFIGURATION">IP Config</option>
            <option value="DEFAULT_GATEWAY">Gateway</option>
            <option value="NETWORK_CONNECTIVITY">Connectivity</option>
            <option value="WINDOWS_PERFORMANCE">Windows Perf</option>
            <option value="PRINTER">Printer</option>
            <option value="ACCOUNT_ACCESS">Account Access</option>
          </Select>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              router.push(pathname);
            }}
            title={t("common.resetFilters")}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
