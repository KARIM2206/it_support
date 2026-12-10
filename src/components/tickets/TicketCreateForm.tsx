"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Wrench } from "lucide-react";
import { createTicketAction } from "@/server/tickets/actions";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { Collapse } from "@/components/motion/Collapse";
import { SuccessCheck } from "@/components/motion/SuccessCheck";
import { useToast } from "@/components/motion/Toaster";

export function TicketCreateForm({
  assets,
  employees,
  canCreateOnBehalf,
  currentUserId,
}: {
  assets: Array<{ id: string; assetTag: string; name: string; type: string }>;
  employees: Array<{ id: string; name: string; email: string; role: string }>;
  canCreateOnBehalf: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [kind, setKind] = useState<"INCIDENT" | "REQUEST">("INCIDENT");
  const [requestType, setRequestType] = useState("SOFTWARE_INSTALL");
  const [category, setCategory] = useState("NETWORK");
  const [priority, setPriority] = useState("MEDIUM");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assetId, setAssetId] = useState("");
  const [requesterId, setRequesterId] = useState(currentUserId);
  const [channel, setChannel] = useState("PORTAL");

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [savedId, setSavedId] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const res = await createTicketAction({
        title,
        description,
        kind,
        requestType: kind === "REQUEST" ? requestType : "",
        category,
        priority,
        assetId,
        requesterId: canCreateOnBehalf ? requesterId : undefined,
        channel: canCreateOnBehalf ? channel : undefined,
      });

      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      setSavedId(res.data.id);
      toast("Ticket created with SLA deadlines.", "success");
      window.setTimeout(() => {
        router.push(`/tickets/${res.data.id}`);
      }, 350);
    });
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Incident vs Service Request Toggle */}
        <div>
          <Label>Ticket classification</Label>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setKind("INCIDENT")}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                kind === "INCIDENT"
                  ? "border-blue-500 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40"
                  : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
              }`}
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="text-sm font-semibold">Incident</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Something is broken or degraded (network outage, error, crash)
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setKind("REQUEST")}
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                kind === "REQUEST"
                  ? "border-blue-500 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40"
                  : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
              }`}
            >
              <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
              <div>
                <p className="text-sm font-semibold">Service Request</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Request access, password reset, software installation, or gear
                </p>
              </div>
            </button>
          </div>
        </div>

        <Collapse open={kind === "REQUEST"}>
          <div>
            <Label htmlFor="ticket-request-type">Service request type</Label>
            <Select
              id="ticket-request-type"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value)}
              className="mt-1.5"
            >
              <option value="SOFTWARE_INSTALL">Software Installation</option>
              <option value="HARDWARE_REQUEST">
                Hardware / Peripheral Request
              </option>
              <option value="ACCESS_REQUEST">
                Folder / VPN / Application Access
              </option>
              <option value="PASSWORD_RESET">Password Reset</option>
              <option value="ACCOUNT_UNLOCK">Account Unlock</option>
              <option value="OTHER">Other Service Request</option>
            </Select>
            <FieldError message={fieldErrors.requestType?.[0]} />
          </div>
        </Collapse>

        {canCreateOnBehalf ? (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-800/40">
            <div>
              <Label htmlFor="ticket-requester">
                Requester (log on behalf of caller)
              </Label>
              <Select
                id="ticket-requester"
                value={requesterId}
                onChange={(e) => {
                  setRequesterId(e.target.value);
                  if (
                    e.target.value !== currentUserId &&
                    channel === "PORTAL"
                  ) {
                    setChannel("PHONE");
                  }
                }}
                className="mt-1.5"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name} ({emp.email})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="ticket-channel">Intake channel</Label>
              <Select
                id="ticket-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="mt-1.5"
              >
                <option value="PORTAL">Self-Service Portal</option>
                <option value="PHONE">Phone Call</option>
                <option value="WALK_IN">Walk-in Desk</option>
                <option value="EMAIL">Email</option>
              </Select>
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="ticket-category">Category</Label>
            <Select
              id="ticket-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5"
            >
              <option value="NETWORK">Network</option>
              <option value="HARDWARE">Hardware</option>
              <option value="SOFTWARE">Software</option>
              <option value="ACCOUNT">Account &amp; Access</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="ticket-priority">Priority</Label>
            <Select
              id="ticket-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1.5"
            >
              <option value="LOW">Low (24h resp / 72h resolve)</option>
              <option value="MEDIUM">Medium (8h resp / 24h resolve)</option>
              <option value="HIGH">High (4h resp / 8h resolve)</option>
              <option value="CRITICAL">Critical (1h resp / 4h resolve)</option>
            </Select>
          </div>

          <div>
            <Label htmlFor="ticket-asset">Affected device (optional)</Label>
            <Select
              id="ticket-asset"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className="mt-1.5"
            >
              <option value="">None / Not applicable</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.assetTag} · {a.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="ticket-title">Subject / short summary</Label>
          <Input
            id="ticket-title"
            dir="auto"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              kind === "INCIDENT"
                ? "e.g. Finance desktop shows 169.254.x.x IP and cannot open ERP"
                : "e.g. Request read access to \\\\fs01\\Finance-Reports"
            }
            aria-invalid={Boolean(fieldErrors.title)}
            className="mt-1.5"
          />
          <FieldError message={fieldErrors.title?.[0]} />
        </div>

        <div>
          <Label htmlFor="ticket-description">
            {kind === "INCIDENT"
              ? "Symptoms, error messages, and when it started"
              : "Details and business justification"}
          </Label>
          <Textarea
            id="ticket-description"
            dir="auto"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include exact error messages, location, or steps already tried..."
            aria-invalid={Boolean(fieldErrors.description)}
            className="mt-1.5"
          />
          <FieldError message={fieldErrors.description?.[0]} />
        </div>

        <Collapse open={Boolean(error)}>
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
            >
              {error}
            </p>
          ) : null}
        </Collapse>

        <div className="flex items-center justify-between gap-3 pt-2">
          <div>
            {savedId ? <SuccessCheck label="Ticket submitted" /> : null}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isPending}>
              Submit Ticket
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
