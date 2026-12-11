"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Trash2, Wrench } from "lucide-react";
import {
  retireOrDeleteAssetAction,
  toggleAssetMaintenanceAction,
} from "@/server/assets/actions";
import { Button } from "@/components/ui/primitives";
import { Modal } from "@/components/motion/Modal";
import { useToast } from "@/components/motion/Toaster";
import { useI18n } from "@/i18n/I18nProvider";

export function AssetDetailActions({
  assetId,
  status,
  linkedTicketCount,
  canSetMaintenance,
  canManage,
}: {
  assetId: string;
  status: string;
  linkedTicketCount: number;
  canSetMaintenance: boolean;
  canManage: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleToggleMaintenance = () => {
    startTransition(async () => {
      const res = await toggleAssetMaintenanceAction(assetId);
      if (!res.ok) toast(res.error, "error");
      else
        toast(
          res.data.status === "UNDER_MAINTENANCE"
            ? "Asset moved to Under Maintenance."
            : "Asset marked Active.",
          "success"
        );
    });
  };

  const handleRemove = () => {
    startTransition(async () => {
      const res = await retireOrDeleteAssetAction(assetId);
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      setConfirmOpen(false);
      if (res.data.outcome === "RETIRE") {
        toast(
          "Asset has ticket history — soft-retired to preserve audit trail.",
          "info"
        );
      } else {
        toast("Asset deleted.", "success");
        router.push("/assets");
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canSetMaintenance && status !== "RETIRED" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={isPending}
          onClick={handleToggleMaintenance}
        >
          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
          {status === "UNDER_MAINTENANCE"
            ? t("assets.markActive")
            : t("assets.setMaintenance")}
        </Button>
      ) : null}

      {canManage ? (
        <>
          <Link
            href={`/assets/${assetId}/edit`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            {t("common.edit")}
          </Link>

          {status !== "RETIRED" || linkedTicketCount === 0 ? (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {linkedTicketCount > 0 ? t("assets.retire") : t("common.delete")}
            </Button>
          ) : null}
        </>
      ) : null}

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={linkedTicketCount > 0 ? "Retire IT Asset" : "Delete IT Asset"}
        description={
          linkedTicketCount > 0
            ? `This device is linked to ${linkedTicketCount} support ticket(s). To preserve ticket history, its status will be set to RETIRED and unassigned instead of hard-deleted.`
            : "This asset has no linked support tickets and will be permanently removed."
        }
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={isPending}
            onClick={handleRemove}
          >
            {linkedTicketCount > 0 ? "Confirm Retire" : "Confirm Delete"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
