"use client";

import { useState, useTransition } from "react";
import { UserCheck, CheckCircle2 } from "lucide-react";
import { nextStatuses, type TicketStatusValue } from "@/domain/ticket-status";
import {
  assignTicketAction,
  changePriorityAction,
  changeStatusAction,
  linkAssetAction,
} from "@/server/tickets/actions";
import {
  Button,
  Card,
  FieldError,
  Label,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { Modal } from "@/components/motion/Modal";
import { useToast } from "@/components/motion/Toaster";
import { useI18n } from "@/i18n/I18nProvider";
import type { TranslationKey } from "@/i18n/dictionaries";

export function TicketWorkflowControls({
  ticketId,
  status,
  priority,
  technicianId,
  assetId,
  currentUserId,
  isAdmin,
  defaultResolutionNote,
  caseIncompleteReason,
  selectableAssets,
  staffUsers,
}: {
  ticketId: number;
  status: TicketStatusValue;
  priority: string;
  technicianId: string | null;
  assetId: string | null;
  currentUserId: string;
  isAdmin: boolean;
  defaultResolutionNote?: string | null;
  caseIncompleteReason?: string | null;
  selectableAssets: Array<{ id: string; assetTag: string; name: string }>;
  staffUsers: Array<{ id: string; name: string; role: string }>;
}) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolutionNote, setResolutionNote] = useState(
    defaultResolutionNote ?? ""
  );
  const [resolveError, setResolveError] = useState<string | null>(null);

  const allowedNext = nextStatuses(status);
  const isAssignedToMe = technicianId === currentUserId;

  const handleAssignSelf = () => {
    startTransition(async () => {
      const res = await assignTicketAction({
        ticketId,
        technicianId: currentUserId,
      });
      if (!res.ok) toast(res.error, "error");
      else toast("Ticket assigned to you.", "success");
    });
  };

  const handleAdminAssign = (nextTechId: string) => {
    startTransition(async () => {
      const res = await assignTicketAction({
        ticketId,
        technicianId: nextTechId || null,
      });
      if (!res.ok) toast(res.error, "error");
      else toast("Assignee updated.", "success");
    });
  };

  const handleStatusClick = (to: TicketStatusValue) => {
    if (to === "RESOLVED") {
      if (!resolutionNote && defaultResolutionNote) {
        setResolutionNote(defaultResolutionNote);
      }
      setResolveError(null);
      setResolveModalOpen(true);
      return;
    }

    startTransition(async () => {
      const res = await changeStatusAction({ ticketId, to });
      if (!res.ok) toast(res.error, "error");
      else toast(`Status changed to ${to.replace("_", " ")}.`, "success");
    });
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResolveError(null);

    startTransition(async () => {
      const res = await changeStatusAction({
        ticketId,
        to: "RESOLVED",
        resolutionNote,
      });
      if (!res.ok) {
        setResolveError(res.error);
        toast(res.error, "error");
        return;
      }
      setResolveModalOpen(false);
      toast("Ticket resolved.", "success");
    });
  };

  const handlePriorityChange = (nextPriority: string) => {
    startTransition(async () => {
      const res = await changePriorityAction({
        ticketId,
        priority: nextPriority,
      });
      if (!res.ok) toast(res.error, "error");
      else toast("Priority & SLA deadlines updated.", "success");
    });
  };

  const handleAssetChange = (nextAssetId: string) => {
    startTransition(async () => {
      const res = await linkAssetAction({
        ticketId,
        assetId: nextAssetId || null,
      });
      if (!res.ok) toast(res.error, "error");
      else toast("Linked asset updated.", "success");
    });
  };

  return (
    <>
      <Card className="space-y-4 p-4">
        <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          {t("tickets.techControls")}
        </h2>

        {/* Assignment */}
        <div className="space-y-2">
          <Label>{t("tickets.ownership")}</Label>
          {!isAssignedToMe ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={isPending}
              onClick={handleAssignSelf}
              className="w-full"
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t("tickets.assignToMe")}
            </Button>
          ) : (
            <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
              {t("tickets.assignedToYou")}
            </p>
          )}

          {isAdmin ? (
            <Select
              aria-label="Assign technician (Admin)"
              value={technicianId ?? ""}
              onChange={(e) => handleAdminAssign(e.target.value)}
              disabled={isPending}
            >
              <option value="">{t("common.unassigned")}</option>
              {staffUsers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </Select>
          ) : null}
        </div>

        {/* Status transitions */}
        <div className="space-y-2">
          <Label>{t("tickets.workflow")}</Label>
          {allowedNext.length === 0 ? (
            <p className="text-xs text-zinc-500">{t("tickets.closedFinal")}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {allowedNext.map((next) => (
                <Button
                  key={next}
                  type="button"
                  size="sm"
                  variant={next === "RESOLVED" ? "primary" : "outline"}
                  disabled={isPending}
                  onClick={() => handleStatusClick(next)}
                >
                  {next === "RESOLVED" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : null}
                  {next === "IN_PROGRESS" && status === "RESOLVED"
                    ? t("tickets.reopen")
                    : `${t("tickets.moveTo")} ${t(`status.${next}` as TranslationKey)}`}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Priority */}
        <div className="space-y-1.5">
          <Label htmlFor="control-priority">{t("tickets.prioritySla")}</Label>
          <Select
            id="control-priority"
            value={priority}
            onChange={(e) => handlePriorityChange(e.target.value)}
            disabled={isPending}
          >
            <option value="LOW">{t("priority.LOW")}</option>
            <option value="MEDIUM">{t("priority.MEDIUM")}</option>
            <option value="HIGH">{t("priority.HIGH")}</option>
            <option value="CRITICAL">{t("priority.CRITICAL")}</option>
          </Select>
        </div>

        {/* Linked Asset */}
        <div className="space-y-1.5">
          <Label htmlFor="control-asset">{t("tickets.linkedAsset")}</Label>
          <Select
            id="control-asset"
            value={assetId ?? ""}
            onChange={(e) => handleAssetChange(e.target.value)}
            disabled={isPending}
          >
            <option value="">{t("tickets.noLinkedAsset")}</option>
            {selectableAssets.map((a) => (
              <option key={a.id} value={a.id}>
                {a.assetTag} · {a.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Modal
        open={resolveModalOpen}
        onClose={() => setResolveModalOpen(false)}
        title={t("tickets.resolveModalTitle")}
        description={t("tickets.resolveModalDesc")}
      >
        <form onSubmit={handleResolveSubmit} className="space-y-4">
          {caseIncompleteReason ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
              <strong>Troubleshooting guard active:</strong>{" "}
              {caseIncompleteReason}
            </div>
          ) : null}

          <div>
            <Label htmlFor="resolution-note">
              {t("tickets.resolutionSummary")}
            </Label>
            <Textarea
              id="resolution-note"
              dir="auto"
              rows={4}
              required
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Explain what caused the issue and how it was resolved..."
              className="mt-1.5"
            />
            <FieldError message={resolveError} />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setResolveModalOpen(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" loading={isPending}>
              {t("tickets.confirmResolve")}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
