"use client";

import { useState, useTransition } from "react";
import { formatDurationMinutes } from "@/domain/metrics";
import { updateSlaPolicyAction } from "@/server/admin/actions";
import { Button, Card, Input, Label } from "@/components/ui/primitives";
import { PriorityBadge } from "@/components/tickets/badges";
import { useToast } from "@/components/motion/Toaster";

interface PolicyItem {
  priority: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  respondMinutes: number;
  resolveMinutes: number;
}

function PolicyRow({ item }: { item: PolicyItem }) {
  const { toast } = useToast();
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
        <Label>Priority Tier</Label>
        <div className="mt-1.5">
          <PriorityBadge priority={item.priority} />
        </div>
      </div>

      <div>
        <Label htmlFor={`resp-${item.priority}`}>
          First Response (min)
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
          Target Resolution (min)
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
          Save Tier
        </Button>
      </div>
    </form>
  );
}

export function SlaPolicyEditor({ policies }: { policies: PolicyItem[] }) {
  return (
    <Card className="p-6">
      <div className="mb-2 text-xs text-zinc-500">
        Policy edits apply to newly created tickets and subsequent priority
        changes. All changes are recorded in the Audit Log.
      </div>
      <div>
        {policies.map((p) => (
          <PolicyRow key={p.priority} item={p} />
        ))}
      </div>
    </Card>
  );
}
