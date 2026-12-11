"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { RotateCcw, Search } from "lucide-react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { useI18n } from "@/i18n/I18nProvider";

export function AssetFiltersBar({
  filters,
  departments,
}: {
  filters: {
    type?: string;
    status?: string;
    departmentId?: string;
    warranty?: string;
    q?: string;
  };
  departments: Array<{ id: string; name: string }>;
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
    sp.delete("page");
    const qs = sp.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname);
    });
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ q: q.trim() || undefined });
          }}
          className="flex gap-1.5 sm:col-span-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("assets.searchPlaceholder")}
              aria-label={t("assets.searchPlaceholder")}
              className="ps-8"
            />
          </div>
          <Button type="submit" variant="secondary" loading={isPending}>
            {t("common.search")}
          </Button>
        </form>

        <Select
          aria-label="Filter by asset type"
          value={filters.type ?? ""}
          onChange={(e) => update({ type: e.target.value || undefined })}
        >
          <option value="">{t("assets.allTypes")}</option>
          <option value="LAPTOP">Laptop</option>
          <option value="DESKTOP">Desktop</option>
          <option value="PRINTER">Printer</option>
          <option value="SWITCH">Switch</option>
          <option value="ROUTER">Router / Firewall</option>
          <option value="AP">Wireless AP</option>
          <option value="PHONE">IP Phone</option>
          <option value="OTHER">Other</option>
        </Select>

        <Select
          aria-label="Filter by status"
          value={filters.status ?? ""}
          onChange={(e) => update({ status: e.target.value || undefined })}
        >
          <option value="">{t("tickets.allStatuses")}</option>
          <option value="ACTIVE">{t("assetStatus.ACTIVE")}</option>
          <option value="UNDER_MAINTENANCE">
            {t("assetStatus.UNDER_MAINTENANCE")}
          </option>
          <option value="RETIRED">{t("assetStatus.RETIRED")}</option>
        </Select>

        <Select
          aria-label="Filter by department"
          value={filters.departmentId ?? ""}
          onChange={(e) =>
            update({ departmentId: e.target.value || undefined })
          }
        >
          <option value="">{t("assets.allDepartments")}</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>

        <div className="flex gap-1.5">
          <Select
            aria-label="Filter by warranty"
            value={filters.warranty ?? ""}
            onChange={(e) => update({ warranty: e.target.value || undefined })}
          >
            <option value="">{t("assets.allWarranties")}</option>
            <option value="expiring">{t("warranty.EXPIRING")}</option>
            <option value="expired">{t("warranty.EXPIRED")}</option>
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
