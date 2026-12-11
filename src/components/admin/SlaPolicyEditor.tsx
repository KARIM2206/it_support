"use client";

import { useState, useTransition } from "react";
import { formatDurationMinutes } from "@/domain/metrics";
import { updateSlaPolicyAction } from "@/server/admin/actions";
import { Button, Card, Input, Label } from "@/components/ui/primitives";
import { PriorityBadge } from "@/components/tickets/badges";
import { useToast } from "@/components/motion/Toaster";
import { useI18n } from "@/i18n/I18nProvider";

interface PolicyItem {
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  respondMinutes: number;
  resolveMinutes: number;
}

function PolicyRow({ item }: { item: PolicyItem }) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [respond, setRespond] = useState(String(item.respondMinutes));
  const [resolve, setResolve] = useState(String(item.resolveMinutes));
  const [isPending, startTransition] = useTransition();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateSlaPolicyAction({
        priority: item.priority,
        respondMinutes: respond,
        resolveMinutes: resolve,
      });
      if (!res.ok) toast(res.error, "error");
      else toast(`${item.priority} SLA policy updated.`, "success");
    });
  };

  return (
    <form
      onSubmit={handleSave}
      className="grid grid-cols-1 items-end gap-3 border-b border-zinc-200 py-4 last:border-b-0 sm:grid-cols-5 dark:border-zinc-800"
    >
      <div>
        <Label>{t("slaAdmin.tier")}</Label>
        <div className="mt-1.5">
          <PriorityBadge priority={item.priority} />
        </div>
      </div>

      <div>
        <Label htmlFor={`resp-${item.priority}`}>
          {t("slaAdmin.firstResp")}
        </Label>
        <Input
          id={`resp-${item.priority}`}
          type="number"
          min={5}
          value={respond}
          onChange={(e) => setRespond(e.target.value)}
          className="mt-1 font-mono"
        />
        <p className="mt-0.5 text-[11px] text-zinc-400">
          {formatDurationMinutes(Number(respond) || null)}
        </p>
      </div>

      <div>
        <Label htmlFor={`res-${item.priority}`}>
          {t("slaAdmin.targetRes")}
        </Label>
        <Input
          id={`res-${item.priority}`}
          type="number"
          min={10}
          value={resolve}
          onChange={(e) => setResolve(e.target.value)}
          className="mt-1 font-mono"
        />
        <p className="mt-0.5 text-[11px] text-zinc-400">
          {formatDurationMinutes(Number(resolve) || null)}
        </p>
      </div>

      <div className="text-xs text-zinc-500">
        At-risk warning at &lt;25% remaining (
        {formatDurationMinutes(Math.round((Number(resolve) || 0) * 0.25))})
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={isPending}>
          {t("slaAdmin.saveTier")}
        </Button>
      </div>
    </form>
  );
}

export function SlaPolicyEditor({ policies }: { policies: PolicyItem[] }) {
  const { t } = useI18n();

  return (
    <Card className="p-6">
      <div className="mb-2 text-xs text-zinc-500">{t("slaAdmin.note")}</div>
      <div>
        {policies.map((p) => (
          <PolicyRow key={p.priority} item={p} />
        ))}
      </div>
    </Card>
  );
}
